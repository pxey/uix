import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const PORT = 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface RoomCollaborator {
  clientId: string;
  name: string;
  role: 'owner' | 'editor' | 'reviewer' | 'viewer';
  color: string;
  cursor: { x: number; y: number; pageId?: string } | null;
  lastActive: number;
}

interface RoomState {
  roomId: string;
  pages: unknown[] | null;
  tokens: unknown | null;
  uxFlow: unknown | null;
  comments: Array<Record<string, unknown>>;
  approvalStatus: 'draft' | 'in_review' | 'approved' | 'changes_requested';
  collaborators: Map<string, RoomCollaborator>;
  updatedAt: number;
}

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(roomId: string): RoomState {
  const cleanId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'default-studio';
  let room = rooms.get(cleanId);
  if (!room) {
    room = {
      roomId: cleanId,
      pages: null,
      tokens: null,
      uxFlow: null,
      comments: [],
      approvalStatus: 'draft',
      collaborators: new Map(),
      updatedAt: Date.now(),
    };
    rooms.set(cleanId, room);
  }
  return room;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Open Integration & Health API
  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      activeRooms: rooms.size,
      timestamp: Date.now(),
    });
  });

  app.get('/api/v1/rooms/:roomId/schema', (req, res) => {
    const room = getOrCreateRoom(req.params.roomId);
    res.json({
      roomId: room.roomId,
      approvalStatus: room.approvalStatus,
      pages: room.pages,
      tokens: room.tokens,
      uxFlow: room.uxFlow,
      commentsCount: room.comments.length,
      updatedAt: room.updatedAt,
    });
  });

  app.post('/api/v1/export-bundle', (req, res) => {
    const { page, tokens, format } = req.body || {};
    if (!page || !tokens) {
      res.status(400).json({ error: 'Missing page or tokens payload.' });
      return;
    }
    res.json({
      bundleId: crypto.randomUUID(),
      format: String(format || 'json'),
      generatedAt: new Date().toISOString(),
      ciSnippet: `curl -sS "$APP_URL/api/v1/rooms/default-studio/schema" > design-schema.json`,
      payload: { page, tokens },
    });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Dev Middleware vs Production Dist)
  // ---------------------------------------------------------------------------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const server = http.createServer(app);

  // ---------------------------------------------------------------------------
  // Real-Time Multiplayer WebSocket Server (/ws)
  // ---------------------------------------------------------------------------
  const wss = new WebSocketServer({ server, path: '/ws' });

  function broadcastToRoom(
    roomId: string,
    payload: unknown,
    excludeWs?: WebSocket
  ) {
    const encoded = JSON.stringify(payload);
    wss.clients.forEach((client) => {
      if (
        client !== excludeWs &&
        client.readyState === WebSocket.OPEN &&
        (client as WebSocket & { roomId?: string }).roomId === roomId
      ) {
        client.send(encoded);
      }
    });
  }

  function serializeCollaborators(room: RoomState) {
    return Array.from(room.collaborators.values());
  }

  wss.on('connection', (ws, req) => {
    const extWs = ws as WebSocket & { roomId?: string; clientId?: string };
    const reqUrl = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const roomId = reqUrl.searchParams.get('room') || 'default-studio';
    const room = getOrCreateRoom(roomId);
    extWs.roomId = room.roomId;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      if (type === 'join') {
        const clientId = String(msg.clientId || crypto.randomUUID());
        extWs.clientId = clientId;
        const collab: RoomCollaborator = {
          clientId,
          name: String(msg.name || 'Designer').slice(0, 32),
          role:
            msg.role === 'owner' ||
            msg.role === 'editor' ||
            msg.role === 'reviewer' ||
            msg.role === 'viewer'
              ? msg.role
              : 'editor',
          color: String(msg.color || '#2563EB'),
          cursor: null,
          lastActive: Date.now(),
        };
        room.collaborators.set(clientId, collab);

        ws.send(
          JSON.stringify({
            type: 'init',
            roomId: room.roomId,
            collaborators: serializeCollaborators(room),
            pages: room.pages,
            tokens: room.tokens,
            uxFlow: room.uxFlow,
            comments: room.comments,
            approvalStatus: room.approvalStatus,
          })
        );

        broadcastToRoom(
          room.roomId,
          {
            type: 'presence:update',
            collaborators: serializeCollaborators(room),
          },
          ws
        );
      } else if (type === 'cursor:move' && extWs.clientId) {
        const collab = room.collaborators.get(extWs.clientId);
        if (collab && msg.cursor && typeof msg.cursor === 'object') {
          const c = msg.cursor as { x?: unknown; y?: unknown; pageId?: unknown };
          collab.cursor = {
            x: Number(c.x) || 0,
            y: Number(c.y) || 0,
            pageId: typeof c.pageId === 'string' ? c.pageId : undefined,
          };
          collab.lastActive = Date.now();
          broadcastToRoom(
            room.roomId,
            {
              type: 'cursor:update',
              clientId: extWs.clientId,
              name: collab.name,
              color: collab.color,
              cursor: collab.cursor,
            },
            ws
          );
        }
      } else if (type === 'doc:sync' && extWs.clientId) {
        const collab = room.collaborators.get(extWs.clientId);
        if (collab && collab.role === 'viewer') return;
        if (Array.isArray(msg.pages)) room.pages = msg.pages;
        if (msg.tokens && typeof msg.tokens === 'object') room.tokens = msg.tokens;
        if (msg.uxFlow && typeof msg.uxFlow === 'object') room.uxFlow = msg.uxFlow;
        room.updatedAt = Date.now();
        broadcastToRoom(
          room.roomId,
          {
            type: 'doc:remote_sync',
            senderId: extWs.clientId,
            pages: room.pages,
            tokens: room.tokens,
            uxFlow: room.uxFlow,
          },
          ws
        );
      } else if (type === 'comment:add' && extWs.clientId) {
        const cmt = msg.comment as Record<string, unknown> | undefined;
        if (!cmt || typeof cmt.id !== 'string') return;
        // Idempotent guard
        if (!room.comments.some((existing) => existing.id === cmt.id)) {
          room.comments.unshift(cmt);
          broadcastToRoom(room.roomId, { type: 'comment:added', comment: cmt });
        }
      } else if (type === 'comment:resolve') {
        const commentId = String(msg.commentId || '');
        room.comments = room.comments.map((c) =>
          c.id === commentId ? { ...c, resolved: true } : c
        );
        broadcastToRoom(room.roomId, { type: 'comment:resolved', commentId });
      } else if (type === 'review:status' && extWs.clientId) {
        const status = msg.status;
        if (
          status === 'draft' ||
          status === 'in_review' ||
          status === 'approved' ||
          status === 'changes_requested'
        ) {
          room.approvalStatus = status;
          broadcastToRoom(room.roomId, { type: 'review:updated', status });
        }
      } else if (type === 'user:role' && extWs.clientId) {
        const collab = room.collaborators.get(extWs.clientId);
        if (
          collab &&
          (msg.role === 'owner' ||
            msg.role === 'editor' ||
            msg.role === 'reviewer' ||
            msg.role === 'viewer')
        ) {
          collab.role = msg.role;
          broadcastToRoom(room.roomId, {
            type: 'presence:update',
            collaborators: serializeCollaborators(room),
          });
        }
      }
    });

    ws.on('close', () => {
      if (extWs.clientId) {
        room.collaborators.delete(extWs.clientId);
        broadcastToRoom(room.roomId, {
          type: 'presence:update',
          collaborators: serializeCollaborators(room),
        });
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier UI Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
