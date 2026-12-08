import type { NetworkNode, TeamMember } from "../types/distributor";

export interface LevelTheme {
  level: number;
  label: string;
  shortLabel: string;
  overrideRate: number;
  hex: string;
  bgSoft: string;
  bgSolid: string;
  textAccent: string;
  border: string;
  ring: string;
  connectorBg: string;
  badgeClasses: string;
}

export const LEVEL_THEMES: LevelTheme[] = [
  {
    level: 0,
    label: "Level 0 · Master Root Hub",
    shortLabel: "L0 Root",
    overrideRate: 18,
    hex: "#004AC6",
    bgSoft: "bg-blue-50/80 dark:bg-blue-950/30",
    bgSolid: "bg-[#004AC6]",
    textAccent: "text-[#004AC6] dark:text-blue-400",
    border: "border-blue-300 dark:border-blue-800",
    ring: "ring-blue-500/30",
    connectorBg: "bg-blue-400 dark:bg-blue-600",
    badgeClasses:
      "bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  {
    level: 1,
    label: "Level 1 · Direct Regional Leads",
    shortLabel: "L1 Direct",
    overrideRate: 7,
    hex: "#0D9488",
    bgSoft: "bg-teal-50/80 dark:bg-teal-950/30",
    bgSolid: "bg-teal-600",
    textAccent: "text-teal-700 dark:text-teal-400",
    border: "border-teal-300 dark:border-teal-800",
    ring: "ring-teal-500/30",
    connectorBg: "bg-teal-400 dark:bg-teal-600",
    badgeClasses:
      "bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800",
  },
  {
    level: 2,
    label: "Level 2 · Sub-Hub Network",
    shortLabel: "L2 Sub-Hub",
    overrideRate: 4,
    hex: "#6366F1",
    bgSoft: "bg-indigo-50/80 dark:bg-indigo-950/30",
    bgSolid: "bg-indigo-600",
    textAccent: "text-indigo-700 dark:text-indigo-400",
    border: "border-indigo-300 dark:border-indigo-800",
    ring: "ring-indigo-500/30",
    connectorBg: "bg-indigo-400 dark:bg-indigo-600",
    badgeClasses:
      "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
  },
  {
    level: 3,
    label: "Level 3 · Field Associates",
    shortLabel: "L3 Field",
    overrideRate: 2.5,
    hex: "#D97706",
    bgSoft: "bg-amber-50/80 dark:bg-amber-950/30",
    bgSolid: "bg-amber-600",
    textAccent: "text-amber-700 dark:text-amber-400",
    border: "border-amber-300 dark:border-amber-800",
    ring: "ring-amber-500/30",
    connectorBg: "bg-amber-400 dark:bg-amber-600",
    badgeClasses:
      "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  {
    level: 4,
    label: "Level 4+ · Extended Network",
    shortLabel: "L4+ Extended",
    overrideRate: 1.5,
    hex: "#9333EA",
    bgSoft: "bg-purple-50/80 dark:bg-purple-950/30",
    bgSolid: "bg-purple-600",
    textAccent: "text-purple-700 dark:text-purple-400",
    border: "border-purple-300 dark:border-purple-800",
    ring: "ring-purple-500/30",
    connectorBg: "bg-purple-400 dark:bg-purple-600",
    badgeClasses:
      "bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  },
];

export function getLevelTheme(level: number): LevelTheme {
  if (level <= 0) return LEVEL_THEMES[0];
  if (level >= LEVEL_THEMES.length - 1) return LEVEL_THEMES[LEVEL_THEMES.length - 1];
  return LEVEL_THEMES[level];
}

/**
 * Recursively recomputes depth levels, sponsor breadcrumbs, direct counts,
 * group volume (PV + downline GV), and commission flow contribution.
 */
export function recalculateNetworkTree(
  node: NetworkNode,
  depth = 0,
  sponsor?: { id: string; name: string },
): NetworkNode {
  const theme = getLevelTheme(depth);
  const nextChildren = (node.children || []).map((child) =>
    recalculateNetworkTree(child, depth + 1, { id: node.id, name: node.name }),
  );

  const childrenGroupVol = nextChildren.reduce(
    (sum, child) => sum + child.groupVolume,
    0,
  );
  const groupVolume = node.personalVolume + childrenGroupVol;
  const overrideRate = theme.overrideRate;
  const commissionContribution = Math.round(
    (node.personalVolume * overrideRate) / 100,
  );
  const ownBizCount = Array.isArray(node.referredBusinesses)
    ? node.referredBusinesses.length
    : node.referredBusinessesCount || 0;
  const teamReferredBusinessesCount =
    ownBizCount +
    nextChildren.reduce(
      (sum, child) => sum + (child.teamReferredBusinessesCount || 0),
      0,
    );

  return {
    ...node,
    level: depth,
    sponsorId: sponsor?.id,
    sponsorName: sponsor?.name,
    directCount: nextChildren.length,
    groupVolume,
    overrideRate,
    commissionContribution,
    referredBusinessesCount: ownBizCount,
    teamReferredBusinessesCount,
    children: nextChildren,
  };
}

export function flattenNetworkTree(node: NetworkNode): NetworkNode[] {
  const list: NetworkNode[] = [node];
  if (node.children) {
    node.children.forEach((child) => {
      list.push(...flattenNetworkTree(child));
    });
  }
  return list;
}

export function findNodeById(
  root: NetworkNode,
  nodeId: string,
): NetworkNode | null {
  if (root.id === nodeId) return root;
  if (!root.children) return null;
  for (const child of root.children) {
    const found = findNodeById(child, nodeId);
    if (found) return found;
  }
  return null;
}

export function getAncestorPath(
  root: NetworkNode,
  targetId: string,
  trail: NetworkNode[] = [],
): NetworkNode[] {
  const nextTrail = [...trail, root];
  if (root.id === targetId) return nextTrail;
  if (!root.children) return [];
  for (const child of root.children) {
    const found = getAncestorPath(child, targetId, nextTrail);
    if (found.length > 0) return found;
  }
  return [];
}

export function insertChildNode(
  root: NetworkNode,
  sponsorId: string,
  newChild: NetworkNode,
): NetworkNode {
  if (root.id === sponsorId) {
    return recalculateNetworkTree({
      ...root,
      children: [...(root.children || []), newChild],
    });
  }

  return recalculateNetworkTree({
    ...root,
    children: (root.children || []).map((child) =>
      insertChildNode(child, sponsorId, newChild),
    ),
  });
}

export function groupNodesByLevel(root: NetworkNode): Array<{
  level: number;
  theme: LevelTheme;
  nodes: NetworkNode[];
  totalPv: number;
  totalFlow: number;
}> {
  const flat = flattenNetworkTree(root);
  const levelMap = new Map<number, NetworkNode[]>();
  flat.forEach((n) => {
    const list = levelMap.get(n.level) || [];
    list.push(n);
    levelMap.set(n.level, list);
  });

  return Array.from(levelMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([level, nodes]) => ({
      level,
      theme: getLevelTheme(level),
      nodes,
      totalPv: nodes.reduce((s, n) => s + n.personalVolume, 0),
      totalFlow: nodes.reduce((s, n) => s + (n.commissionContribution || 0), 0),
    }));
}

export function buildTeamMembersFromTree(
  root: NetworkNode,
  existing: TeamMember[] = [],
): TeamMember[] {
  const flat = flattenNetworkTree(root).filter((n) => n.level > 0);
  const existingMap = new Map(existing.map((e) => [e.code, e]));

  return flat.map((n, idx) => {
    const prev = existingMap.get(n.code);
    return {
      id: prev?.id || `tm-${n.id}`,
      nodeId: n.id,
      code: n.code,
      name: n.name,
      email:
        n.email ||
        prev?.email ||
        `${n.name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@ilumaapartners.in`,
      phone: n.phone || prev?.phone || `+91 98${100 + idx} 445${10 + idx}`,
      region: n.city,
      sponsorName: n.sponsorName || root.name,
      rank: n.rank,
      level: n.level,
      monthlySales: n.personalVolume,
      ordersCompleted: prev?.ordersCompleted ?? Math.max(4, Math.round(n.personalVolume / 5200)),
      status: n.status === "Pending" ? "Inactive" : n.status,
      joinedDate: n.joinedAt,
      kycVerified: prev?.kycVerified ?? n.status === "Active",
    };
  });
}
