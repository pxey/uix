import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApprovalStatus,
  CollaboratorInfo,
  DesignTokens,
  PageDocument,
  ReviewComment,
  UserRole,
  UxFlowGraph,
} from '../types/builder';

interface UseCollaborationOptions {
  roomId: string;
  userName: string;
  userRole: UserRole;
  onRemoteSync: (payload: {
    pages?: PageDocument[] | null;
    tokens?: DesignTokens | null;
    uxFlow?: UxFlowGraph | null;
  }) => void;
  onRemoteCommentsInit?: (comments: ReviewComment[]) => void;
  onRemoteCommentAdded?: (comment: ReviewComment) => void;
  onRemoteCommentResolved?: (commentId: string) => void;
}

const USER_COLORS = ['#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2'];

export function useCollaboration({
  roomId,
  userName,
  userRole,
  onRemoteSync,
  onRemoteCommentsInit,
  onRemoteCommentAdded,
  onRemoteCommentResolved,
}: UseCollaborationOptions) {
  const [connected, setConnected] = useState(false);
  const [collaborators, setCollaborators] = useState<CollaboratorInfo[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<
    Record<string, { name: string; color: string; x: number; y: number }>
  >({});
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('draft');

  const clientIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `usr_${Math.random().toString(36).slice(2, 10)}`
  );
  const userColorRef = useRef<string>(
    USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
  );
  const wsRef = useRef<WebSocket | null>(null);
  const lastCursorSentRef = useRef<number>(0);

  const callbacksRef = useRef({
    onRemoteSync,
    onRemoteCommentsInit,
    onRemoteCommentAdded,
    onRemoteCommentResolved,
  });
  callbacksRef.current = {
    onRemoteSync,
    onRemoteCommentsInit,
    onRemoteCommentAdded,
    onRemoteCommentResolved,
  };

  useEffect(() => {
    let closedByUser = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?room=${encodeURIComponent(roomId)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'join',
            clientId: clientIdRef.current,
            name: userName,
            role: userRole,
            color: userColorRef.current,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        const type = String(msg.type || '');
        if (type === 'init') {
          if (Array.isArray(msg.collaborators)) {
            setCollaborators(msg.collaborators as CollaboratorInfo[]);
          }
          if (typeof msg.approvalStatus === 'string') {
            setApprovalStatus(msg.approvalStatus as ApprovalStatus);
          }
          if (Array.isArray(msg.comments) && msg.comments.length > 0) {
            callbacksRef.current.onRemoteCommentsInit?.(msg.comments as ReviewComment[]);
          }
          if (msg.pages || msg.tokens || msg.uxFlow) {
            callbacksRef.current.onRemoteSync({
              pages: msg.pages as PageDocument[] | null,
              tokens: msg.tokens as DesignTokens | null,
              uxFlow: msg.uxFlow as UxFlowGraph | null,
            });
          }
        } else if (type === 'presence:update') {
          if (Array.isArray(msg.collaborators)) {
            setCollaborators(msg.collaborators as CollaboratorInfo[]);
          }
        } else if (type === 'cursor:update') {
          const cid = String(msg.clientId || '');
          const cur = msg.cursor as { x: number; y: number } | undefined;
          if (cid && cid !== clientIdRef.current && cur) {
            setRemoteCursors((prev) => ({
              ...prev,
              [cid]: {
                name: String(msg.name || 'Peer'),
                color: String(msg.color || '#2563EB'),
                x: cur.x,
                y: cur.y,
              },
            }));
          }
        } else if (type === 'doc:remote_sync') {
          if (msg.senderId !== clientIdRef.current) {
            callbacksRef.current.onRemoteSync({
              pages: msg.pages as PageDocument[] | null,
              tokens: msg.tokens as DesignTokens | null,
              uxFlow: msg.uxFlow as UxFlowGraph | null,
            });
          }
        } else if (type === 'comment:added' && msg.comment) {
          callbacksRef.current.onRemoteCommentAdded?.(msg.comment as ReviewComment);
        } else if (type === 'comment:resolved' && msg.commentId) {
          callbacksRef.current.onRemoteCommentResolved?.(String(msg.commentId));
        } else if (type === 'review:updated' && typeof msg.status === 'string') {
          setApprovalStatus(msg.status as ApprovalStatus);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closedByUser) {
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [roomId]);

  useEffect(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'user:role', role: userRole }));
    }
  }, [userRole]);

  const sendCursor = useCallback((x: number, y: number, pageId?: string) => {
    const now = Date.now();
    if (now - lastCursorSentRef.current < 45) return;
    lastCursorSentRef.current = now;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'cursor:move', cursor: { x, y, pageId } })
      );
    }
  }, []);

  const broadcastDocument = useCallback(
    (payload: { pages?: PageDocument[]; tokens?: DesignTokens; uxFlow?: UxFlowGraph }) => {
      if (userRole === 'viewer') return;
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'doc:sync', ...payload }));
      }
    },
    [userRole]
  );

  const sendComment = useCallback((comment: ReviewComment) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'comment:add', comment }));
    }
  }, []);

  const sendResolveComment = useCallback((commentId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'comment:resolve', commentId }));
    }
  }, []);

  const sendApprovalStatus = useCallback((status: ApprovalStatus) => {
    setApprovalStatus(status);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'review:status', status }));
    }
  }, []);

  return {
    clientId: clientIdRef.current,
    connected,
    collaborators,
    remoteCursors,
    approvalStatus,
    sendCursor,
    broadcastDocument,
    sendComment,
    sendResolveComment,
    sendApprovalStatus,
  };
}
