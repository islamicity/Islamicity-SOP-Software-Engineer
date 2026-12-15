import React, { useState } from 'react';
import {
  Webhook,
  X,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  AlertCircle,
  Key,
  ShieldCheck,
  Clock,
  Globe,
  RefreshCw,
  Copy,
  Check,
  Power
} from 'lucide-react';
import { CicdWebhookConfig, WebhookDeliveryLog, WebhookTriggerEvent } from '../types';

interface CicdWebhookModalProps {
  isOpen: boolean;
  onClose: () => void;
  webhooks: CicdWebhookConfig[];
  deliveryLogs: WebhookDeliveryLog[];
  onAddWebhook: (webhook: CicdWebhookConfig) => void;
  onToggleWebhook: (id: string) => void;
  onDeleteWebhook: (id: string) => void;
  onTestWebhook: (webhook: CicdWebhookConfig) => void;
}

export const CicdWebhookModal: React.FC<CicdWebhookModalProps> = ({
  isOpen,
  onClose,
  webhooks,
  deliveryLogs,
  onAddWebhook,
  onToggleWebhook,
  onDeleteWebhook,
  onTestWebhook
}) => {
  const [activeView, setActiveView] = useState<'webhooks' | 'logs'>('webhooks');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<WebhookTriggerEvent[]>([
    'pipeline.success',
    'pipeline.failed'
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const generateSecret = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let token = 'whsec_islamicity_';
    for (let i = 0; i < 20; i++) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
    setSecret(token);
  };

  const toggleEvent = (evt: WebhookTriggerEvent) => {
    setSelectedEvents((prev) =>
      prev.includes(evt) ? prev.filter((e) => e !== evt) : [...prev, evt]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Nama integrasi webhook wajib diisi.');
      return;
    }

    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setFormError('URL Webhook harus menggunakan protokol https:// atau http://.');
        return;
      }
    } catch {
      setFormError('Format URL Webhook tidak valid. Contoh: https://hooks.slack.com/services/...');
      return;
    }

    if (selectedEvents.length === 0) {
      setFormError('Pilih minimal satu pemicu event (Success, Failure, atau Rollback).');
      return;
    }

    const newWebhook: CicdWebhookConfig = {
      id: `wh-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      url: url.trim(),
      secret: secret.trim() || `whsec_${Math.random().toString(36).substring(2, 14)}`,
      events: selectedEvents,
      enabled: true,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    onAddWebhook(newWebhook);
    setName('');
    setUrl('');
    setSecret('');
    setSelectedEvents(['pipeline.success', 'pipeline.failed']);
    setTestFeedback(`Webhook "${newWebhook.name}" berhasil didaftarkan dan aktif.`);
    setTimeout(() => setTestFeedback(null), 5000);
  };

  const handleTest = (wh: CicdWebhookConfig) => {
    setTestingId(wh.id);
    setTimeout(() => {
      onTestWebhook(wh);
      setTestingId(null);
      setTestFeedback(`Test ping terkirim ke "${wh.name}" (${wh.url}) -> 200 OK`);
      setTimeout(() => setTestFeedback(null), 5000);
    }, 500);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const eventLabelMap: Record<WebhookTriggerEvent, { label: string; badge: string }> = {
    'pipeline.success': {
      label: 'Pipeline Berhasil (Success)',
      badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
    },
    'pipeline.failed': {
      label: 'Pipeline Gagal (Failure)',
      badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
    },
    'pipeline.rollback': {
      label: 'Emergency Rollback',
      badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
              <Webhook className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Konfigurasi Webhook Notifikasi CI/CD Real-Time
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {webhooks.filter((w) => w.enabled).length} Aktif
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftarkan URL Webhook eksternal (Slack, Discord, PagerDuty, atau API kustom) bertanda tangan HMAC-SHA256.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Tutup modal webhook"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-tab Navigation */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('webhooks')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeView === 'webhooks'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Endpoint Webhook ({webhooks.length})
            </button>
            <button
              onClick={() => setActiveView('logs')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeView === 'logs'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Riwayat Pengiriman ({deliveryLogs.length})
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Header: X-Islamicity-Signature</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {testFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>{testFeedback}</span>
            </div>
          )}

          {activeView === 'webhooks' ? (
            <>
              {/* Register New Webhook Form */}
              <form
                onSubmit={handleSubmit}
                className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Plus className="h-4 w-4 text-emerald-500" />
                    Daftarkan URL Webhook Kustom Baru
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">JSON POST Payload</span>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nama Kanal / Layanan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Discord #ci-alerts atau Ops Gateway"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Webhook Target URL (HTTPS)
                    </label>
                    <input
                      type="url"
                      placeholder="https://hooks.example.com/webhooks/cicd"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Signing Secret HMAC-SHA256 (Opsional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="whsec_... (otomatis jika kosong)"
                        value={secret}
                        onChange={(e) => setSecret(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={generateSecret}
                        className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                        title="Buat kunci rahasia acak"
                      >
                        <Key className="h-3.5 w-3.5 text-emerald-500" />
                        Generate
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Event Pemicu Notifikasi
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(['pipeline.success', 'pipeline.failed', 'pipeline.rollback'] as WebhookTriggerEvent[]).map((evt) => {
                        const checked = selectedEvents.includes(evt);
                        return (
                          <button
                            key={evt}
                            type="button"
                            onClick={() => toggleEvent(evt)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                              checked
                                ? eventLabelMap[evt].badge
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                checked
                                  ? evt === 'pipeline.success'
                                    ? 'bg-emerald-500'
                                    : evt === 'pipeline.failed'
                                      ? 'bg-rose-500'
                                      : 'bg-amber-500'
                                  : 'bg-slate-400'
                              }`}
                            />
                            {eventLabelMap[evt].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Simpan &amp; Aktifkan Webhook
                  </button>
                </div>
              </form>

              {/* Registered Webhooks List */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Daftar Endpoint Webhook Terdaftar
                </h3>

                {webhooks.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 text-xs">
                    Belum ada Webhook terdaftar. Gunakan formulir di atas untuk menambahkan URL notifikasi.
                  </div>
                ) : (
                  webhooks.map((wh) => (
                    <div
                      key={wh.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs ${
                        wh.enabled
                          ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                          : 'border-slate-200/60 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/30 opacity-70'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                            {wh.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              wh.enabled
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {wh.enabled ? 'Aktif' : 'Dijeda'}
                          </span>
                          {wh.lastStatus && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              Last: {wh.lastStatus} {wh.lastLatencyMs ? `(${wh.lastLatencyMs}ms)` : ''}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          <Globe className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
                          <span className="truncate">{wh.url}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(wh.url, wh.id)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer shrink-0"
                            title="Salin URL"
                          >
                            {copiedId === wh.id ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {wh.events.map((evt) => (
                            <span
                              key={evt}
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${eventLabelMap[evt].badge}`}
                            >
                              {evt}
                            </span>
                          ))}
                          {wh.lastTriggeredAt && (
                            <span className="text-[10px] text-slate-400 ml-1">
                              &bull; Terpicu: {wh.lastTriggeredAt}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTest(wh)}
                          disabled={!wh.enabled || testingId === wh.id}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 disabled:opacity-40 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Kirim payload uji coba sekarang"
                        >
                          {testingId === wh.id ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          Uji Kirim
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleWebhook(wh.id)}
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            wh.enabled
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                              : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-400'
                          }`}
                          title={wh.enabled ? 'Nonaktifkan Webhook' : 'Aktifkan Webhook'}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteWebhook(wh.id)}
                          className="p-2 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors cursor-pointer"
                          title="Hapus Webhook"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            /* Delivery Logs Tab */
            <div className="space-y-3">
              {deliveryLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Belum ada riwayat pengiriman webhook. Jalankan pipeline atau klik "Uji Kirim".
                </div>
              ) : (
                deliveryLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            log.status === 'delivered'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          HTTP {log.responseCode}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {log.webhookName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                            eventLabelMap[log.event].badge
                          }`}
                        >
                          {log.event}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
                        <span>{log.latencyMs}ms</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {log.timestamp}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 truncate">
                      POST {log.url} &bull; Run: {log.runId}
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[10px] overflow-x-auto border border-slate-800">
                      <div className="text-slate-500 mb-1">X-Islamicity-Signature: {log.signatureHeader}</div>
                      <div>{log.payloadPreview}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs text-slate-500">
          <span>Notifikasi Webhook dikirim otomatis setiap pipeline selesai (Success/Failed) atau Rollback.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
