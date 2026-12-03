import { DesignBranch, DesignTokens, PageDocument } from '../types/builder';
import { countNodes, generateElementId } from './schema';

export interface BranchDiffSummary {
  branchName: string;
  addedPages: string[];
  removedPages: string[];
  modifiedPages: Array<{ pageName: string; nodeDelta: number }>;
  tokenChanges: string[];
}

export function createDesignBranch(
  name: string,
  pages: PageDocument[],
  tokens: DesignTokens
): DesignBranch {
  return {
    id: generateElementId('branch'),
    name: name.trim() || 'feature-branch',
    baseTimestamp: Date.now(),
    pages: JSON.parse(JSON.stringify(pages)),
    tokens: JSON.parse(JSON.stringify(tokens)),
  };
}

export function computeBranchDiff(
  sourcePages: PageDocument[],
  sourceTokens: DesignTokens,
  targetBranch: DesignBranch
): BranchDiffSummary {
  const sourceIds = new Map(sourcePages.map((p) => [p.id, p]));
  const branchIds = new Map(targetBranch.pages.map((p) => [p.id, p]));

  const addedPages = sourcePages
    .filter((p) => !branchIds.has(p.id))
    .map((p) => p.name);
  const removedPages = targetBranch.pages
    .filter((p) => !sourceIds.has(p.id))
    .map((p) => p.name);

  const modifiedPages: Array<{ pageName: string; nodeDelta: number }> = [];
  for (const p of sourcePages) {
    const base = branchIds.get(p.id);
    if (!base) continue;
    if (JSON.stringify(p) !== JSON.stringify(base)) {
      modifiedPages.push({
        pageName: p.name,
        nodeDelta: countNodes(p.root) - countNodes(base.root),
      });
    }
  }

  const tokenChanges: string[] = [];
  for (const [k, v] of Object.entries(sourceTokens.colors)) {
    const baseVal = (targetBranch.tokens.colors as Record<string, string>)[k];
    if (baseVal !== v) {
      tokenChanges.push(`color.${k}: ${baseVal} -> ${v}`);
    }
  }
  if (sourceTokens.radii.md !== targetBranch.tokens.radii.md) {
    tokenChanges.push(`radii.md: ${targetBranch.tokens.radii.md} -> ${sourceTokens.radii.md}`);
  }

  return {
    branchName: targetBranch.name,
    addedPages,
    removedPages,
    modifiedPages,
    tokenChanges,
  };
}

export function mergeBranchIntoTarget(
  featurePages: PageDocument[],
  featureTokens: DesignTokens
): { pages: PageDocument[]; tokens: DesignTokens } {
  return {
    pages: JSON.parse(JSON.stringify(featurePages)),
    tokens: JSON.parse(JSON.stringify(featureTokens)),
  };
}
