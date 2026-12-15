import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Network,
  Sparkles,
  Globe,
  ShieldCheck,
  Box,
  Database,
  Zap,
  Workflow,
  HardDrive,
  Activity,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  LayoutGrid,
  Plus,
  Link2,
  Trash2,
  Copy,
  Check,
  Download,
  AlertTriangle,
  X,
  ArrowRight,
  Loader2,
  Code2
} from 'lucide-react';
import {
  ArchEdge,
  ArchNode,
  ArchNodeCategory,
  ArchitectureTopology,
  AuditLog,
  UserProfile
} from '../types';
import { ARCHITECTURE_PRESETS } from '../data/architecturePresets';

interface ArchitectureTabProps {
  currentUser: UserProfile;
  onAddAuditLog: (log: AuditLog) => void;
}

const NODE_WIDTH = 188;
const NODE_HEIGHT = 104;

const CATEGORY_META: Record<
  ArchNodeCategory,
  {
    label: string;
    accentText: string;
    accentBg: string;
    accentBorder: string;
    icon: React.ReactNode;
  }
> = {
  ingress: {
    label: 'Edge / Ingress',
    accentText: 'text-sky-600 dark:text-sky-400',
    accentBg: 'bg-sky-500/10',
    accentBorder: 'border-sky-500/40',
    icon: <Globe className="h-3.5 w-3.5" />
  },
  gateway: {
    label: 'API Gateway',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentBg: 'bg-indigo-500/10',
    accentBorder: 'border-indigo-500/40',
    icon: <Network className="h-3.5 w-3.5" />
  },
  security: {
    label: 'IAM & Vault',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBg: 'bg-amber-500/10',
    accentBorder: 'border-amber-500/40',
    icon: <ShieldCheck className="h-3.5 w-3.5" />
  },
  service: {
    label: 'Microservice',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBg: 'bg-emerald-500/10',
    accentBorder: 'border-emerald-500/40',
    icon: <Box className="h-3.5 w-3.5" />
  },
  queue: {
    label: 'Event Queue',
    accentText: 'text-violet-600 dark:text-violet-400',
    accentBg: 'bg-violet-500/10',
    accentBorder: 'border-violet-500/40',
    icon: <Workflow className="h-3.5 w-3.5" />
  },
  cache: {
    label: 'Cache Layer',
    accentText: 'text-rose-600 dark:text-rose-400',
    accentBg: 'bg-rose-500/10',
    accentBorder: 'border-rose-500/40',
    icon: <Zap className="h-3.5 w-3.5" />
  },
  database: {
    label: 'Database Cluster',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    accentBg: 'bg-cyan-500/10',
    accentBorder: 'border-cyan-500/40',
    icon: <Database className="h-3.5 w-3.5" />
  },
  storage: {
    label: 'Object Storage',
    accentText: 'text-teal-600 dark:text-teal-400',
    accentBg: 'bg-teal-500/10',
    accentBorder: 'border-teal-500/40',
    icon: <HardDrive className="h-3.5 w-3.5" />
  },
  observability: {
    label: 'Observability',
    accentText: 'text-orange-600 dark:text-orange-400',
    accentBg: 'bg-orange-500/10',
    accentBorder: 'border-orange-500/40',
    icon: <Activity className="h-3.5 w-3.5" />
  }
};

const PROMPT_SUGGESTIONS = [
  'Platform fintech syariah multi-tenant dengan payment gateway SNAP BI, deteksi fraud real-time, Kafka event bus, Redis cluster, dan PostgreSQL sharded',
  'Sistem e-learning & live streaming kajian berskala 100 ribu pengguna dengan CDN global, transcoding worker, search engine, dan read-replica database',
  'Backend manajemen rantai pasok halal & UMKM dengan REST/gRPC gateway, microservice inventori, message queue, dan audit storage WORM'
];

