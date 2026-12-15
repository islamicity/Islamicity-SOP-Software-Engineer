import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import {
  Cpu,
  HardDrive,
  Database,
  Server,
  SlidersHorizontal,
  ShieldAlert,
  CheckCircle2,
  X,
  Layers,
  AlertTriangle
} from 'lucide-react';
import { EnvironmentQuota, UserProfile, AuditLog, SystemAlert } from '../types';

interface ResourceQuotaPanelProps {
  currentUser: UserProfile;
  liveProdCpuPct: number;
  liveProdMemPct: number;
  liveProdPods: number;
  onAddAuditLog: (log: AuditLog) => void;
  onAddAlert: (alert: SystemAlert) => void;
}

const INITIAL_QUOTAS: EnvironmentQuota[] = [
  {
    id: 'production',
    name: 'Production',
    region: 'k8s-asia-se1-prod',
    namespace: 'islamicity-prod',
    cpuUsed: 5.4,
    cpuLimit: 16,
    memoryUsedGb: 15.4,
    memoryLimitGb: 32,
    storageUsedGb: 380,
    storageLimitGb: 500,
    podsRunning: 6,
    podsLimit: 24
  },
  {
    id: 'staging',
    name: 'Staging',
    region: 'k8s-asia-se1-stg',
    namespace: 'islamicity-staging',
    cpuUsed: 4.8,
    cpuLimit: 8,
    memoryUsedGb: 10.2,
    memoryLimitGb: 16,
    storageUsedGb: 145,
    storageLimitGb: 250,
    podsRunning: 8,
    podsLimit: 14
  },
  {
    id: 'development',
    name: 'Development',
    region: 'k8s-dev-sandbox',
    namespace: 'islamicity-dev',
    cpuUsed: 2.1,
    cpuLimit: 6,
    memoryUsedGb: 5.4,
    memoryLimitGb: 12,
    storageUsedGb: 62,
    storageLimitGb: 150,
    podsRunning: 5,
    podsLimit: 12
  }
];

type EnvFilter = 'all' | 'production' | 'staging' | 'development';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const QuotaChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="p-3 rounded-xl bg-slate-900/95 border border-slate-700 text-white shadow-xl text-xs space-y-1.5 backdrop-blur-md">
      <div className="font-bold text-slate-200 border-b border-slate-800 pb-1">
        Cluster: {label}
      </div>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
            <span
              className="h-2 w-2 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.name}:</span>
          </span>
          <span className="font-mono font-bold text-slate-100">
            {Number(entry.value ?? 0).toFixed(1)}%
          </span>
        </div>
      ))}
    </div>
  );
};

