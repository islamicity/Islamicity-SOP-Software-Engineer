import React, { useState } from 'react';
import {
  GitBranch,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Terminal,
  Layers,
  ShieldCheck,
  Box,
  Check,
  RefreshCw,
  Webhook,
  XCircle
} from 'lucide-react';
import {
  PipelineRun,
  UserProfile,
  AuditLog,
  CicdWebhookConfig,
  WebhookDeliveryLog,
  WebhookTriggerEvent,
  SystemAlert
} from '../types';
import { CicdWebhookModal } from './CicdWebhookModal';
import { generateSimpleHash } from '../utils/exportUtils';

interface CicdTabProps {
  pipelines: PipelineRun[];
  onAddPipeline: (newRun: PipelineRun) => void;
  onAddAuditLog: (log: AuditLog) => void;
  onAddAlert?: (alert: SystemAlert) => void;
  currentUser: UserProfile;
  webhooks: CicdWebhookConfig[];
  webhookLogs: WebhookDeliveryLog[];
  onAddWebhook: (webhook: CicdWebhookConfig) => void;
  onToggleWebhook: (id: string) => void;
  onDeleteWebhook: (id: string) => void;
  onRecordWebhookDeliveries: (logs: WebhookDeliveryLog[]) => void;
}

export const CicdTab: React.FC<CicdTabProps> = ({
  pipelines,
  onAddPipeline,
  onAddAuditLog,
  onAddAlert,
  currentUser,
  webhooks,
  webhookLogs,
  onAddWebhook,
  onToggleWebhook,
  onDeleteWebhook,
  onRecordWebhookDeliveries
}) => {
  const [selectedBranch, setSelectedBranch] = useState<
    'main' | 'develop' | 'feat/wa-gateway' | 'hotfix/p0-patch'
  >('main');
  const [selectedEnv, setSelectedEnv] = useState<'development' | 'staging' | 'production'>('production');
  const [simulateFailure, setSimulateFailure] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(-1);
  const [failedStageIdx, setFailedStageIdx] = useState<number>(-1);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [confirmRollbackOpen, setConfirmRollbackOpen] = useState(false);

  const canDeployProd =
    currentUser.permissions.includes('prod:deploy') ||
    currentUser.role === 'Cloud Architect' ||
    currentUser.role === 'DevOps Engineer';

  const dispatchWebhooks = (
    event: WebhookTriggerEvent,
    runId: string,
    branch: string,
    environment: string,
    commitHash: string,
    statusLabel: 'success' | 'failed' | 'rollback'
  ) => {
    const activeTargets = webhooks.filter((w) => w.enabled && w.events.includes(event));
    if (activeTargets.length === 0) return;

    const nowTime = new Date().toLocaleTimeString('id-ID');
    const newLogs: WebhookDeliveryLog[] = activeTargets.map((wh) => {
      const latencyMs = Math.floor(28 + Math.random() * 65);
      const payloadObj = {
        event,
        runId,
        branch,
        environment,
        status: statusLabel,
        commit: commitHash,
        triggeredBy: currentUser.name,
        timestamp: new Date().toISOString()
      };
      const payloadPreview = JSON.stringify(payloadObj);
      const sigHash = generateSimpleHash(`${wh.secret}:${payloadPreview}`).slice(0, 32);

      return {
        id: `DLV-${Date.now().toString().slice(-4)}-${Math.floor(10 + Math.random() * 89)}`,
        webhookId: wh.id,
        webhookName: wh.name,
        url: wh.url,
        event,
        runId,
        timestamp: nowTime,
        responseCode: 200,
        latencyMs,
        signatureHeader: `sha256=${sigHash}`,
        payloadPreview,
        status: 'delivered'
      };
    });

    onRecordWebhookDeliveries(newLogs);

    setLiveLogs((prev) => [
      ...prev,
      `\n>>> [WEBHOOK DISPATCH: ${event.toUpperCase()}] Mengirim notifikasi ke ${newLogs.length} endpoint terdaftar:`,
      ...newLogs.map(
        (l) => `  [HTTP ${l.responseCode}] ${l.webhookName} (${l.url}) -> Delivered in ${l.latencyMs}ms`
      )
    ]);

    onAddAuditLog({
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'WEBHOOK_NOTIFICATION_SENT',
      module: 'CI/CD Webhook Dispatcher',
      ipAddress: '103.144.12.89',
      status: statusLabel === 'failed' ? 'Warning' : 'Success',
      details: `${newLogs.length} webhook (${event}) terkirim untuk ${runId} (${branch})`
    });
  };

  const handleTestWebhook = (wh: CicdWebhookConfig) => {
    const event = wh.events[0] || 'pipeline.success';
    const payloadObj = {
      event,
      testPing: true,
      runId: 'RUN-TEST-PING',
      branch: selectedBranch,
      environment: selectedEnv,
      triggeredBy: currentUser.name,
      timestamp: new Date().toISOString()
    };
    const payloadPreview = JSON.stringify(payloadObj);
    const sigHash = generateSimpleHash(`${wh.secret}:${payloadPreview}`).slice(0, 32);
    const latencyMs = Math.floor(25 + Math.random() * 45);

    const log: WebhookDeliveryLog = {
      id: `DLV-TEST-${Date.now().toString().slice(-4)}`,
      webhookId: wh.id,
      webhookName: wh.name,
      url: wh.url,
      event,
      runId: 'TEST-PING',
      timestamp: new Date().toLocaleTimeString('id-ID'),
      responseCode: 200,
      latencyMs,
      signatureHeader: `sha256=${sigHash}`,
      payloadPreview,
      status: 'delivered'
    };

    onRecordWebhookDeliveries([log]);
    onAddAuditLog({
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'WEBHOOK_TEST_PING',
      module: 'CI/CD Webhook Dispatcher',
      ipAddress: '103.144.12.89',
      status: 'Success',
      details: `Uji ping webhook ke ${wh.name} (${wh.url}) sukses HTTP 200 (${latencyMs}ms)`
    });
  };

  // Interactive CI/CD runner simulation
  const handleTriggerPipeline = () => {
    if (selectedEnv === 'production' && !canDeployProd) {
      setStatusBanner({
        type: 'error',
        message: `Izin Ditolak: Peran '${currentUser.role}' tidak memiliki kewenangan 'prod:deploy'. Beralihlah ke peran 'Cloud Architect' atau 'DevOps Engineer' di pojok kanan atas.`
      });
      setTimeout(() => setStatusBanner(null), 7000);
      return;
    }

    setStatusBanner(null);
    setIsRunning(true);
    setActiveStageIdx(0);
    setFailedStageIdx(-1);

    const shouldFail = simulateFailure;
    const failAtStage = 2; // SAST & Trivy Security Scan stage

    setLiveLogs([
      `[${new Date().toLocaleTimeString()}] Pipeline dipicu oleh ${currentUser.name} (${currentUser.role})`,
      `[${new Date().toLocaleTimeString()}] Target Environment: ${selectedEnv.toUpperCase()} | Branch: ${selectedBranch}`,
      `[${new Date().toLocaleTimeString()}] Memeriksa signature commit GPG & Branch Protection rules... Validated.`
    ]);

    const stages = [
      {
        name: 'Lint & SonarQube Quality Gate',
        logs: [
          'Menjalankan ESLint flat config...',
          'SonarQube static analysis: 0 Security Hotspots, 0 Blocker Bugs',
          'Kompleksitas siklomatis aman (<12)'
        ]
      },
      {
        name: 'Unit & Contract Test Execution',
        logs: [
          'Menjalankan 412 unit tests dengan Vitest...',
          'Semua test pass! Code coverage 88.6% (Target minimum 80% terpenuhi)',
          'Kontrak API OpenAPI 3.0 terverifikasi'
        ]
      },
      {
        name: 'SAST & Trivy Container Scan',
        logs: shouldFail
          ? [
              'Trivy scanner memindai base image Alpine 3.20...',
              'ERROR: Ditemukan kerentanan CVE-2026-4410 (Severity: CRITICAL) pada dependensi openssl!',
              'Pipeline dihentikan otomatis oleh Security Gate Policy.'
            ]
          : [
              'Trivy scanner memindai base image Alpine 3.20...',
              '0 Critical, 0 High vulnerabilities ditemukan',
              'Secret scanner: Tidak ada API keys atau password yang bocor'
            ]
      },
      {
        name: 'Docker Image Build & Push to Registry',
        logs: [
          'Multi-stage Dockerfile build selesai (ukuran 84 MB)',
          'Image di-tag: registry.islamicity.cloud/core-engine:v3.2.1',
          'Image digest ditandatangani Cosign/Sigstore'
        ]
      },
      {
        name: 'Kubernetes Canary Deployment & Health Gate',
        logs: [
          'ArgoCD sync dimulai pada cluster k8s-asia-se1-prod',
          'Traffic routing: 10% canary pods aktif',
          'Synthetics health check /api/healthz mengembalikan HTTP 200 OK',
          'Promoted ke 100% produksi. Uptime stabil.'
        ]
      }
    ];

    let current = 0;
    const interval = setInterval(() => {
      if (current < stages.length) {
        setActiveStageIdx(current);
        const stage = stages[current];
        setLiveLogs((prev) => [
          ...prev,
          `\n>>> [STAGE: ${stage.name}]`,
          ...stage.logs.map((l) => (l.startsWith('ERROR:') ? `  [x] ${l}` : `  [+] ${l}`))
        ]);

        if (shouldFail && current === failAtStage) {
          clearInterval(interval);
          setIsRunning(false);
          setFailedStageIdx(failAtStage);

          const newRunId = `RUN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
          const commitHash = Math.random().toString(16).substring(2, 9);

          const failedRun: PipelineRun = {
            id: newRunId,
            branch: selectedBranch,
            commitHash,
            commitMessage: `build(${selectedBranch}): gagal pada SAST Security Gate (${selectedEnv})`,
            author: currentUser.name,
            status: 'failed',
            startedAt: 'Baru saja',
            environment: selectedEnv,
            stages: stages.map((s, idx) => ({
              id: String(idx + 1),
              name: s.name,
              status: idx < failAtStage ? 'success' : idx === failAtStage ? 'failed' : 'skipped',
              duration: idx <= failAtStage ? `${Math.floor(18 + Math.random() * 20)}s` : '0s',
              logs: s.logs
            }))
          };

          onAddPipeline(failedRun);
          dispatchWebhooks('pipeline.failed', newRunId, selectedBranch, selectedEnv, commitHash, 'failed');

          onAddAuditLog({
            id: `AUD-${Date.now().toString().slice(-4)}`,
            timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
            userId: currentUser.id,
            userName: currentUser.name,
            action: 'CI_PIPELINE_FAILED',
            module: 'CI/CD Engine',
            ipAddress: '103.144.12.89',
            status: 'Warning',
            details: `Pipeline ${newRunId} gagal pada SAST Security Gate (${selectedBranch} -> ${selectedEnv})`
          });

          if (onAddAlert) {
            onAddAlert({
              id: `ALT-${Date.now().toString().slice(-3)}`,
              severity: 'critical',
              service: 'CI/CD-Security-Gate',
              message: `Pipeline ${newRunId} (${selectedBranch}) gagal pada SAST Scan. Notifikasi webhook telah dikirim.`,
              timestamp: 'Baru saja',
              acknowledged: false,
              autoRemediated: false
            });
          }

          const matchedCount = webhooks.filter(
            (w) => w.enabled && w.events.includes('pipeline.failed')
          ).length;

          setStatusBanner({
            type: 'error',
            message: `Pipeline ${newRunId} GAGAL pada tahap SAST & Trivy Security Scan. ${
              matchedCount > 0
                ? `${matchedCount} Webhook notifikasi kegagalan telah dikirim secara real-time.`
                : 'Tidak ada webhook aktif yang berlangganan event pipeline.failed.'
            }`
          });
          return;
        }

        current++;
      } else {
        clearInterval(interval);
        setIsRunning(false);
        setActiveStageIdx(stages.length);

        const newRunId = `RUN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const commitHash = Math.random().toString(16).substring(2, 9);

        const newRun: PipelineRun = {
          id: newRunId,
          branch: selectedBranch,
          commitHash,
          commitMessage: `deploy(${selectedBranch}): automated pipeline rilis ${selectedEnv}`,
          author: currentUser.name,
          status: 'success',
          startedAt: 'Baru saja',
          environment: selectedEnv,
          stages: stages.map((s, idx) => ({
            id: String(idx + 1),
            name: s.name,
            status: 'success',
            duration: `${Math.floor(20 + Math.random() * 30)}s`,
            logs: s.logs
          }))
        };

        onAddPipeline(newRun);
        dispatchWebhooks('pipeline.success', newRunId, selectedBranch, selectedEnv, commitHash, 'success');

        onAddAuditLog({
          id: `AUD-${Date.now().toString().slice(-4)}`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
          userId: currentUser.id,
          userName: currentUser.name,
          action: 'CI_PIPELINE_EXECUTION',
          module: 'CI/CD Engine',
          ipAddress: '103.144.12.89',
          status: 'Success',
          details: `Pipeline ${newRunId} sukses dideploy ke ${selectedEnv} oleh ${currentUser.name}`
        });

        const matchedCount = webhooks.filter(
          (w) => w.enabled && w.events.includes('pipeline.success')
        ).length;

        setStatusBanner({
          type: 'success',
          message: `Pipeline ${newRunId} berhasil dirilis ke ${selectedEnv.toUpperCase()}! ${
            matchedCount > 0
              ? `${matchedCount} Webhook notifikasi sukses telah dikirim.`
              : ''
          }`
        });
      }
    }, 1100);
  };

  const handleRequestRollback = () => {
    if (!canDeployProd) {
      setStatusBanner({
        type: 'error',
        message: `Izin Ditolak: Peran '${currentUser.role}' tidak memiliki kewenangan rollback produksi.`
      });
      return;
    }
    setConfirmRollbackOpen(true);
  };

  const handleConfirmRollback = () => {
    setConfirmRollbackOpen(false);
    const rollbackRunId = `RBK-2026-${Math.floor(100 + Math.random() * 899)}`;
    dispatchWebhooks('pipeline.rollback', rollbackRunId, 'main', 'production', 'v3.1.9', 'rollback');

    setStatusBanner({
      type: 'warning',
      message:
        'Rollback Berhasil! Cluster produksi dipulihkan ke versi stabil registry.islamicity.cloud/core-engine:v3.1.9 & notifikasi webhook rollback telah dikirim.'
    });

    onAddAuditLog({
      id: `AUD-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'PRODUCTION_ROLLBACK',
      module: 'CI/CD Engine',
      ipAddress: '103.144.12.89',
      status: 'Success',
      details: `Emergency Rollback dieksekusi oleh ${currentUser.name} (${currentUser.role})`
    });
    setTimeout(() => setStatusBanner(null), 9000);
  };

  const activeWebhookCount = webhooks.filter((w) => w.enabled).length;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GitBranch className="h-6 w-6 text-emerald-500" />
            Otomatisasi CI/CD &amp; Deployment Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pipeline terotomatisasi enterprise: lint, coverage, SAST Trivy, Docker multi-stage, Canary Kubernetes, dan Webhook notifikasi real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowWebhookModal(true)}
            className="px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Webhook className="h-4 w-4 text-cyan-500" />
            <span>Konfigurasi Webhook</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-700 dark:text-cyan-200">
              {activeWebhookCount} Aktif
            </span>
          </button>

          <button
            onClick={handleRequestRollback}
            className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Rollback Produksi
          </button>
        </div>
      </div>

      {/* Inline Rollback Confirmation Banner */}
      {confirmRollbackOpen && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Konfirmasi Emergency Rollback Produksi</div>
              <p className="text-[11px] opacity-90">
                ArgoCD akan mengalihkan 100% traffic produksi kembali ke image stabil sebelumnya (v3.1.9) dan memicu notifikasi webhook rollback.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setConfirmRollbackOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleConfirmRollback}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
            >
              Ya, Eksekusi Rollback
            </button>
          </div>
        </div>
      )}

      {statusBanner && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : statusBanner.type === 'warning'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
            )}
            <span>{statusBanner.message}</span>
          </div>
          <button
            onClick={() => setStatusBanner(null)}
            className="text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Pipeline Trigger & Configuration Bar */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Play className="h-3.5 w-3.5 text-emerald-500" />
            Konfigurasi &amp; Eksekusi Pipeline Otomatis
          </h2>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              disabled={isRunning}
              className="rounded border-slate-300 text-rose-500 focus:ring-rose-500"
            />
            <span className={simulateFailure ? 'text-rose-500 font-semibold' : ''}>
              Simulasikan Kegagalan SAST (Uji Notifikasi Failure)
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Pilih Target Branch
            </label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value as any)}
              disabled={isRunning}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="main">main (Protected - Production Ready)</option>
              <option value="develop">develop (Staging Integration)</option>
              <option value="feat/wa-gateway">feat/wa-gateway (WhatsApp Engine)</option>
              <option value="hotfix/p0-patch">hotfix/p0-patch (Fast-track Urgent)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Lingkungan (Environment)
            </label>
            <select
              value={selectedEnv}
              onChange={(e) => setSelectedEnv(e.target.value as any)}
              disabled={isRunning}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="production">Production Cluster (Multi-Region Canary)</option>
              <option value="staging">Staging QA Cluster</option>
              <option value="development">Dev Sandbox Cluster</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleTriggerPipeline}
              disabled={isRunning}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isRunning
                  ? 'bg-slate-500 cursor-not-allowed opacity-75'
                  : simulateFailure
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/25'
                    : 'bg-emerald-600 hover:bg-emerald-500 active:scale-98 shadow-emerald-600/25'
              }`}
            >
              {isRunning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Sedang Menjalankan Pipeline...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-white" />
                  {simulateFailure ? 'Jalankan Uji Kegagalan Pipeline' : 'Mulai Pipeline Otomatis'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Visual Pipeline Stages Graph */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3 flex items-center justify-between">
            <span>Visualisasi Tahapan Eksekusi CI/CD:</span>
            <span className="text-[11px] font-mono text-emerald-500">
              {isRunning
                ? `Tahap ${activeStageIdx + 1} dari 5 aktif`
                : failedStageIdx >= 0
                  ? `Terhenti di Tahap ${failedStageIdx + 1} (Failed)`
                  : 'Status: Siap / Idling'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {[
              { title: '1. Lint & SonarQube', icon: <Layers className="h-4 w-4" /> },
              { title: '2. Unit & Contract', icon: <CheckCircle2 className="h-4 w-4" /> },
              { title: '3. SAST & Security', icon: <ShieldCheck className="h-4 w-4" /> },
              { title: '4. Docker Build', icon: <Box className="h-4 w-4" /> },
              { title: '5. Canary Deploy', icon: <GitBranch className="h-4 w-4" /> }
            ].map((stg, idx) => {
              const isStageFailed = failedStageIdx === idx;
              const isStageSkipped = failedStageIdx >= 0 && idx > failedStageIdx;
              const isStageActive = isRunning && activeStageIdx === idx;
              const isStageDone =
                !isStageFailed &&
                !isStageSkipped &&
                ((failedStageIdx >= 0 && idx < failedStageIdx) ||
                  (failedStageIdx === -1 && (activeStageIdx > idx || (!isRunning && activeStageIdx === 5))));

              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs transition-all flex flex-col items-center text-center gap-1.5 ${
                    isStageFailed
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20'
                      : isStageActive
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-600 dark:text-amber-400 shadow-md ring-2 ring-amber-500/20'
                        : isStageDone
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-center p-2 rounded-lg bg-white dark:bg-slate-800 shadow-xs">
                    {isStageFailed ? (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    ) : isStageDone ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : isStageActive ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-amber-500" />
                    ) : (
                      stg.icon
                    )}
                  </div>
                  <div className="font-semibold text-[11px] leading-tight">{stg.title}</div>
                  <div className="text-[10px] font-mono">
                    {isStageFailed
                      ? 'Failed'
                      : isStageSkipped
                        ? 'Skipped'
                        : isStageActive
                          ? 'Running...'
                          : isStageDone
                            ? 'Passed'
                            : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Pipeline Terminal Console Logs */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 text-slate-200 p-4 shadow-xl font-mono text-xs overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-emerald-400" />
            <span className="font-bold text-slate-100">Live CI/CD Console Output</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              STREAMING
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70 inline-block" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70 inline-block" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70 inline-block" />
          </div>
        </div>

        <div className="h-48 overflow-y-auto space-y-1 text-slate-300 text-[11px] pr-2 selection:bg-emerald-500 selection:text-black">
          {liveLogs.length === 0 ? (
            <div className="text-slate-600 italic py-4">
              [Menunggu trigger] Tekan tombol &apos;Mulai Pipeline Otomatis&apos; di atas untuk memulai build, verifikasi keamanan SAST, canary deployment ke Kubernetes, serta pengiriman notifikasi Webhook.
            </div>
          ) : (
            liveLogs.map((log, i) => (
              <div
                key={i}
                className={
                  log.includes('[x] ERROR:') || log.includes('FAILED')
                    ? 'text-rose-400 font-semibold'
                    : log.includes('[WEBHOOK DISPATCH')
                      ? 'text-cyan-400 font-bold mt-2'
                      : log.includes('[HTTP 200]')
                        ? 'text-cyan-300'
                        : log.startsWith('>>>') || log.includes('\n>>>')
                          ? 'text-emerald-400 font-bold mt-2'
                          : log.includes('Pass') || log.includes('pass')
                            ? 'text-teal-300'
                            : 'text-slate-300'
                }
              >
                {log}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Deployment History Table */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-500" />
            Riwayat Eksekusi Deployment
          </span>
          <span className="text-xs text-slate-400 font-mono">
            {pipelines.length} Deployment Tercatat
          </span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                <th className="pb-3 font-semibold">Run ID</th>
                <th className="pb-3 font-semibold">Branch &amp; Commit</th>
                <th className="pb-3 font-semibold">Pesan &amp; Perubahan</th>
                <th className="pb-3 font-semibold">Author</th>
                <th className="pb-3 font-semibold">Environment</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {pipelines.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {run.id}
                  </td>
                  <td className="py-3">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <GitBranch className="h-3 w-3 text-slate-400" />
                      {run.branch}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{run.commitHash}</div>
                  </td>
                  <td className="py-3 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                    {run.commitMessage}
                  </td>
                  <td className="py-3 text-slate-600 dark:text-slate-400 font-medium">
                    {run.author}
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase font-mono ${
                        run.environment === 'production'
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                          : run.environment === 'staging'
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                            : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {run.environment}
                    </span>
                  </td>
                  <td className="py-3">
                    {run.status === 'failed' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400">
                        <XCircle className="h-3 w-3" />
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Success
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right text-slate-400 text-[11px]">{run.startedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CI/CD Custom Webhook Configuration Modal */}
      <CicdWebhookModal
        isOpen={showWebhookModal}
        onClose={() => setShowWebhookModal(false)}
        webhooks={webhooks}
        deliveryLogs={webhookLogs}
        onAddWebhook={onAddWebhook}
        onToggleWebhook={onToggleWebhook}
        onDeleteWebhook={onDeleteWebhook}
        onTestWebhook={handleTestWebhook}
      />
    </div>
  );
};