export const ArchitectureTab: React.FC<ArchitectureTabProps> = ({
  currentUser,
  onAddAuditLog
}) => {
  const [topology, setTopology] = useState<ArchitectureTopology>(ARCHITECTURE_PRESETS[0]);
  const [prompt, setPrompt] = useState<string>(
    'Platform microservices enterprise untuk portal dakwah, pembayaran QRIS/VA syariah real-time, RBAC terpusat, antrean notifikasi Kafka, cache Redis, dan PostgreSQL Multi-AZ.'
  );
  const [cloudProvider, setCloudProvider] = useState<string>('GCP / GKE');
  const [scaleTier, setScaleTier] = useState<string>('Enterprise HA');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Selection & Inspector
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'details' | 'mermaid'>('details');

  // Canvas Pan & Zoom
  const [zoom, setZoom] = useState<number>(0.92);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 18, y: 18 });
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Dragging state
  const dragRef = useRef<{
    mode: 'node' | 'pan' | null;
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ mode: null, startClientX: 0, startClientY: 0, origX: 0, origY: 0, moved: false });

  // Connect mode
  const [connectMode, setConnectMode] = useState<boolean>(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);

  // Add node modal
  const [showAddNode, setShowAddNode] = useState<boolean>(false);
  const [newNodeName, setNewNodeName] = useState<string>('');
  const [newNodeTech, setNewNodeTech] = useState<string>('');
  const [newNodeCategory, setNewNodeCategory] = useState<ArchNodeCategory>('service');
  const [newNodePort, setNewNodePort] = useState<string>('8080/gRPC');
  const [newNodeReplicas, setNewNodeReplicas] = useState<string>('2 Pods');

  // Clipboard feedback
  const [copiedMermaid, setCopiedMermaid] = useState<boolean>(false);

  const selectedNode = useMemo(
    () => topology.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [topology.nodes, selectedNodeId]
  );

  const selectedEdge = useMemo(
    () => topology.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [topology.edges, selectedEdgeId]
  );

  // Window pointer move/up handlers for smooth dragging and panning
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.mode) return;

      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        d.moved = true;
      }

      if (d.mode === 'node' && d.nodeId) {
        const nextX = Math.max(16, Math.round(d.origX + dx / zoom));
        const nextY = Math.max(16, Math.round(d.origY + dy / zoom));
        const targetId = d.nodeId;
        setTopology((prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) => (n.id === targetId ? { ...n, x: nextX, y: nextY } : n))
        }));
      } else if (d.mode === 'pan') {
        setPan({
          x: Math.round(d.origX + dx),
          y: Math.round(d.origY + dy)
        });
      }
    };

    const handlePointerUp = () => {
      dragRef.current.mode = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [zoom]);

  const handleNodePointerDown = (e: React.PointerEvent, node: ArchNode) => {
    e.stopPropagation();

    if (connectMode) {
      if (!connectSourceId) {
        setConnectSourceId(node.id);
      } else if (connectSourceId === node.id) {
        setConnectSourceId(null);
      } else {
        const alreadyExists = topology.edges.some(
          (ed) => ed.source === connectSourceId && ed.target === node.id
        );
        if (!alreadyExists) {
          const isDbTarget = node.category === 'database' || node.category === 'cache' || node.category === 'storage';
          const isQueueTarget = node.category === 'queue';
          const newEdge: ArchEdge = {
            id: `edge-${Date.now()}`,
            source: connectSourceId,
            target: node.id,
            protocol: isDbTarget ? 'SQL/TLS' : isQueueTarget ? 'Async Event' : 'gRPC mTLS',
            trafficType: isDbTarget ? 'data' : isQueueTarget ? 'async' : 'sync',
            label: isDbTarget ? 'Data R/W' : isQueueTarget ? 'Publish' : 'RPC Call'
          };
          setTopology((prev) => ({
            ...prev,
            edges: [...prev.edges, newEdge]
          }));
          setSelectedEdgeId(newEdge.id);
          setSelectedNodeId(null);
        }
        setConnectSourceId(null);
        setConnectMode(false);
      }
      return;
    }

    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    setInspectorTab('details');

    dragRef.current = {
      mode: 'node',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.canvasBg) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    if (connectMode) {
      setConnectSourceId(null);
    }
    dragRef.current = {
      mode: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false
    };
  };

  const handleGenerateWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setApiError(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);

    try {
      const response = await fetch('/api/architecture/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          cloudProvider,
          scaleTier
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Permintaan gagal (${response.status}).`);
      }

      if (!payload?.diagram?.nodes) {
        throw new Error('Respons server tidak memuat struktur diagram yang valid.');
      }

      setTopology(payload.diagram as ArchitectureTopology);
      setZoom(0.92);
      setPan({ x: 18, y: 18 });

      onAddAuditLog({
        id: `AUD-${Date.now().toString().slice(-4)}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        userId: currentUser.id,
        userName: currentUser.name,
        action: 'AI_ARCHITECTURE_GENERATED',
        module: 'Cloud Architecture Studio',
        ipAddress: '103.144.12.89',
        status: 'Success',
        details: `Topologi "${payload.diagram.title}" (${payload.diagram.nodes.length} node, ${payload.diagram.edges.length} edge) dihasilkan via Gemini AI untuk ${cloudProvider}`
      });
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Gagal menghasilkan arsitektur AI.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadPreset = (preset: ArchitectureTopology) => {
    setApiError(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setTopology({
      ...preset,
      nodes: preset.nodes.map((n) => ({ ...n })),
      edges: preset.edges.map((e) => ({ ...e }))
    });
    setZoom(0.92);
    setPan({ x: 18, y: 18 });
  };

  const handleAutoLayout = () => {
    const byLayer = new Map<number, ArchNode[]>();
    topology.nodes.forEach((n) => {
      const layer = Math.max(0, Math.min(4, n.layer));
      const group = byLayer.get(layer) ?? [];
      group.push(n);
      byLayer.set(layer, group);
    });

    const layerX: Record<number, number> = {
      0: 45,
      1: 270,
      2: 505,
      3: 745,
      4: 975
    };

    const nextNodes: ArchNode[] = [];
    const canvasH = 620;
    for (const [layer, group] of byLayer.entries()) {
      const gap = 24;
      const totalH = group.length * NODE_HEIGHT + Math.max(0, group.length - 1) * gap;
      const startY = Math.max(32, Math.round((canvasH - totalH) / 2));
      group.forEach((node, idx) => {
        nextNodes.push({
          ...node,
          x: layerX[layer] ?? 505,
          y: startY + idx * (NODE_HEIGHT + gap)
        });
      });
    }

    setTopology((prev) => ({ ...prev, nodes: nextNodes }));
    setZoom(0.92);
    setPan({ x: 18, y: 18 });
  };

  const handleUpdateSelectedNode = (patch: Partial<ArchNode>) => {
    if (!selectedNodeId) return;
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n))
    }));
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
      edges: prev.edges.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId)
    }));
    setSelectedNodeId(null);
  };

  const handleDeleteSelectedEdge = () => {
    if (!selectedEdgeId) return;
    setTopology((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => e.id !== selectedEdgeId)
    }));
    setSelectedEdgeId(null);
  };

  const handleAddCustomNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;

    const layerMap: Record<ArchNodeCategory, number> = {
      ingress: 0,
      gateway: 1,
      security: 1,
      service: 2,
      queue: 3,
      cache: 3,
      observability: 3,
      database: 4,
      storage: 4
    };
    const layer = layerMap[newNodeCategory];
    const xByLayer: Record<number, number> = { 0: 45, 1: 270, 2: 505, 3: 745, 4: 975 };
    const existingInLayer = topology.nodes.filter((n) => n.layer === layer).length;

    const created: ArchNode = {
      id: `node-${Date.now().toString().slice(-5)}`,
      name: newNodeName.trim(),
      category: newNodeCategory,
      tech: newNodeTech.trim() || 'Kubernetes Workload',
      layer,
      x: xByLayer[layer],
      y: 60 + existingInLayer * 130,
      replicas: newNodeReplicas.trim() || '2 Pods',
      cpuMem: '2 vCPU / 4 GB',
      port: newNodePort.trim() || '8080/HTTP',
      description: 'Komponen infrastruktur kustom ditambahkan oleh Cloud Architect.',
      haMode: 'Multi-AZ'
    };

    setTopology((prev) => ({
      ...prev,
      nodes: [...prev.nodes, created]
    }));
    setSelectedNodeId(created.id);
    setSelectedEdgeId(null);
    setNewNodeName('');
    setNewNodeTech('');
    setShowAddNode(false);
  };

  const mermaidSyntax = useMemo(() => {
    const sanitizeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, '_');
    const lines = ['flowchart LR'];
    topology.nodes.forEach((n) => {
      const safeId = sanitizeId(n.id);
      const label = `${n.name}\\n[${n.tech}]`;
      if (n.category === 'database' || n.category === 'storage') {
        lines.push(`  ${safeId}[("${label}")]`);
      } else {
        lines.push(`  ${safeId}["${label}"]`);
      }
    });
    topology.edges.forEach((edge) => {
      const arrow = edge.trafficType === 'async' ? '-.->' : '-->';
      lines.push(
        `  ${sanitizeId(edge.source)} ${arrow}|"${edge.protocol}: ${edge.label}"| ${sanitizeId(edge.target)}`
      );
    });
    return lines.join('\n');
  }, [topology]);

  const handleCopyMermaid = async () => {
    try {
      await navigator.clipboard.writeText(mermaidSyntax);
      setCopiedMermaid(true);
      setTimeout(() => setCopiedMermaid(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by permissions
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(topology, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topology.id || 'cloud-topology'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onAddAuditLog({
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'ARCHITECTURE_TOPOLOGY_EXPORTED',
      module: 'Cloud Architecture Studio',
      ipAddress: '103.144.12.89',
      status: 'Success',
      details: `Blueprint arsitektur "${topology.title}" diekspor sebagai spesifikasi JSON`
    });
  };

  const nodeMap = useMemo(() => {
    const map = new Map<string, ArchNode>();
    topology.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [topology.nodes]);

  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return { incoming: [] as ArchEdge[], outgoing: [] as ArchEdge[] };
    return {
      incoming: topology.edges.filter((e) => e.target === selectedNodeId),
      outgoing: topology.edges.filter((e) => e.source === selectedNodeId)
    };
  }, [topology.edges, selectedNodeId]);

  return (
    <div className="space-y-6">
      {/* Header & Preset Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Network className="h-6 w-6 text-emerald-500 shrink-0" />
            Studio Topologi &amp; Generator Arsitektur Cloud AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Rancang, visualisasikan, dan modifikasi topologi microservices serta cluster database secara interaktif menggunakan pemodelan Gemini AI.
          </p>
        </div>

        {/* Preset Topology Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start lg:self-auto">
          {ARCHITECTURE_PRESETS.map((preset) => {
            const active = topology.id === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleLoadPreset(preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {preset.id === 'preset-islamicity-core'
                  ? 'Core Ledger HA'
                  : preset.id === 'preset-zakat-payment'
                    ? 'Zakat Payment Hub'
                    : 'Observability Mesh'}
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Prompt Architect Bar */}
      <form
        onSubmit={handleGenerateWithAI}
        className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 space-y-3"
      >
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1 space-y-2">
            <label
              htmlFor="arch-ai-prompt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Deskripsikan Kebutuhan Layanan Microservices &amp; Database
            </label>
            <textarea
              id="arch-ai-prompt"
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Arsitektur fintech syariah dengan API Gateway, microservice pembayaran, Kafka event bus, Redis lock, dan PostgreSQL HA..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 lg:w-56 shrink-0">
            <div>
              <label
                htmlFor="arch-provider"
                className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
              >
                Cloud Target
              </label>
              <select
                id="arch-provider"
                value={cloudProvider}
                onChange={(e) => setCloudProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="GCP / GKE">GCP / GKE</option>
                <option value="AWS / EKS">AWS / EKS</option>
                <option value="Multi-Cloud Hybrid">Multi-Cloud Hybrid</option>
                <option value="On-Premises K8s">On-Premises K8s</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="arch-scale"
                className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
              >
                Skala &amp; SLA
              </label>
              <select
                id="arch-scale"
                value={scaleTier}
                onChange={(e) => setScaleTier(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Startup">Startup</option>
                <option value="Enterprise HA">Enterprise HA</option>
                <option value="Global Multi-Region">Global Multi-Region</option>
              </select>
            </div>
          </div>

          <div className="flex items-end shrink-0">
            <button
              type="submit"
              disabled={isGenerating || !prompt.trim()}
              className="w-full lg:w-auto px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyusun Topologi...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Topologi AI
                </>
              )}
            </button>
          </div>
        </div>

        {/* Prompt Quick Examples */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-medium">Contoh cepat:</span>
          {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPrompt(suggestion)}
              className="text-left underline decoration-slate-300 dark:decoration-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer truncate max-w-xs"
              title={suggestion}
            >
              {idx === 0
                ? 'Fintech Syariah & Kafka'
                : idx === 1
                  ? 'Streaming & Read-Replica'
                  : 'Logistik UMKM & Audit Vault'}
            </button>
          ))}
        </div>

        {apiError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiError(null)}
              className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              aria-label="Tutup pesan error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </form>

      {/* Active Topology Summary Strip (Zero-pill clean typography) */}
      <div className="px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
            {topology.title}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            <span>{topology.cloudProvider}</span>
            <span aria-hidden="true">·</span>
            <span>{topology.scaleTier}</span>
            <span aria-hidden="true">·</span>
            <span>SLA {topology.slaTarget}</span>
            <span aria-hidden="true">·</span>
            <span>Est. ${topology.estimatedMonthlyCostUsd.toLocaleString()}/bln</span>
            <span aria-hidden="true">·</span>
            <span>
              {topology.nodes.length} Node / {topology.edges.length} Koneksi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddNode(true)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-500/50 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-500" />
            Tambah Node
          </button>

          <button
            type="button"
            onClick={() => {
              setConnectMode((v) => !v);
              setConnectSourceId(null);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              connectMode
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500/50'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            {connectMode
              ? connectSourceId
                ? 'Pilih Node Tujuan...'
                : 'Pilih Node Sumber...'
              : 'Hubungkan Node'}
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-500/50 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor JSON
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Interactive Canvas (Left 2/3) + Inspector (Right 1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        {/* Interactive Canvas Panel */}
        <div className="xl:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden flex flex-col">
          {/* Canvas Toolbar */}
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Seret node untuk atur posisi</span>
              <span aria-hidden="true">·</span>
              <span>Seret latar belakang untuk geser kanvas</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAutoLayout}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                title="Rapikan tata letak node berdasarkan layer arsitektur"
              >
                <LayoutGrid className="h-3 w-3" />
                Rapikan
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Perkecil kanvas"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-12 text-center font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Perbesar kanvas"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(0.92);
                  setPan({ x: 18, y: 18 });
                }}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Reset posisi kanvas"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Viewport */}
          <div
            ref={viewportRef}
            onPointerDown={handleCanvasPointerDown}
            data-canvas-bg="true"
            className="relative h-[560px] w-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
              backgroundSize: '22px 22px'
            }}
          >
            {/* Loading Overlay */}
            {isGenerating && (
              <div className="absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                <div className="text-sm font-semibold">Merancang Topologi Microservices &amp; Database...</div>
                <div className="text-xs text-slate-300">
                  Menyusun layer ingress, gateway, layanan inti, antrean event, dan klaster penyimpanan.
                </div>
              </div>
            )}

            {/* Transformed World Layer */}
            <div
              data-canvas-bg="true"
              className="absolute top-0 left-0 origin-top-left"
              style={{
                width: '1260px',
                height: '660px',
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
              }}
            >
              {/* Layer Column Guides */}
              {[
                { x: 45, label: '01. Edge & Ingress' },
                { x: 270, label: '02. Gateway & Vault' },
                { x: 505, label: '03. Microservices' },
                { x: 745, label: '04. Queue & Cache' },
                { x: 975, label: '05. Database & Vault' }
              ].map((col) => (
                <div
                  key={col.label}
                  data-canvas-bg="true"
                  className="absolute top-2 text-[10px] font-mono uppercase tracking-wider text-slate-400/80 pointer-events-none"
                  style={{ left: `${col.x}px` }}
                >
                  {col.label}
                </div>
              ))}

              {/* SVG Edges Layer */}
              <svg
                width={1260}
                height={660}
                className="absolute inset-0 pointer-events-none"
                overflow="visible"
              >
                <defs>
                  <marker
                    id="arch-arrow-default"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                  <marker
                    id="arch-arrow-active"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                  </marker>
                </defs>

                {topology.edges.map((edge) => {
                  const src = nodeMap.get(edge.source);
                  const tgt = nodeMap.get(edge.target);
                  if (!src || !tgt) return null;

                  const sx = src.x + NODE_WIDTH;
                  const sy = src.y + NODE_HEIGHT / 2;
                  const tx = tgt.x;
                  const ty = tgt.y + NODE_HEIGHT / 2;

                  // Adjust connection side if target is left of source
                  const reverse = tx < sx - 40;
                  const startX = reverse ? src.x : sx;
                  const endX = reverse ? tgt.x + NODE_WIDTH : tx;
                  const dx = Math.max(60, Math.abs(endX - startX) * 0.48);
                  const cx1 = reverse ? startX - dx : startX + dx;
                  const cx2 = reverse ? endX + dx : endX - dx;

                  const pathD = `M ${startX} ${sy} C ${cx1} ${sy}, ${cx2} ${ty}, ${endX} ${ty}`;

                  const isRelatedToSelectedNode =
                    selectedNodeId !== null &&
                    (edge.source === selectedNodeId || edge.target === selectedNodeId);
                  const isEdgeSelected = selectedEdgeId === edge.id;
                  const dimmed = selectedNodeId !== null && !isRelatedToSelectedNode;

                  const strokeColor =
                    isEdgeSelected || isRelatedToSelectedNode
                      ? '#10b981'
                      : edge.trafficType === 'async'
                        ? '#8b5cf6'
                        : edge.trafficType === 'security'
                          ? '#f59e0b'
                          : edge.trafficType === 'data'
                            ? '#06b6d4'
                            : '#64748b';

                  const midX = (startX + endX) / 2;
                  const midY = (sy + ty) / 2;

                  return (
                    <g
                      key={edge.id}
                      style={{ opacity: dimmed ? 0.22 : 1, transition: 'opacity 150ms ease' }}
                    >
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isEdgeSelected || isRelatedToSelectedNode ? 2.5 : 1.75}
                        strokeDasharray={edge.trafficType === 'async' ? '6 4' : undefined}
                        markerEnd={
                          isEdgeSelected || isRelatedToSelectedNode
                            ? 'url(#arch-arrow-active)'
                            : 'url(#arch-arrow-default)'
                        }
                      />
                      <g
                        className="pointer-events-auto cursor-pointer"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                          setInspectorTab('details');
                        }}
                      >
                        <rect
                          x={midX - 48}
                          y={midY - 10}
                          width={96}
                          height={20}
                          rx={5}
                          fill={isEdgeSelected ? '#059669' : '#0f172a'}
                          fillOpacity={0.88}
                          stroke={strokeColor}
                          strokeWidth={1}
                        />
                        <text
                          x={midX}
                          y={midY + 3.5}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="monospace"
                          fill="#f8fafc"
                        >
                          {edge.label.length > 15 ? `${edge.label.slice(0, 14)}…` : edge.label}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Draggable HTML Nodes */}
              {topology.nodes.map((node) => {
                const meta = CATEGORY_META[node.category] ?? CATEGORY_META.service;
                const isSelected = selectedNodeId === node.id;
                const isConnectOrigin = connectSourceId === node.id;

                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => handleNodePointerDown(e, node)}
                    style={{
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      width: `${NODE_WIDTH}px`,
                      height: `${NODE_HEIGHT}px`
                    }}
                    className={`absolute rounded-xl border bg-white dark:bg-slate-900 p-3 flex flex-col justify-between transition-shadow cursor-grab active:cursor-grabbing ${
                      isSelected || isConnectOrigin
                        ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg z-20'
                        : 'border-slate-200 dark:border-slate-700/90 hover:border-slate-400 dark:hover:border-slate-500 shadow-xs z-10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`p-1 rounded-md shrink-0 ${meta.accentBg} ${meta.accentText}`}>
                          {meta.icon}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
                          {meta.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                        {node.port}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {node.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {node.tech}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="truncate">{node.replicas}</span>
                      <span className="shrink-0 text-emerald-600 dark:text-emerald-400">
                        {node.cpuMem}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Canvas Traffic Legend */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-0.5 bg-slate-500 inline-block" />
              Synchronous RPC / HTTPS
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-0.5 border-t-2 border-dashed border-violet-500 inline-block" />
              Asynchronous Event / Queue
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-0.5 bg-cyan-500 inline-block" />
              Database / Cache I/O
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-0.5 bg-amber-500 inline-block" />
              Security / Policy Path
            </span>
          </div>
        </div>

        {/* Right Side Inspector & Mermaid Export Panel */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 flex flex-col overflow-hidden">
          {/* Inspector Tabs */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setInspectorTab('details')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  inspectorTab === 'details'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Inspektor Komponen
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('mermaid')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                  inspectorTab === 'mermaid'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Mermaid IaC
              </button>
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-4">
            {inspectorTab === 'mermaid' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Sintaks Diagram Mermaid.js
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMermaid}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedMermaid ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Salin Kode
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto leading-relaxed border border-slate-800">
                  {mermaidSyntax}
                </pre>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tempelkan langsung ke file <span className="font-mono">ARCHITECTURE.md</span> atau dokumentasi SOP GitLab/GitHub Anda.
                </p>
              </div>
            ) : selectedNode ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      {CATEGORY_META[selectedNode.category]?.label} · Layer {selectedNode.layer + 1}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedNode.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedNode}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Hapus node dari topologi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Nama Layanan / Komponen
                    </label>
                    <input
                      type="text"
                      value={selectedNode.name}
                      onChange={(e) => handleUpdateSelectedNode({ name: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Stack Teknologi
                    </label>
                    <input
                      type="text"
                      value={selectedNode.tech}
                      onChange={(e) => handleUpdateSelectedNode({ tech: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Replika / Node
                      </label>
                      <input
                        type="text"
                        value={selectedNode.replicas}
                        onChange={(e) => handleUpdateSelectedNode({ replicas: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Port / Protokol
                      </label>
                      <input
                        type="text"
                        value={selectedNode.port}
                        onChange={(e) => handleUpdateSelectedNode({ port: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Kapasitas Compute
                      </label>
                      <input
                        type="text"
                        value={selectedNode.cpuMem}
                        onChange={(e) => handleUpdateSelectedNode({ cpuMem: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Mode High-Availability
                      </label>
                      <input
                        type="text"
                        value={selectedNode.haMode}
                        onChange={(e) => handleUpdateSelectedNode({ haMode: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Deskripsi Peran Komponen
                    </label>
                    <textarea
                      rows={2}
                      value={selectedNode.description}
                      onChange={(e) => handleUpdateSelectedNode({ description: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                    />
                  </div>
                </div>

                {/* Dependencies */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Koneksi Aktif ({connectedEdges.incoming.length} masuk · {connectedEdges.outgoing.length} keluar)
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {connectedEdges.incoming.map((ed) => (
                      <div
                        key={ed.id}
                        className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300"
                      >
                        <span className="truncate flex items-center gap-1">
                          <ArrowRight className="h-3 w-3 text-cyan-500 shrink-0" />
                          Dari {nodeMap.get(ed.source)?.name ?? ed.source}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          {ed.protocol}
                        </span>
                      </div>
                    ))}
                    {connectedEdges.outgoing.map((ed) => (
                      <div
                        key={ed.id}
                        className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300"
                      >
                        <span className="truncate flex items-center gap-1">
                          <ArrowRight className="h-3 w-3 text-emerald-500 shrink-0" />
                          Ke {nodeMap.get(ed.target)?.name ?? ed.target}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                          {ed.protocol}
                        </span>
                      </div>
                    ))}
                    {connectedEdges.incoming.length === 0 && connectedEdges.outgoing.length === 0 && (
                      <div className="text-slate-400 italic">
                        Belum ada koneksi. Klik tombol &ldquo;Hubungkan Node&rdquo; untuk menyambungkan jalur data.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : selectedEdge ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Jalur Koneksi Topologi
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {nodeMap.get(selectedEdge.source)?.name} → {nodeMap.get(selectedEdge.target)?.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedEdge}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Hapus koneksi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Label Jalur
                  </label>
                  <input
                    type="text"
                    value={selectedEdge.label}
                    onChange={(e) =>
                      setTopology((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) =>
                          ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed
                        )
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Protokol Transport
                  </label>
                  <input
                    type="text"
                    value={selectedEdge.protocol}
                    onChange={(e) =>
                      setTopology((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) =>
                          ed.id === selectedEdge.id ? { ...ed, protocol: e.target.value } : ed
                        )
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Pola Lalu Lintas
                  </label>
                  <select
                    value={selectedEdge.trafficType}
                    onChange={(e) =>
                      setTopology((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) =>
                          ed.id === selectedEdge.id
                            ? {
                                ...ed,
                                trafficType: e.target.value as ArchEdge['trafficType']
                              }
                            : ed
                        )
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="sync">Synchronous (RPC / HTTPS)</option>
                    <option value="async">Asynchronous (Event / Queue)</option>
                    <option value="data">Database / Cache I/O</option>
                    <option value="security">Security / Policy Enforcement</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Ringkasan Arsitektur
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed mt-1.5">
                    {topology.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Kontrol Keamanan &amp; Resiliensi
                  </div>
                  <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                    {topology.securityHighlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  Klik komponen node atau label garis di kanvas sebelah kiri untuk mengedit spesifikasi layanan, port, replika, dan dependensi.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Custom Node Modal */}
      {showAddNode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Tambah Komponen Topologi Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddNode(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomNode} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kategori Komponen
                </label>
                <select
                  value={newNodeCategory}
                  onChange={(e) => setNewNodeCategory(e.target.value as ArchNodeCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="ingress">Edge / Ingress / CDN</option>
                  <option value="gateway">API Gateway / Mesh</option>
                  <option value="security">IAM &amp; Secret Vault</option>
                  <option value="service">Microservice</option>
                  <option value="queue">Event Bus / Message Queue</option>
                  <option value="cache">Distributed Cache</option>
                  <option value="database">Database Cluster</option>
                  <option value="storage">Object Storage</option>
                  <option value="observability">Observability / Telemetry</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Komponen
                </label>
                <input
                  type="text"
                  required
                  value={newNodeName}
                  onChange={(e) => setNewNodeName(e.target.value)}
                  placeholder="Contoh: Zakat Settlement Worker"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Teknologi / Engine
                </label>
                <input
                  type="text"
                  value={newNodeTech}
                  onChange={(e) => setNewNodeTech(e.target.value)}
                  placeholder="Contoh: Go 1.24 / PostgreSQL 16"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Replika
                  </label>
                  <input
                    type="text"
                    value={newNodeReplicas}
                    onChange={(e) => setNewNodeReplicas(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Port
                  </label>
                  <input
                    type="text"
                    value={newNodePort}
                    onChange={(e) => setNewNodePort(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddNode(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  Tambahkan ke Kanvas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