export const ResourceQuotaPanel: React.FC<ResourceQuotaPanelProps> = ({
  currentUser,
  liveProdCpuPct,
  liveProdMemPct,
  liveProdPods,
  onAddAuditLog,
  onAddAlert
}) => {
  const [quotas, setQuotas] = useState<EnvironmentQuota[]>(INITIAL_QUOTAS);
  const [envFilter, setEnvFilter] = useState<EnvFilter>('all');

  // Edit Quota Modal state
  const [editingEnvId, setEditingEnvId] = useState<EnvironmentQuota['id'] | null>(null);
  const [draftCpuLimit, setDraftCpuLimit] = useState<number>(16);
  const [draftMemLimit, setDraftMemLimit] = useState<number>(32);
  const [draftStorageLimit, setDraftStorageLimit] = useState<number>(500);
  const [draftPodsLimit, setDraftPodsLimit] = useState<number>(24);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const canModifyQuota =
    currentUser.permissions.includes('infra:modify') ||
    currentUser.role === 'Cloud Architect' ||
    currentUser.role === 'DevOps Engineer';

  // Derive live-synchronized quotas where Production reflects MonitoringTab's real-time load
  const liveQuotas = useMemo<EnvironmentQuota[]>(() => {
    return quotas.map((env) => {
      if (env.id !== 'production') return env;
      const liveCpuUsed = Number(((16 * liveProdCpuPct) / 100).toFixed(1));
      const liveMemUsed = Number(((32 * liveProdMemPct) / 100).toFixed(1));
      return {
        ...env,
        cpuUsed: liveCpuUsed,
        memoryUsedGb: liveMemUsed,
        podsRunning: liveProdPods
      };
    });
  }, [quotas, liveProdCpuPct, liveProdMemPct, liveProdPods]);

  const filteredQuotas = useMemo(() => {
    if (envFilter === 'all') return liveQuotas;
    return liveQuotas.filter((q) => q.id === envFilter);
  }, [liveQuotas, envFilter]);

  const totals = useMemo(() => {
    return filteredQuotas.reduce(
      (acc, q) => ({
        cpuUsed: acc.cpuUsed + q.cpuUsed,
        cpuLimit: acc.cpuLimit + q.cpuLimit,
        memUsed: acc.memUsed + q.memoryUsedGb,
        memLimit: acc.memLimit + q.memoryLimitGb,
        storageUsed: acc.storageUsed + q.storageUsedGb,
        storageLimit: acc.storageLimit + q.storageLimitGb,
        podsRunning: acc.podsRunning + q.podsRunning,
        podsLimit: acc.podsLimit + q.podsLimit
      }),
      {
        cpuUsed: 0,
        cpuLimit: 0,
        memUsed: 0,
        memLimit: 0,
        storageUsed: 0,
        storageLimit: 0,
        podsRunning: 0,
        podsLimit: 0
      }
    );
  }, [filteredQuotas]);

  const chartData = useMemo(() => {
    return liveQuotas.map((q) => ({
      environment: q.name,
      cpuPct: Number(Math.min(100, (q.cpuUsed / q.cpuLimit) * 100).toFixed(1)),
      memoryPct: Number(Math.min(100, (q.memoryUsedGb / q.memoryLimitGb) * 100).toFixed(1)),
      storagePct: Number(Math.min(100, (q.storageUsedGb / q.storageLimitGb) * 100).toFixed(1))
    }));
  }, [liveQuotas]);

  const getPct = (used: number, limit: number) => {
    if (limit <= 0) return 0;
    return Math.min(100, (used / limit) * 100);
  };

  const getHealthBadge = (maxPct: number) => {
    if (maxPct >= 85) {
      return {
        label: 'Critical',
        classes: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
      };
    }
    if (maxPct >= 70) {
      return {
        label: 'Warning',
        classes: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
      };
    }
    return {
      label: 'Normal',
      classes: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
    };
  };

  const getBarColor = (pct: number, defaultColor: string) => {
    if (pct >= 85) return 'bg-rose-500';
    if (pct >= 70) return 'bg-amber-500';
    return defaultColor;
  };

  const openEditModal = (env: EnvironmentQuota) => {
    setFormError(null);
    setFeedbackBanner(null);
    setEditingEnvId(env.id);
    setDraftCpuLimit(env.cpuLimit);
    setDraftMemLimit(env.memoryLimitGb);
    setDraftStorageLimit(env.storageLimitGb);
    setDraftPodsLimit(env.podsLimit);
  };

  const editingEnv = useMemo(
    () => liveQuotas.find((q) => q.id === editingEnvId) ?? null,
    [liveQuotas, editingEnvId]
  );

  const handleSaveQuota = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnv) return;

    if (!canModifyQuota) {
      setFormError(
        `Akses Ditolak: Peran "${currentUser.role}" tidak memiliki izin "infra:modify" untuk mengubah ResourceQuota cluster.`
      );
      onAddAuditLog({
        id: `AUD-${Date.now().toString().slice(-4)}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        userId: currentUser.id,
        userName: currentUser.name,
        action: 'RESOURCE_QUOTA_DENIED',
        module: 'Resource Quota Manager',
        ipAddress: '103.144.12.89',
        status: 'Denied',
        details: `Percobaan modifikasi kuota ${editingEnv.namespace} ditolak oleh RBAC (${currentUser.role})`
      });
      return;
    }

    if (
      !Number.isFinite(draftCpuLimit) ||
      !Number.isFinite(draftMemLimit) ||
      !Number.isFinite(draftStorageLimit) ||
      !Number.isFinite(draftPodsLimit) ||
      draftCpuLimit <= 0 ||
      draftMemLimit <= 0 ||
      draftStorageLimit <= 0 ||
      draftPodsLimit <= 0
    ) {
      setFormError('Semua nilai batas kuota harus berupa angka positif lebih dari 0.');
      return;
    }

    if (draftCpuLimit < editingEnv.cpuUsed) {
      setFormError(
        `Batas CPU (${draftCpuLimit} vCPU) tidak boleh lebih kecil dari penggunaan aktif saat ini (${editingEnv.cpuUsed} vCPU).`
      );
      return;
    }
    if (draftMemLimit < editingEnv.memoryUsedGb) {
      setFormError(
        `Batas Memory (${draftMemLimit} GB) tidak boleh lebih kecil dari penggunaan aktif (${editingEnv.memoryUsedGb} GB).`
      );
      return;
    }
    if (draftStorageLimit < editingEnv.storageUsedGb) {
      setFormError(
        `Batas Storage (${draftStorageLimit} GB) tidak boleh lebih kecil dari volume terpakai (${editingEnv.storageUsedGb} GB).`
      );
      return;
    }
    if (draftPodsLimit < editingEnv.podsRunning) {
      setFormError(
        `Batas Pods (${draftPodsLimit}) tidak boleh lebih kecil dari jumlah pod berjalan (${editingEnv.podsRunning} pods).`
      );
      return;
    }

    setQuotas((prev) =>
      prev.map((q) =>
        q.id === editingEnv.id
          ? {
              ...q,
              cpuLimit: Math.round(draftCpuLimit),
              memoryLimitGb: Math.round(draftMemLimit),
              storageLimitGb: Math.round(draftStorageLimit),
              podsLimit: Math.round(draftPodsLimit)
            }
          : q
      )
    );

    const newCpuPct = (editingEnv.cpuUsed / draftCpuLimit) * 100;
    const newMemPct = (editingEnv.memoryUsedGb / draftMemLimit) * 100;
    const newStoragePct = (editingEnv.storageUsedGb / draftStorageLimit) * 100;

    if (newCpuPct >= 85 || newMemPct >= 85 || newStoragePct >= 85) {
      onAddAlert({
        id: `ALT-${Date.now().toString().slice(-3)}`,
        severity: 'warning',
        service: `QuotaGuard-${editingEnv.name}`,
        message: `Utilisasi sumber daya ${editingEnv.namespace} melampaui ambang batas 85% pasca penyesuaian kuota (CPU ${newCpuPct.toFixed(0)}%, RAM ${newMemPct.toFixed(0)}%, Disk ${newStoragePct.toFixed(0)}%).`,
        timestamp: 'Baru saja',
        acknowledged: false,
        autoRemediated: false
      });
    }

    onAddAuditLog({
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'RESOURCE_QUOTA_UPDATED',
      module: 'Resource Quota Manager',
      ipAddress: '103.144.12.89',
      status: 'Success',
      details: `Kuota ${editingEnv.namespace} diperbarui: ${Math.round(draftCpuLimit)} vCPU, ${Math.round(draftMemLimit)} GB RAM, ${Math.round(draftStorageLimit)} GB Storage, ${Math.round(draftPodsLimit)} Pods`
    });

    setFeedbackBanner({
      type: 'success',
      message: `ResourceQuota namespace ${editingEnv.namespace} berhasil diperbarui (${Math.round(draftCpuLimit)} vCPU · ${Math.round(draftMemLimit)} GB RAM · ${Math.round(draftStorageLimit)} GB Disk).`
    });
    setEditingEnvId(null);
  };

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs space-y-5">
      {/* Section Header & Environment Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <Layers className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Alokasi Sumber Daya &amp; Manajemen Kuota Multi-Lingkungan
            </h2>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              K8s ResourceQuota
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Pelacakan kapasitas vCPU, Memory RAM, Storage NVMe, dan batas pod pada cluster Production, Staging, dan Development.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs self-start lg:self-auto">
          {(
            [
              { id: 'all', label: 'Semua Lingkungan' },
              { id: 'production', label: 'Production' },
              { id: 'staging', label: 'Staging' },
              { id: 'development', label: 'Development' }
            ] as { id: EnvFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setEnvFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                envFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span>{feedbackBanner.message}</span>
          </div>
          <button
            onClick={() => setFeedbackBanner(null)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Aggregate Capacity Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">
              Total Alokasi CPU
            </span>
            <Cpu className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <div className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono">
              {totals.cpuUsed.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-400">/ {totals.cpuLimit} vCPU</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {getPct(totals.cpuUsed, totals.cpuLimit).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                getPct(totals.cpuUsed, totals.cpuLimit),
                'bg-emerald-500'
              )}`}
              style={{ width: `${getPct(totals.cpuUsed, totals.cpuLimit)}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">
              Total Alokasi Memory
            </span>
            <HardDrive className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <div className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono">
              {totals.memUsed.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-400">/ {totals.memLimit} GB</span>
            </div>
            <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 font-mono">
              {getPct(totals.memUsed, totals.memLimit).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                getPct(totals.memUsed, totals.memLimit),
                'bg-cyan-500'
              )}`}
              style={{ width: `${getPct(totals.memUsed, totals.memLimit)}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[10px]">
              Total Storage NVMe (PVC)
            </span>
            <Database className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <div className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono">
              {totals.storageUsed}{' '}
              <span className="text-xs font-medium text-slate-400">/ {totals.storageLimit} GB</span>
            </div>
            <span className="text-xs font-bold text-purple-600 dark:text-purple-400 font-mono">
              {getPct(totals.storageUsed, totals.storageLimit).toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                getPct(totals.storageUsed, totals.storageLimit),
                'bg-purple-500'
              )}`}
              style={{ width: `${getPct(totals.storageUsed, totals.storageLimit)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Per-Environment Quota Cards + Cross-Environment Comparison Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Environment Quota Cards */}
        <div
          className={`xl:col-span-2 grid grid-cols-1 ${
            filteredQuotas.length === 1 ? 'md:grid-cols-1' : 'md:grid-cols-3'
          } gap-4`}
        >
          {filteredQuotas.map((env) => {
            const cpuPct = getPct(env.cpuUsed, env.cpuLimit);
            const memPct = getPct(env.memoryUsedGb, env.memoryLimitGb);
            const storagePct = getPct(env.storageUsedGb, env.storageLimitGb);
            const podPct = getPct(env.podsRunning, env.podsLimit);
            const peakPct = Math.max(cpuPct, memPct, storagePct, podPct);
            const badge = getHealthBadge(peakPct);

            return (
              <div
                key={env.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Card Top Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {env.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {env.region} &bull; {env.namespace}
                      </div>
                    </div>
                  </div>

                  {/* CPU */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                        <Cpu className="h-3 w-3 text-emerald-500" />
                        CPU
                      </span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {env.cpuUsed}/{env.cpuLimit} vCPU ({cpuPct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                          cpuPct,
                          'bg-emerald-500'
                        )}`}
                        style={{ width: `${cpuPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Memory */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                        <HardDrive className="h-3 w-3 text-cyan-500" />
                        Memory
                      </span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {env.memoryUsedGb}/{env.memoryLimitGb} GB ({memPct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                          memPct,
                          'bg-cyan-500'
                        )}`}
                        style={{ width: `${memPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Storage */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                        <Database className="h-3 w-3 text-purple-500" />
                        Storage
                      </span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {env.storageUsedGb}/{env.storageLimitGb} GB ({storagePct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getBarColor(
                          storagePct,
                          'bg-purple-500'
                        )}`}
                        style={{ width: `${storagePct}%` }}
                      />
                    </div>
                  </div>

                  {/* Pods */}
                  <div className="pt-1 flex items-center justify-between text-[11px] border-t border-slate-200/70 dark:border-slate-700/60">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Server className="h-3 w-3 text-slate-400" />
                      Pod Quota
                    </span>
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                      {env.podsRunning} / {env.podsLimit} Pods
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                <button
                  onClick={() => openEditModal(env)}
                  className="w-full py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Atur Kuota
                </button>
              </div>
            );
          })}
        </div>

        {/* Cross-Environment Utilization BarChart */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Perbandingan Utilisasi Lingkungan (%)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Ambang batas peringatan otomatis berada pada 85% kapasitas kuota.
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="environment" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  stroke="#94a3b8"
                  fontSize={10}
                  tickFormatter={(val) => `${val}%`}
                  tickLine={false}
                />
                <Tooltip content={<QuotaChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="circle" />
                <ReferenceLine
                  y={85}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: '85%', position: 'right', fill: '#ef4444', fontSize: 10 }}
                />
                <Bar dataKey="cpuPct" name="CPU %" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="memoryPct" name="Memory %" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="storagePct" name="Storage %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Adjust Quota Modal */}
      {editingEnv && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quota-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3
                  id="quota-modal-title"
                  className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
                >
                  <SlidersHorizontal className="h-4 w-4 text-emerald-500" />
                  Atur ResourceQuota: {editingEnv.name}
                </h3>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                  Namespace: {editingEnv.namespace} ({editingEnv.region})
                </p>
              </div>
              <button
                onClick={() => setEditingEnvId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuota} className="p-5 space-y-4">
              {!canModifyQuota && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    Peran aktif Anda (<strong>{currentUser.role}</strong>) hanya memiliki akses baca. Modifikasi kuota memerlukan peran{' '}
                    <strong>Cloud Architect</strong> atau <strong>DevOps Engineer</strong>.
                  </span>
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Batas CPU (vCPU)
                  </label>
                  <input
                    type="number"
                    min={Math.ceil(editingEnv.cpuUsed)}
                    max={256}
                    value={draftCpuLimit}
                    onChange={(e) => setDraftCpuLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 font-mono">
                    Aktif: {editingEnv.cpuUsed} vCPU
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Batas Memory (GB)
                  </label>
                  <input
                    type="number"
                    min={Math.ceil(editingEnv.memoryUsedGb)}
                    max={1024}
                    value={draftMemLimit}
                    onChange={(e) => setDraftMemLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 font-mono">
                    Aktif: {editingEnv.memoryUsedGb} GB
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Batas Storage (GB)
                  </label>
                  <input
                    type="number"
                    min={Math.ceil(editingEnv.storageUsedGb)}
                    max={10000}
                    value={draftStorageLimit}
                    onChange={(e) => setDraftStorageLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 font-mono">
                    Terpakai: {editingEnv.storageUsedGb} GB
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Batas Maksimal Pods
                  </label>
                  <input
                    type="number"
                    min={editingEnv.podsRunning}
                    max={500}
                    value={draftPodsLimit}
                    onChange={(e) => setDraftPodsLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400 font-mono">
                    Berjalan: {editingEnv.podsRunning} Pods
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingEnvId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Terapkan Kuota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
