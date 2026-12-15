export type ActiveTab = 
  | 'overview'
  | 'cicd'
  | 'monitoring'
  | 'rbac'
  | 'sop-library'
  | 'calculators'
  | 'dakwah-finance'
  | 'security-audit'
  | 'architecture';

export type UserRole = 
  | 'Cloud Architect'
  | 'DevOps Engineer'
  | 'Backend Engineer'
  | 'Frontend Engineer'
  | 'Full Stack Engineer'
  | 'QA Engineer'
  | 'Security Auditor'
  | 'Pengurus Komunitas / DKM';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  twoFactorEnabled: boolean;
  permissions: string[];
}

export interface SOPDocument {
  id: string;
  title: string;
  category: 
    | 'SOP SDLC & Engineering' 
    | 'Panduan Pengembangan' 
    | 'Pedoman Kode & Arsitektur' 
    | 'Kebijakan Keamanan & Rilis' 
    | 'Standar Kualitas & SLA' 
    | 'HR, Tim & Organisasi' 
    | 'Template Bisnis & Operasional' 
    | 'Keuangan & Profit Kontrol' 
    | 'Dakwah & Manajemen Masjid'
    | 'Template Operasional Siap Pakai'
    | 'Dokumen Sistem Bisnis Lengkap'
    | 'Template Keuangan & Profit'
    | 'Template Briefing, Evaluasi & Monitoring';
  targetRoles: UserRole[];
  version: string;
  updatedAt: string;
  summary: string;
  content: string;
  tags: string[];
  templateVariables?: { [key: string]: string };
}

export interface PipelineStage {
  id: string;
  name: string;
  status: 'idle' | 'running' | 'success' | 'failed' | 'skipped';
  duration?: string;
  logs: string[];
}

export interface PipelineRun {
  id: string;
  branch: string;
  commitHash: string;
  commitMessage: string;
  author: string;
  status: 'running' | 'success' | 'failed' | 'pending';
  startedAt: string;
  environment: 'development' | 'staging' | 'production';
  stages: PipelineStage[];
}

export interface InfraMetric {
  timestamp: string;
  cpuUsage: number;
  memoryUsage: number;
  podCount: number;
  latencyMs: number;
  apdex: number;
  errorRate: number;
}

export interface SystemAlert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  service: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
  autoRemediated?: boolean;
}

export interface JamaahProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  category: 'Warga Tetap' | 'Donatur Tetap' | 'Pengurus DKM' | 'Simpatisan';
  monthlyPledge: number;
  lastPaymentDate: string;
  paymentStatus: 'Lunas' | 'Tertunggak' | 'Sebagian';
  totalDonation: number;
}

export interface FinancialTransaction {
  id: string;
  date: string;
  type: 'Pemasukan' | 'Pengeluaran';
  category: 'Infaq Jumat' | 'Sedekah Subuh' | 'Zakat Mal' | 'Iuran Bulanan' | 'Operasional Listrik/Air' | 'Santunan Yatim' | 'Bantuan UMKM' | 'Pemeliharaan Server';
  amount: number;
  donorName?: string;
  description: string;
  paymentMethod: 'BSI Virtual Account' | 'Bank Muamalat' | 'BCA Syariah' | 'QRIS Dinamis' | 'Tunai';
  status: 'Berhasil' | 'Menunggu' | 'Dibatalkan';
  hash: string;
  previousHash: string;
  encryptedSignature: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  module: string;
  ipAddress: string;
  status: 'Success' | 'Denied' | 'Warning';
  details: string;
}

export interface BankApiEndpoint {
  id: string;
  bankName: string;
  bankCode: string;
  protocol: 'SNAP BI Open API v2.4' | 'ISO 20022 REST' | 'mTLS Webhook Gateway';
  status: 'connected' | 'syncing' | 'offline' | 'error';
  latencyMs: number;
  lastSyncTime: string;
  endpointUrl: string;
  successRate: number;
  activeAccounts: string[];
}

export interface BankingSyncEvent {
  id: string;
  timestamp: string;
  bankName: string;
  eventType: 'INBOUND_VA_PAYMENT' | 'QRIS_SETTLEMENT' | 'MUTATION_RECONCILE' | 'ACCOUNT_INQUIRY';
  amount: number;
  referenceNo: string;
  accountNo: string;
  customerName: string;
  status: 'SUCCESS' | 'PENDING' | 'REJECTED';
  signatureVerified: boolean;
}

export type WebhookTriggerEvent = 'pipeline.success' | 'pipeline.failed' | 'pipeline.rollback';

export interface CicdWebhookConfig {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: WebhookTriggerEvent[];
  enabled: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
  lastStatus?: '200 OK' | '500 Error';
  lastLatencyMs?: number;
}

export interface WebhookDeliveryLog {
  id: string;
  webhookId: string;
  webhookName: string;
  url: string;
  event: WebhookTriggerEvent;
  runId: string;
  timestamp: string;
  responseCode: number;
  latencyMs: number;
  payloadPreview: string;
  signatureHeader: string;
  status: 'delivered' | 'failed';
}

export interface EnvironmentQuota {
  id: 'production' | 'staging' | 'development';
  name: string;
  region: string;
  namespace: string;
  cpuUsed: number;
  cpuLimit: number;
  memoryUsedGb: number;
  memoryLimitGb: number;
  storageUsedGb: number;
  storageLimitGb: number;
  podsRunning: number;
  podsLimit: number;
}

export type ArchNodeCategory =
  | 'ingress'
  | 'gateway'
  | 'service'
  | 'database'
  | 'cache'
  | 'queue'
  | 'storage'
  | 'security'
  | 'observability';

export interface ArchNode {
  id: string;
  name: string;
  category: ArchNodeCategory;
  tech: string;
  layer: number;
  x: number;
  y: number;
  replicas: string;
  cpuMem: string;
  port: string;
  description: string;
  haMode: string;
}

export interface ArchEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
  trafficType: 'sync' | 'async' | 'data' | 'security';
  label: string;
}

export interface ArchitectureTopology {
  id: string;
  title: string;
  summary: string;
  cloudProvider: string;
  scaleTier: string;
  estimatedMonthlyCostUsd: number;
  slaTarget: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  securityHighlights: string[];
  generatedBy: 'preset' | 'gemini-ai';
  updatedAt: string;
}
