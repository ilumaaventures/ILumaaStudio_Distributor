import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Layers,
  ListTree,
  MapPin,
  Maximize2,
  Network,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  UserPlus,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import { AddNetworkPartnerModal } from "../../components/modals/NetworkModals";
import {
  useMlmSummaryQuery,
  useNetworkTreeQuery,
} from "../../hooks/queries/useDistributorQueries";
import type { NetworkNode } from "../../types/distributor";
import {
  findNodeById,
  flattenNetworkTree,
  getAncestorPath,
  getLevelTheme,
  groupNodesByLevel,
  LEVEL_THEMES,
} from "../../utils/networkEngine";
import { formatCurrency } from "../../utils/formatters";
import { useAppSelector } from "../../redux/store";
import {
  getDistributorActivationMessage,
  isDistributorHubActive,
} from "../../utils/distributorActivation";

type ViewMode = "tree" | "levels" | "outline";

export default function NetworkTree() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [searchParams] = useSearchParams();
  const focusId = searchParams.get("focus") || "";

  const {
    data: rootNode,
    isLoading,
    refetch,
    isFetching,
  } = useNetworkTreeQuery();

  const { data: mlmSummary } = useMlmSummaryQuery();

  const [viewMode, setViewMode] = useState<ViewMode>("tree");
  const [selectedNodeId, setSelectedNodeId] = useState<string>(focusId);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(Boolean(focusId));
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<number | "ALL">("ALL");
  const [zoom, setZoom] = useState<number>(100);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [defaultSponsorId, setDefaultSponsorId] = useState<string>("node-root");

  const treeViewportRef = useRef<HTMLDivElement>(null);
  const treeInnerRef = useRef<HTMLDivElement>(null);
  const [treeSize, setTreeSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    if (viewMode !== "tree" || !treeInnerRef.current) return;
    const el = treeInnerRef.current;
    const updateSize = () => {
      setTreeSize({
        width: el.scrollWidth,
        height: el.scrollHeight,
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewMode, rootNode, collapsedIds, search, levelFilter]);

  const handleZoomIn = () => setZoom((z) => Math.min(150, z + 10));
  const handleZoomOut = () => setZoom((z) => Math.max(40, z - 10));
  const handleZoomReset = () => setZoom(100);
  const handleZoomFit = () => {
    const viewportW = treeViewportRef.current?.clientWidth || 0;
    const naturalW = treeInnerRef.current?.scrollWidth || treeSize.width;
    if (viewportW > 0 && naturalW > 0) {
      const fitted = Math.max(
        40,
        Math.min(100, Math.floor(((viewportW - 32) / naturalW) * 100)),
      );
      setZoom(fitted);
    }
  };

  const allNodes = useMemo(
    () => (rootNode ? flattenNetworkTree(rootNode) : []),
    [rootNode],
  );

  const referredNodes = useMemo(
    () => allNodes.filter((n) => n.level >= 1),
    [allNodes],
  );

  const levelBands = useMemo(
    () => (rootNode ? groupNodesByLevel(rootNode) : []),
    [rootNode],
  );

  const referredLevelBands = useMemo(
    () => levelBands.filter((b) => b.level >= 1),
    [levelBands],
  );

  const activeSelected = useMemo(() => {
    if (!rootNode) return null;
    if (selectedNodeId) {
      return findNodeById(rootNode, selectedNodeId) || rootNode;
    }
    return rootNode;
  }, [rootNode, selectedNodeId]);

  const sponsorTrail = useMemo(() => {
    if (!rootNode || !activeSelected) return [];
    return getAncestorPath(rootNode, activeSelected.id);
  }, [rootNode, activeSelected]);

  const totalCommissionFlow = useMemo(
    () =>
      referredNodes.reduce(
        (sum, n) => sum + (n.commissionContribution || 0),
        0,
      ),
    [referredNodes],
  );

  const handleSelectNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setInspectorOpen(true);
  };

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const openAddUnderSponsor = (sponsorId: string) => {
    if (!isDistributorHubActive(user)) {
      toast.error(getDistributorActivationMessage(user));
      navigate("/kyc");
      return;
    }
    setDefaultSponsorId(sponsorId);
    setAddModalOpen(true);
  };

  const nodeMatchesFilter = (node: NetworkNode): boolean => {
    const matchesLevel = levelFilter === "ALL" || node.level === levelFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      node.name.toLowerCase().includes(q) ||
      node.code.toLowerCase().includes(q) ||
      node.city.toLowerCase().includes(q) ||
      node.rank.toLowerCase().includes(q);
    return matchesLevel && matchesQuery;
  };

  // 1. VISUAL ORG-CHART TREE RENDERER (WITH LEVEL-COLORED CARDS & FLOW CONNECTORS)
  const renderVisualTree = (node: NetworkNode) => {
    const theme = getLevelTheme(node.level);
    const children = node.children || [];
    const hasChildren = children.length > 0;
    const isExpanded = !collapsedIds.includes(node.id);
    const isSelected = activeSelected?.id === node.id;
    const isHighlighted = search.trim() !== "" && nodeMatchesFilter(node);
    const isDimmed =
      (levelFilter !== "ALL" && node.level !== levelFilter) ||
      (search.trim() !== "" && !nodeMatchesFilter(node));

    return (
      <div key={node.id} className="flex flex-col items-center">
        {/* Node Card */}
        <div
          onClick={() => handleSelectNode(node.id)}
          className={`relative w-[228px] rounded-2xl border-2 p-3 transition-all cursor-pointer select-none shadow-xs ${
            isSelected
              ? `${theme.border} ${theme.bgSoft} ring-4 ${theme.ring}`
              : isHighlighted
                ? `${theme.border} bg-white dark:bg-slate-900 ring-2 ring-amber-400`
                : `border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:${theme.border}`
          } ${isDimmed ? "opacity-45" : "opacity-100"}`}
        >
          {/* Top Color Strip */}
          <div
            className={`absolute top-0 left-3 right-3 h-1 rounded-b-full ${theme.bgSolid}`}
          />

          <div className="flex items-start justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl ${theme.bgSolid} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
              >
                {node.avatarInitials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {node.level === 0 ? `${node.name} (You)` : node.name}
                </p>
                <p
                  className={`text-[10px] font-mono font-bold ${theme.textAccent}`}
                >
                  {node.code}
                </p>
              </div>
            </div>

            <span
              className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border shrink-0 ${theme.badgeClasses}`}
            >
              {node.level === 0 ? "YOU" : `L${node.level}`}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
            <span className="font-semibold truncate">{node.rank}</span>
            <span className="inline-flex items-center gap-0.5 truncate">
              <MapPin size={9} /> {node.city.split(",")[0]}
            </span>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <span className="text-slate-400 block">Personal PV</span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {formatCurrency(node.personalVolume)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block">Group GV</span>
              <span className={`font-extrabold ${theme.textAccent}`}>
                {formatCurrency(node.groupVolume)}
              </span>
            </div>
          </div>

          {/* Action Bar on Node */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                  node.isGenerationEligible
                    ? "bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                }`}
              >
                {node.generationLabel || `G${node.generation ?? node.level}`}
              </span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                  node.isLevelEligible
                    ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                }`}
              >
                {node.levelLabel ||
                  `L${node.uplineLevel ?? Math.max(1, node.level + 1)}`}
              </span>
              {node.level > 0 && (
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    node.isCommissionEligible
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                  }`}
                >
                  {node.isCommissionEligible
                    ? `${node.generationPct || node.levelPct || node.overrideRate || 0}%`
                    : "Non-Eligible"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {(!mlmSummary ||
                (mlmSummary.config.generationConfig.enabled &&
                  node.level <
                    mlmSummary.config.generationConfig.maxGenerations)) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddUnderSponsor(node.id);
                  }}
                  className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#004AC6] hover:text-white text-slate-600 dark:text-slate-300 transition cursor-pointer"
                  title={`Add partner under ${node.name}`}
                >
                  <Plus size={12} />
                </button>
              )}

              {hasChildren && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.id);
                  }}
                  className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold border flex items-center gap-0.5 cursor-pointer ${theme.badgeClasses}`}
                  title={isExpanded ? "Collapse branch" : "Expand branch"}
                >
                  <span>{children.length}</span>
                  {isExpanded ? (
                    <ChevronDown size={11} />
                  ) : (
                    <ChevronRight size={11} />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Downward Flow Stem & Children Row */}
        {hasChildren && isExpanded && (
          <div className="flex flex-col items-center">
            <div className={`w-0.5 h-4 ${theme.connectorBg}`} />
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border shadow-2xs ${
                getLevelTheme(node.level + 1).badgeClasses
              }`}
            >
              ↓ G{node.level + 1} ·{" "}
              {mlmSummary?.config?.generationConfig?.rules?.find(
                (r) => r.generation === node.level + 1,
              )?.percentage ?? getLevelTheme(node.level + 1).overrideRate}
              % Flow
            </span>
            <div className={`w-0.5 h-4 ${theme.connectorBg}`} />

            <div className="flex items-start justify-center">
              {children.map((child, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === children.length - 1;
                const isOnly = children.length === 1;
                const childTheme = getLevelTheme(child.level);

                return (
                  <div
                    key={child.id}
                    className="flex flex-col items-center px-2.5"
                  >
                    {/* Horizontal branch line */}
                    {!isOnly && (
                      <div className="w-full flex items-center h-0.5">
                        <div
                          className={`flex-1 h-0.5 ${
                            isFirst ? "bg-transparent" : childTheme.connectorBg
                          }`}
                        />
                        <div
                          className={`flex-1 h-0.5 ${
                            isLast ? "bg-transparent" : childTheme.connectorBg
                          }`}
                        />
                      </div>
                    )}
                    {/* Child vertical connector */}
                    <div className={`w-0.5 h-5 ${childTheme.connectorBg}`} />
                    {renderVisualTree(child)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 2. OUTLINE TREE RENDERER (COLLAPSIBLE HIERARCHY WITH LEVEL-COLORED RAILS)
  const renderOutlineNode = (node: NetworkNode, depth = 0) => {
    const theme = getLevelTheme(node.level);
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isExpanded = !collapsedIds.includes(node.id);
    const isSelected = activeSelected?.id === node.id;
    const showRow = nodeMatchesFilter(node);

    return (
      <div
        key={node.id}
        className={
          depth > 0 ? `ml-4 sm:ml-7 pl-4 border-l-2 ${theme.border}` : ""
        }
      >
        {showRow && (
          <div
            onClick={() => handleSelectNode(node.id)}
            className={`my-2 p-3 rounded-2xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isSelected
                ? `${theme.border} ${theme.bgSoft} shadow-xs`
                : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.id);
                  }}
                  className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {isExpanded ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronRight size={14} />
                  )}
                </button>
              ) : (
                <div className="w-6 h-6 shrink-0" />
              )}

              <div
                className={`w-9 h-9 rounded-xl ${theme.bgSolid} text-white font-bold text-xs flex items-center justify-center shrink-0`}
              >
                {node.avatarInitials}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {node.name}
                  </p>
                  <span
                    className={`font-mono text-[10px] font-bold ${theme.textAccent}`}
                  >
                    {node.code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${theme.badgeClasses}`}
                  >
                    L{node.level} · {node.rank}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                  <span>{node.role}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin size={10} /> {node.city}
                  </span>
                  {node.level > 1 && node.sponsorName && (
                    <>
                      <span>·</span>
                      <span className="text-slate-400">
                        Under:{" "}
                        <strong className="text-slate-600 dark:text-slate-300">
                          {node.sponsorName}
                        </strong>
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pl-9 sm:pl-0 shrink-0">
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  PV / GV Flow
                </p>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(node.personalVolume)} /{" "}
                  <span className={theme.textAccent}>
                    {formatCurrency(node.groupVolume)}
                  </span>
                </p>
              </div>
              <StatusBadge status={node.status} />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openAddUnderSponsor(node.id);
                }}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-[#004AC6] hover:text-white transition cursor-pointer"
                title={`Add under ${node.name}`}
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
        )}

        {hasChildren &&
          isExpanded &&
          node.children?.map((child) => renderOutlineNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Network}
        title="My Network · Referred Children & MLM Hierarchy"
        subtitle="View your directly referred L1 partners and their multi-level downline hierarchy"
        // count={referredNodes.length}
        // countLabel="Referred Partners"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        secondaryActions={[
          {
            label: "My Referrals",
            icon: Share2,
            to: "/referrals",
          },
        ]}
        primaryAction={{
          label: "Add Partner to Tree",
          icon: UserPlus,
          onClick: () =>
            openAddUnderSponsor(
              activeSelected?.id || rootNode?.id || "node-root",
            ),
        }}
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Referred Network Nodes"
          value={referredNodes.length}
          subtext={`${referredLevelBands.length} active child levels`}
          icon={Network}
          color="blue"
        />
        <StatCard
          label="Direct L1 Children"
          value={rootNode?.children?.length ?? 0}
          subtext="Partners directly referred by you"
          icon={Users}
          color="teal"
        />
        <StatCard
          label="Group Volume (GV)"
          value={formatCurrency(rootNode?.groupVolume ?? 0)}
          subtext={`Personal PV: ${formatCurrency(rootNode?.personalVolume ?? 0)}`}
          icon={GitBranch}
          color="indigo"
        />
        <StatCard
          label="Downline Commission Flow"
          value={formatCurrency(totalCommissionFlow)}
          subtext="Combined dynamic generation & level flow"
          icon={Sparkles}
          color="emerald"
        />
      </div>

      {/* Permitted Generation & Level Commission Summary */}
      {mlmSummary && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Permitted Commission Structure:
              </span>
              <span className="px-2 py-0.5 rounded-lg font-semibold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                Generations:{" "}
                {mlmSummary.config.generationConfig.enabled
                  ? `G1–G${mlmSummary.config.generationConfig.maxGenerations}`
                  : "Disabled"}
              </span>
              <span className="px-2 py-0.5 rounded-lg font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Levels:{" "}
                {mlmSummary.config.levelConfig.enabled
                  ? `L1–L${mlmSummary.config.levelConfig.maxLevels}`
                  : "Disabled"}
              </span>
              <span className="px-2 py-0.5 rounded-lg font-semibold bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                Plan: {mlmSummary.config.combinationRule}
              </span>
            </div>
            {mlmSummary.records.length > 0 && (
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {mlmSummary.records.length} Commission Ledger Entries
              </span>
            )}
          </div>

          {mlmSummary.upline.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-slate-500">
                Permitted Upline Levels:
              </span>
              {mlmSummary.upline.map((u) => (
                <span
                  key={u.id}
                  className={`px-2 py-0.5 rounded-lg border font-medium ${
                    u.isLevelEligible
                      ? "bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {u.levelLabel}: {u.name} ({u.code})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Level-Wise Color Legend & Quick Level Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setLevelFilter("ALL")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              levelFilter === "ALL"
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900"
                : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            All Child Levels ({referredNodes.length})
          </button>

          {referredLevelBands.map((band) => {
            const isActive = levelFilter === band.level;
            return (
              <button
                key={band.level}
                type="button"
                onClick={() => setLevelFilter(isActive ? "ALL" : band.level)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 transition cursor-pointer ${
                  isActive
                    ? `${band.theme.bgSolid} text-white border-transparent shadow-xs`
                    : `${band.theme.badgeClasses}`
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isActive ? "bg-white" : band.theme.bgSolid
                  }`}
                />
                <span>
                  L{band.level} ({band.nodes.length}) ·{" "}
                  {band.theme.overrideRate}%
                </span>
              </button>
            );
          })}
        </div>

        {/* View Switcher: Visual Tree / Level-Wise Flow / Outline */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
          {[
            { id: "tree" as const, label: "Tree Graph", icon: GitBranch },
            { id: "levels" as const, label: "Level Flow", icon: Layers },
            { id: "outline" as const, label: "Outline", icon: ListTree },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#004AC6] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid: Full Width Tree when Inspector is Closed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div
          className={`${
            inspectorOpen && activeSelected ? "xl:col-span-8" : "xl:col-span-12"
          } bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4 transition-all duration-200`}
        >
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search partner name, code, city, or rank..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {viewMode === "tree" && (
                <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 bg-slate-50 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoom <= 40}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#004AC6] disabled:opacity-35 cursor-pointer"
                    title="Zoom Out (-10%)"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-[11px] font-bold px-1.5 min-w-[42px] text-center">
                    {zoom}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoom >= 150}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#004AC6] disabled:opacity-35 cursor-pointer"
                    title="Zoom In (+10%)"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
                  <button
                    type="button"
                    onClick={handleZoomFit}
                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-[#004AC6] inline-flex items-center gap-1 cursor-pointer"
                    title="Fit full tree width to screen"
                  >
                    <Maximize2 size={11} />
                    <span>Fit</span>
                  </button>
                  {zoom !== 100 && (
                    <button
                      type="button"
                      onClick={handleZoomReset}
                      className="p-1 text-slate-500 hover:text-[#004AC6] cursor-pointer"
                      title="Reset zoom to 100%"
                    >
                      <RotateCcw size={12} />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setCollapsedIds([])}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={() =>
                  setCollapsedIds(
                    allNodes.filter((n) => n.level >= 1).map((n) => n.id),
                  )
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Collapse L2+
              </button>

              {!inspectorOpen && activeSelected && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs font-bold text-[#004AC6] dark:text-blue-400 hover:bg-blue-100 cursor-pointer"
                  title="Open profile details panel"
                >
                  <PanelRightOpen size={13} />
                  <span>Profile Details</span>
                </button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Loading your referred network...
            </div>
          ) : !rootNode ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Unable to load network tree
              </p>
              <p className="text-xs text-slate-500">
                Please ensure your session is active and refresh to load your
                referred partners.
              </p>
            </div>
          ) : viewMode === "tree" ? (
            <div className="relative">
              <div
                ref={treeViewportRef}
                onWheel={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (e.deltaY < 0) handleZoomIn();
                    else handleZoomOut();
                  }
                }}
                className="overflow-auto py-6 px-4 pb-16 bg-slate-50/50 dark:bg-slate-950/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 min-h-[420px]"
              >
                <div
                  style={{
                    width:
                      treeSize.width > 0
                        ? `${Math.ceil(treeSize.width * (zoom / 100))}px`
                        : "auto",
                    height:
                      treeSize.height > 0
                        ? `${Math.ceil(treeSize.height * (zoom / 100))}px`
                        : "auto",
                  }}
                  className="mx-auto relative transition-all duration-150"
                >
                  <div
                    ref={treeInnerRef}
                    style={{
                      transform: `scale(${zoom / 100})`,
                      transformOrigin: "top left",
                    }}
                    className="w-max transition-transform duration-150"
                  >
                    {renderVisualTree(rootNode)}
                  </div>
                </div>
                {(rootNode.children || []).length === 0 && (
                  <div className="mt-6 max-w-md mx-auto text-center p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      No Referred Downline Children Yet
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Only partners referred under your code and their children
                      appear in this tree. Share your referral link or add a
                      direct L1 partner!
                    </p>
                  </div>
                )}
              </div>

              {/* Floating Tree-Only Zoom Controls HUD */}
              <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-2 py-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 40}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#004AC6] disabled:opacity-35 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleZoomReset}
                  className="px-2 py-1 rounded-lg text-[11px] font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[46px] text-center cursor-pointer"
                  title="Reset zoom to 100%"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= 150}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#004AC6] disabled:opacity-35 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
                <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  onClick={handleZoomFit}
                  className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 hover:bg-blue-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="Fit full tree to screen width"
                >
                  <Maximize2 size={11} />
                  <span>Fit Screen</span>
                </button>
              </div>
            </div>
          ) : viewMode === "levels" ? (
            <div className="space-y-4">
              {referredLevelBands.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No referred child levels yet. Onboard a direct L1 partner to
                  view level-wise flows.
                </div>
              ) : (
                referredLevelBands
                  .filter(
                    (band) =>
                      levelFilter === "ALL" || band.level === levelFilter,
                  )
                  .map((band, bandIdx, arr) => {
                    const visibleNodes = band.nodes.filter(nodeMatchesFilter);
                    return (
                      <div key={band.level} className="space-y-3">
                        <div
                          className={`rounded-2xl border-2 p-4 ${band.theme.border} ${band.theme.bgSoft}`}
                        >
                          {/* Level Band Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/70 dark:border-slate-700/60">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-7 h-7 rounded-xl ${band.theme.bgSolid} text-white font-extrabold text-xs flex items-center justify-center`}
                              >
                                L{band.level}
                              </span>
                              <div>
                                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  {band.theme.label}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                  {visibleNodes.length} partner(s) · Override
                                  Rate:{" "}
                                  <strong>{band.theme.overrideRate}%</strong>
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 text-xs">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                                  Level Volume
                                </span>
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                  {formatCurrency(band.totalPv)}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                                  Commission Flow
                                </span>
                                <span
                                  className={`font-extrabold ${band.theme.textAccent}`}
                                >
                                  {formatCurrency(band.totalFlow)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Level Nodes Grid */}
                          {visibleNodes.length === 0 ? (
                            <p className="text-xs text-slate-400 py-2">
                              No partners at this level match your search.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {visibleNodes.map((node) => {
                                const isSelected =
                                  activeSelected?.id === node.id;
                                return (
                                  <div
                                    key={node.id}
                                    onClick={() => handleSelectNode(node.id)}
                                    className={`p-3 rounded-xl bg-white dark:bg-slate-900 border transition cursor-pointer space-y-2 ${
                                      isSelected
                                        ? `${band.theme.border} ring-2 ${band.theme.ring}`
                                        : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div
                                          className={`w-8 h-8 rounded-lg ${band.theme.bgSolid} text-white text-xs font-bold flex items-center justify-center shrink-0`}
                                        >
                                          {node.avatarInitials}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                            {node.name}
                                          </p>
                                          <p className="text-[10px] font-mono text-slate-400">
                                            {node.code} · {node.city}
                                          </p>
                                        </div>
                                      </div>
                                      <StatusBadge status={node.status} />
                                    </div>

                                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 dark:border-slate-800">
                                      <span className="text-slate-500 truncate">
                                        {node.sponsorName
                                          ? `From: ${node.sponsorName}`
                                          : "Root Node"}
                                      </span>
                                      <span
                                        className={`font-extrabold ${band.theme.textAccent}`}
                                      >
                                        +
                                        {formatCurrency(
                                          node.commissionContribution,
                                        )}{" "}
                                        flow
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {bandIdx < arr.length - 1 && (
                          <div className="flex items-center justify-center">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500">
                              <ArrowDown size={12} className="text-[#004AC6]" />
                              <span>
                                Flows to Level {arr[bandIdx + 1].level} (
                                {arr[bandIdx + 1].theme.overrideRate}%
                                Commission)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          ) : (
            <div>
              {(rootNode.children || []).length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No referred child partners under your hub yet.
                </div>
              ) : (
                (rootNode.children || []).map((child) =>
                  renderOutlineNode(child, 0),
                )
              )}
            </div>
          )}
        </div>

        {/* Right Sticky Flow & Node Inspector (Closable to restore Full-Width Tree) */}
        {inspectorOpen && activeSelected && (
          <div className="xl:col-span-4">
            {(() => {
              const selTheme = getLevelTheme(activeSelected.level);
              return (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4 sticky top-20">
                  <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl ${selTheme.bgSolid} text-white font-extrabold text-sm flex items-center justify-center shrink-0`}
                      >
                        {activeSelected.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {activeSelected.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {activeSelected.role}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${selTheme.badgeClasses}`}
                        >
                          {selTheme.shortLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectorOpen(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 dark:text-slate-300 text-[11px] font-bold transition cursor-pointer shrink-0"
                      title="Close profile details and expand tree full-width"
                    >
                      <X size={13} />
                      <span>Close</span>
                    </button>
                  </div>

                  {/* Network Flow Path from You (No Upline Parent Shown) */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 space-y-2">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Downline Flow Path From Your Hub
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      {sponsorTrail.map((step, i) => {
                        const st = getLevelTheme(step.level);
                        return (
                          <span
                            key={step.id}
                            className="inline-flex items-center gap-1"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedNodeId(step.id)}
                              className={`px-2 py-0.5 rounded-md font-bold border cursor-pointer ${st.badgeClasses}`}
                            >
                              {step.level === 0
                                ? "You"
                                : `L${step.level} ${step.name.split(" ")[0]}`}
                            </button>
                            {i < sponsorTrail.length - 1 && (
                              <ArrowRight
                                size={11}
                                className="text-slate-400"
                              />
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Distributor ID
                      </p>
                      <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                        {activeSelected.code}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Status
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={activeSelected.status} />
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Personal PV
                      </p>
                      <p className="font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {formatCurrency(activeSelected.personalVolume)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Group GV
                      </p>
                      <p
                        className={`font-extrabold mt-0.5 ${selTheme.textAccent}`}
                      >
                        {formatCurrency(activeSelected.groupVolume)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Level Override Rate
                      </span>
                      <span className={`font-extrabold ${selTheme.textAccent}`}>
                        {activeSelected.overrideRate ?? selTheme.overrideRate}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Monthly Commission Flow
                      </span>
                      <span className="font-extrabold text-emerald-600">
                        +{formatCurrency(activeSelected.commissionContribution)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Direct Downlines</span>
                      <span className="font-bold">
                        {activeSelected.directCount}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Region</span>
                      <span className="font-bold">{activeSelected.city}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Onboarded</span>
                      <span className="font-bold">
                        {activeSelected.joinedAt}
                      </span>
                    </div>
                  </div>

                  {/* Referred Businesses under Selected Distributor */}
                  <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/50 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                        <Building2 size={13} />
                        Referred Businesses (
                        {activeSelected.referredBusinesses?.length || 0})
                      </span>
                      <span className="text-[10px] font-bold text-purple-600">
                        Team Total:{" "}
                        {activeSelected.teamReferredBusinessesCount ?? 0}
                      </span>
                    </div>
                    {(activeSelected.referredBusinesses || []).length > 0 ? (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {(activeSelected.referredBusinesses || []).map(
                          (biz) => (
                            <div
                              key={biz.id}
                              className="flex items-center justify-between gap-2 text-[11px] bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-purple-100 dark:border-purple-900/40"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate">
                                  {biz.businessName}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {biz.subdomain
                                    ? `${biz.subdomain}.studio.localhost`
                                    : biz.city || "Merchant"}
                                </p>
                              </div>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-100 text-emerald-700 shrink-0">
                                {biz.status || "pending"}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        No direct businesses registered under this hub yet.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddUnderSponsor(activeSelected.id)}
                    className="w-full py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <UserPlus size={14} />
                    <span>
                      Add Downline Under {activeSelected.name.split(" ")[0]}
                    </span>
                  </button>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Allowed Pipeline Commission Flow Summary Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
        <p className="text-[11px] font-bold uppercase text-slate-400">
          Allowed Pipeline &amp; Commission Flow Architecture
        </p>
        {mlmSummary ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {mlmSummary.config.generationConfig.enabled &&
              mlmSummary.config.generationConfig.rules
                .filter((r) => r.enabled)
                .map((rule) => {
                  const t = getLevelTheme(rule.generation);
                  return (
                    <div
                      key={`gen-${rule.generation}`}
                      className={`p-3 rounded-xl border ${t.border} ${t.bgSoft} space-y-1`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-extrabold ${t.textAccent}`}
                        >
                          G{rule.generation} (Downline)
                        </span>
                        <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                          {rule.percentage}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {rule.label}
                      </p>
                    </div>
                  );
                })}
            {mlmSummary.config.levelConfig.enabled &&
              mlmSummary.config.levelConfig.rules
                .filter((r) => r.enabled)
                .map((rule) => (
                  <div
                    key={`lvl-${rule.level}`}
                    className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/30 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                        {rule.code} (Upline)
                      </span>
                      <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                        {rule.percentage}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {rule.name}
                    </p>
                  </div>
                ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LEVEL_THEMES.slice(0, 2).map((t) => (
              <div
                key={t.level}
                className={`p-3 rounded-xl border ${t.border} ${t.bgSoft} space-y-1`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-extrabold ${t.textAccent}`}>
                    {t.shortLabel}
                  </span>
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                    {t.overrideRate}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t.label.split("·")[1]?.trim()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddNetworkPartnerModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        defaultSponsorId={defaultSponsorId}
      />
    </div>
  );
}
