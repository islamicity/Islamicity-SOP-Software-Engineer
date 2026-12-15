import React, { useState } from 'react';
import { 
  Building2, 
  X, 
  CheckCircle2, 
  Activity, 
  RefreshCw, 
  Radio, 
  Send, 
  Lock, 
  Key, 
  Copy, 
  Check,
  ChevronRight,
  Zap,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { BankApiEndpoint, BankingSyncEvent, JamaahProfile } from '../types';
import { formatRupiah } from '../utils/exportUtils';

interface BankingApiModalProps {
  isOpen: boolean;
  onClose: () => void;
  endpoints: BankApiEndpoint[];
  syncEvents: BankingSyncEvent[];
  onTriggerSync: (endpointId: string, donorName: string, amount: number, category: any) => void;
  onPingEndpoints: () => void;
  jamaahList: JamaahProfile[];
  autoSyncEnabled: boolean;
  onToggleAutoSync: () => void;
  isSyncing: boolean;
}

export const BankingApiModal: React.FC<BankingApiModalProps> = ({
  isOpen,
  onClose,
  endpoints,
  syncEvents,
  onTriggerSync,
  onPingEndpoints,
  jamaahList,
  autoSyncEnabled,
  onToggleAutoSync,
  isSyncing
}) => {
  const [activeTab, setActiveTab] = useState<'endpoints' | 'simulator' | 'events' | 'config'>('endpoints');
  const [selectedBankId, setSelectedBankId] = useState<string>(endpoints[0]?.id || 'bank-bsi');
  const [selectedDonor, setSelectedDonor] = useState<string>(jamaahList[0]?.name || 'Hj. Fatimah Zahra');
  const [simAmount, setSimAmount] = useState<number>(500000);
  const [simCategory, setSimCategory] = useState<'Infaq Jumat' | 'Sedekah Subuh' | 'Zakat Mal' | 'Iuran Bulanan'>('Iuran Bulanan');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleExecuteSim = () => {
    onTriggerSync(selectedBankId, selectedDonor, simAmount, simCategory);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-600/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-xs">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Modul Integrasi &amp; Sinkronisasi API Perbankan Syariah
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  SNAP BI Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Konektivitas Open Banking real-time (BSI, Muamalat, BCA Syariah) dengan tanda tangan HMAC-SHA512.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub Navigation Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'endpoints' as const, label: 'Koneksi Gateway Bank' },
              { id: 'simulator' as const, label: 'Simulasi Transaksi Masuk' },
              { id: 'events' as const, label: `Log Sinkronisasi (${syncEvents.length})` },
              { id: 'config' as const, label: 'Konfigurasi SNAP BI' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleAutoSync}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                autoSyncEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
              title="Aktifkan polling otomatis setiap 15 detik"
            >
              <Radio className={`h-3.5 w-3.5 ${autoSyncEnabled ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
              <span>Auto-Sync: {autoSyncEnabled ? 'Aktif (15s)' : 'Nonaktif'}</span>
            </button>

            <button
              onClick={onPingEndpoints}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-emerald-500' : ''}`} />
              <span>Ping Status</span>
            </button>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          
          {/* TAB 1: ENDPOINTS OVERVIEW */}
          {activeTab === 'endpoints' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {endpoints.map((ep) => (
                  <div
                    key={ep.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-cyan-500/40 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                            {ep.bankName}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            KODE: {ep.bankCode}
                          </span>
                        </div>
                        <div className="text-[11px] text-cyan-600 dark:text-cyan-400 font-mono mt-0.5">
                          {ep.protocol}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {ep.status === 'connected' ? 'Connected' : 'Syncing'}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1 font-mono">
                      <div className="text-slate-400 truncate">
                        Endpoint: <span className="text-slate-700 dark:text-slate-300">{ep.endpointUrl}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Latensi: <strong className="text-emerald-500">{ep.latencyMs} ms</strong></span>
                        <span>SLA: <strong className="text-slate-700 dark:text-slate-300">{ep.successRate}%</strong></span>
                        <span>Sync: <strong className="text-slate-700 dark:text-slate-300">{ep.lastSyncTime}</strong></span>
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Rekening / VA Terdaftar:
                      </div>
                      <div className="space-y-1">
                        {ep.activeAccounts.map((acc, i) => (
                          <div key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                            <span>{acc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-900 dark:text-cyan-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-cyan-500" />
                  Standar Keamanan SNAP BI Bank Indonesia
                </div>
                <p className="text-[11px] leading-relaxed text-cyan-800 dark:text-cyan-300">
                  Seluruh komunikasi data API perbankan dilindungi dengan protokol Mutual TLS (mTLS) 1.3, tanda tangan asimetris RSA-SHA256 pada header <code>X-SIGNATURE</code>, dan hashing HMAC-SHA512 untuk setiap payload webhook transaksi.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: TRANSACTION SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-4 text-xs">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Simulasi Transaksi Perbankan Masuk Real-Time
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  Uji alur webhook masuk secara instan: memicu verifikasi signature, pembaruan encrypted ledger, dan notifikasi jamaah.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pilih Bank Gateway
                  </label>
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    {endpoints.map(ep => (
                      <option key={ep.id} value={ep.id}>
                        {ep.bankName} ({ep.protocol})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pilih Donatur / Jamaah
                  </label>
                  <select
                    value={selectedDonor}
                    onChange={(e) => setSelectedDonor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    {jamaahList.map(j => (
                      <option key={j.id} value={j.name}>
                        {j.name} - Komitmen: {formatRupiah(j.monthlyPledge)}
                      </option>
                    ))}
                    <option value="Hamba Allah (Anonim)">Hamba Allah (Anonim)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori Dana
                  </label>
                  <select
                    value={simCategory}
                    onChange={(e) => setSimCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="Iuran Bulanan">Iuran Bulanan Jamaah</option>
                    <option value="Infaq Jumat">Infaq Jumat</option>
                    <option value="Sedekah Subuh">Sedekah Subuh</option>
                    <option value="Zakat Mal">Zakat Mal</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nominal Transaksi (IDR)
                  </label>
                  <input
                    type="number"
                    value={simAmount}
                    onChange={(e) => setSimAmount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleExecuteSim}
                  disabled={isSyncing}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-600/25 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {isSyncing ? 'Memproses Webhook Masuk...' : `Kirim Sinyal Webhook Pembayaran Masuk (${formatRupiah(simAmount)})`}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: SYNC EVENTS LOG */}
          {activeTab === 'events' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Riwayat Webhook &amp; Rekonsiliasi Terakhir
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {syncEvents.length} Peristiwa Tercatat
                </span>
              </div>

              <div className="space-y-2">
                {syncEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {evt.bankName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                          {evt.eventType}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {evt.timestamp}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        Donatur: <strong>{evt.customerName}</strong> &bull; Akun: <span className="font-mono">{evt.accountNo}</span> &bull; Ref: <span className="font-mono">{evt.referenceNo}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:text-right shrink-0">
                      <div>
                        <div className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                          +{formatRupiah(evt.amount)}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="h-3 w-3" />
                          Signature Valid
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: CONFIGURATION */}
          {activeTab === 'config' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Key className="h-4 w-4 text-emerald-500" />
                  Kredensial Gateway Open Banking (SNAP BI)
                </h3>

                <div className="space-y-2.5">
                  {[
                    { label: 'SNAP Partner ID / Client ID', value: 'ISLAMICITY-DKM-991283' },
                    { label: 'Webhook Inbound Endpoint URL', value: 'https://api.islamicity.cloud/v1/webhooks/banking/snap' },
                    { label: 'Public Key Fingerprint (SHA256)', value: 'SHA256:7f9a2b8c4d1e0f3a5b6c7d8e9f0a1b2c3d4e5f6a' },
                    { label: 'Mutual TLS (mTLS) Status', value: 'Valid (Expired: 2027-12-31)' }
                  ].map((cfg, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div>
                        <div className="text-[10px] text-slate-400 font-semibold">{cfg.label}</div>
                        <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 mt-0.5">{cfg.value}</div>
                      </div>
                      <button
                        onClick={() => handleCopy(cfg.value, `cfg-${idx}`)}
                        className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Salin Nilai"
                      >
                        {copiedKey === `cfg-${idx}` ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-emerald-500" />
            <span>Kepatuhan Standar Nasional Open API Pembayaran (SNAP BI Bank Indonesia)</span>
          </div>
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
