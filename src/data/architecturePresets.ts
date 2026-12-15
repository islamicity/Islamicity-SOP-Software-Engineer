import { ArchitectureTopology } from '../types';

export const ARCHITECTURE_PRESETS: ArchitectureTopology[] = [
  {
    id: 'preset-islamicity-core',
    title: 'Islamicity Core Microservices & Ledger Topology',
    summary:
      'Topologi produksi Multi-AZ untuk layanan autentikasi RBAC, pencatatan transaksi wakaf/infaq hash-chain, gateway WhatsApp, serta cluster PostgreSQL HA dan Redis Sentinel.',
    cloudProvider: 'GCP / GKE',
    scaleTier: 'Enterprise HA',
    estimatedMonthlyCostUsd: 1280,
    slaTarget: '99.99% Multi-AZ',
    securityHighlights: [
      'Zero-Trust mTLS Istio antar seluruh microservices Kubernetes',
      'WAF + Rate Limiting + DDoS L7 Shield di edge Cloudflare',
      'Enkripsi AES-256 + SHA-256 ledger hashing pada PostgreSQL HA',
      'Secret Vault terisolasi dengan rotasi kunci otomatis 30 hari'
    ],
    generatedBy: 'preset',
    updatedAt: '2026-12-15 00:00',
    nodes: [
      {
        id: 'edge-waf',
        name: 'Edge CDN & WAF',
        category: 'ingress',
        tech: 'Cloudflare Enterprise WAF',
        layer: 0,
        x: 45,
        y: 255,
        replicas: 'Global Anycast Edge',
        cpuMem: 'Managed Edge',
        port: '443/HTTPS',
        description: 'Proteksi DDoS L7, terminasi TLS 1.3, dan caching aset statis.',
        haMode: 'Global Anycast'
      },
      {
        id: 'api-gw',
        name: 'API Gateway & Mesh',
        category: 'gateway',
        tech: 'Kong Gateway + Istio',
        layer: 1,
        x: 270,
        y: 165,
        replicas: '3 Pods (HPA 3-10)',
        cpuMem: '2 vCPU / 4 GB',
        port: '8443/mTLS',
        description: 'Routing terpusat, validasi JWT, dan pembatasan kuota request API.',
        haMode: 'Multi-AZ Active-Active'
      },
      {
        id: 'vault-sec',
        name: 'IAM & Secret Vault',
        category: 'security',
        tech: 'HashiCorp Vault + OIDC',
        layer: 1,
        x: 270,
        y: 355,
        replicas: '3 Raft Nodes',
        cpuMem: '1 vCPU / 2 GB',
        port: '8200/TLS',
        description: 'Manajemen secret dinamis, kunci enkripsi transaksi, dan verifikasi TOTP.',
        haMode: 'Raft Quorum 3-Node'
      },
      {
        id: 'svc-rbac',
        name: 'RBAC & Identity Service',
        category: 'service',
        tech: 'Go 1.24 / gRPC',
        layer: 2,
        x: 505,
        y: 95,
        replicas: '3 Pods',
        cpuMem: '1 vCPU / 2 GB',
        port: '9001/gRPC',
        description: 'Otorisasi peran tim engineering & pengurus DKM secara real-time.',
        haMode: 'Multi-AZ Deployment'
      },
      {
        id: 'svc-finance',
        name: 'Dakwah Ledger Service',
        category: 'service',
        tech: 'Node.js / TypeScript',
        layer: 2,
        x: 505,
        y: 255,
        replicas: '4 Pods (HPA 4-16)',
        cpuMem: '2 vCPU / 4 GB',
        port: '8080/gRPC',
        description: 'Sinkronisasi Open Banking SNAP BI, rekonsiliasi QRIS, dan hash-chain.',
        haMode: 'Multi-AZ Zero-Downtime'
      },
      {
        id: 'svc-notif',
        name: 'WhatsApp & Alert Worker',
        category: 'service',
        tech: 'Go Worker Pool',
        layer: 2,
        x: 505,
        y: 415,
        replicas: '2 Pods',
        cpuMem: '1 vCPU / 1.5 GB',
        port: '8085/HTTP',
        description: 'Pengiriman kwitansi digital WhatsApp dan notifikasi insiden webhook.',
        haMode: 'Stateless Auto-Scale'
      },
      {
        id: 'kafka-bus',
        name: 'Event Streaming Bus',
        category: 'queue',
        tech: 'Apache Kafka 3.8',
        layer: 3,
        x: 745,
        y: 155,
        replicas: '3 Brokers',
        cpuMem: '4 vCPU / 8 GB',
        port: '9092/SASL_SSL',
        description: 'Antrean event transaksi asinkron, audit log, dan pipeline telemetry.',
        haMode: 'Replication Factor 3'
      },
      {
        id: 'redis-cache',
        name: 'Distributed Cache',
        category: 'cache',
        tech: 'Redis 7 Sentinel',
        layer: 3,
        x: 745,
        y: 355,
        replicas: '1 Master + 2 Replicas',
        cpuMem: '2 vCPU / 8 GB',
        port: '6379/TLS',
        description: 'Idempotency lock pembayaran, sesi RBAC, dan cache metrik dashboard.',
        haMode: 'Sentinel Failover'
      },
      {
        id: 'pg-primary',
        name: 'PostgreSQL HA Cluster',
        category: 'database',
        tech: 'PostgreSQL 16 + Patroni',
        layer: 4,
        x: 975,
        y: 130,
        replicas: '1 Primary + 2 Sync',
        cpuMem: '8 vCPU / 32 GB',
        port: '5432/SSL',
        description: 'Database relasional utama untuk ledger transaksi, SOP, dan audit trail.',
        haMode: 'Synchronous Multi-AZ'
      },
      {
        id: 'obj-storage',
        name: 'Immutable Audit Vault',
        category: 'storage',
        tech: 'GCS Bucket (WORM)',
        layer: 4,
        x: 975,
        y: 365,
        replicas: 'Dual-Region',
        cpuMem: 'Object Lock 7 Tahun',
        port: '443/HTTPS',
        description: 'Arsip backup terenkripsi, snapshot database, dan laporan PDF audit.',
        haMode: '99.999999999% Durability'
      }
    ],
    edges: [
      {
        id: 'e-1',
        source: 'edge-waf',
        target: 'api-gw',
        protocol: 'HTTPS/TLS 1.3',
        trafficType: 'security',
        label: 'Filtered Traffic'
      },
      {
        id: 'e-2',
        source: 'api-gw',
        target: 'vault-sec',
        protocol: 'mTLS',
        trafficType: 'security',
        label: 'JWT & Secret Verify'
      },
      {
        id: 'e-3',
        source: 'api-gw',
        target: 'svc-rbac',
        protocol: 'gRPC mTLS',
        trafficType: 'sync',
        label: 'Policy Check'
      },
      {
        id: 'e-4',
        source: 'api-gw',
        target: 'svc-finance',
        protocol: 'gRPC mTLS',
        trafficType: 'sync',
        label: 'Ledger API'
      },
      {
        id: 'e-5',
        source: 'svc-rbac',
        target: 'redis-cache',
        protocol: 'RESP3/TLS',
        trafficType: 'data',
        label: 'Session Cache'
      },
      {
        id: 'e-6',
        source: 'svc-rbac',
        target: 'pg-primary',
        protocol: 'SQL/SSL',
        trafficType: 'data',
        label: 'User & Role Read'
      },
      {
        id: 'e-7',
        source: 'svc-finance',
        target: 'redis-cache',
        protocol: 'RESP3/TLS',
        trafficType: 'data',
        label: 'Idempotency Lock'
      },
      {
        id: 'e-8',
        source: 'svc-finance',
        target: 'kafka-bus',
        protocol: 'Kafka SASL',
        trafficType: 'async',
        label: 'Txn Events'
      },
      {
        id: 'e-9',
        source: 'svc-finance',
        target: 'pg-primary',
        protocol: 'SQL/SSL',
        trafficType: 'data',
        label: 'ACID Ledger Write'
      },
      {
        id: 'e-10',
        source: 'kafka-bus',
        target: 'svc-notif',
        protocol: 'Consumer Group',
        trafficType: 'async',
        label: 'Receipt Trigger'
      },
      {
        id: 'e-11',
        source: 'pg-primary',
        target: 'obj-storage',
        protocol: 'WAL-G Stream',
        trafficType: 'data',
        label: 'PITR Backup'
      }
    ]
  },
  {
    id: 'preset-zakat-payment',
    title: 'Event-Driven Payment & Zakat Clearing Hub',
    summary:
      'Arsitektur pemrosesan pembayaran syariah berkecepatan tinggi dengan isolasi deteksi fraud, idempotency terdistribusi, dan replikasi database lintas zona.',
    cloudProvider: 'AWS / EKS',
    scaleTier: 'Global Multi-Region',
    estimatedMonthlyCostUsd: 1850,
    slaTarget: '99.995% Active-Active',
    securityHighlights: [
      'Isolasi jaringan PCI-DSS & SNAP BI melalui PrivateLink VPC',
      'Signature HMAC-SHA512 & mTLS dua arah pada konektor bank',
      'Dead-Letter Queue otomatis untuk rekonsiliasi pembayaran gagal'
    ],
    generatedBy: 'preset',
    updatedAt: '2026-12-15 00:00',
    nodes: [
      {
        id: 'p-ingress',
        name: 'Global Load Balancer',
        category: 'ingress',
        tech: 'AWS CloudFront + Shield',
        layer: 0,
        x: 45,
        y: 255,
        replicas: 'Edge Multi-PoP',
        cpuMem: 'Managed Edge',
        port: '443/HTTPS',
        description: 'Routing geo-latency terendah dengan proteksi bot dan WAF.',
        haMode: 'Global Edge'
      },
      {
        id: 'p-gw',
        name: 'Envoy API Gateway',
        category: 'gateway',
        tech: 'Envoy Proxy + OPA',
        layer: 1,
        x: 270,
        y: 255,
        replicas: '4 Pods',
        cpuMem: '2 vCPU / 4 GB',
        port: '8443/mTLS',
        description: 'Kebijakan Open Policy Agent dan validasi skema OpenAPI.',
        haMode: 'Multi-AZ'
      },
      {
        id: 'p-orch',
        name: 'Payment Orchestrator',
        category: 'service',
        tech: 'Rust / Tonic gRPC',
        layer: 2,
        x: 505,
        y: 120,
        replicas: '5 Pods',
        cpuMem: '2 vCPU / 4 GB',
        port: '9000/gRPC',
        description: 'State machine transaksi VA, QRIS Dinamis, dan split-zakat otomatis.',
        haMode: 'Multi-AZ'
      },
      {
        id: 'p-snap',
        name: 'SNAP BI Bank Connector',
        category: 'service',
        tech: 'Go mTLS Gateway',
        layer: 2,
        x: 505,
        y: 350,
        replicas: '3 Pods',
        cpuMem: '1 vCPU / 2 GB',
        port: '8443/mTLS',
        description: 'Integrasi langsung BSI, Bank Muamalat, dan BCA Syariah via SNAP BI.',
        haMode: 'Active-Active'
      },
      {
        id: 'p-kafka',
        name: 'Settlement Event Bus',
        category: 'queue',
        tech: 'Amazon MSK (Kafka)',
        layer: 3,
        x: 745,
        y: 140,
        replicas: '3 Brokers',
        cpuMem: '4 vCPU / 16 GB',
        port: '9094/TLS',
        description: 'Streaming event mutasi rekening dan sinkronisasi ledger real-time.',
        haMode: '3-AZ Quorum'
      },
      {
        id: 'p-redis',
        name: 'Idempotency Cluster',
        category: 'cache',
        tech: 'ElastiCache Redis',
        layer: 3,
        x: 745,
        y: 355,
        replicas: '3 Shards',
        cpuMem: '2 vCPU / 6 GB',
        port: '6379/TLS',
        description: 'Pencegahan double-debit dan distributed lock per reference number.',
        haMode: 'Multi-AZ Cluster'
      },
      {
        id: 'p-db',
        name: 'Aurora PostgreSQL Global',
        category: 'database',
        tech: 'Aurora PostgreSQL 16',
        layer: 4,
        x: 975,
        y: 255,
        replicas: '1 Writer + 3 Readers',
        cpuMem: '16 vCPU / 64 GB',
        port: '5432/SSL',
        description: 'Penyimpanan ACID multi-region dengan RPO < 1 detik.',
        haMode: 'Global Database'
      }
    ],
    edges: [
      {
        id: 'pe-1',
        source: 'p-ingress',
        target: 'p-gw',
        protocol: 'HTTPS/TLS 1.3',
        trafficType: 'security',
        label: 'WAF Inspected'
      },
      {
        id: 'pe-2',
        source: 'p-gw',
        target: 'p-orch',
        protocol: 'gRPC mTLS',
        trafficType: 'sync',
        label: 'Create Payment'
      },
      {
        id: 'pe-3',
        source: 'p-orch',
        target: 'p-snap',
        protocol: 'gRPC mTLS',
        trafficType: 'sync',
        label: 'Bank Inquiry'
      },
      {
        id: 'pe-4',
        source: 'p-orch',
        target: 'p-redis',
        protocol: 'RESP3/TLS',
        trafficType: 'data',
        label: 'Lock Key'
      },
      {
        id: 'pe-5',
        source: 'p-orch',
        target: 'p-kafka',
        protocol: 'Kafka TLS',
        trafficType: 'async',
        label: 'Settled Event'
      },
      {
        id: 'pe-6',
        source: 'p-kafka',
        target: 'p-db',
        protocol: 'SQL/SSL',
        trafficType: 'data',
        label: 'Batch Commit'
      },
      {
        id: 'pe-7',
        source: 'p-orch',
        target: 'p-db',
        protocol: 'SQL/SSL',
        trafficType: 'data',
        label: 'Ledger Write'
      }
    ]
  },
  {
    id: 'preset-observability-mesh',
    title: 'Telemetry, Log Pipeline & High-Read API Mesh',
    summary:
      'Topologi teroptimasi untuk beban baca tinggi (SOP Library & analitik), dilengkapi OpenTelemetry collector, Prometheus time-series, dan replika baca terpisah.',
    cloudProvider: 'Multi-Cloud Hybrid',
    scaleTier: 'Enterprise HA',
    estimatedMonthlyCostUsd: 960,
    slaTarget: '99.95% Multi-Region',
    securityHighlights: [
      'mTLS End-to-End antar cluster dengan Cilium eBPF network policy',
      'Masking PII otomatis sebelum log dikirim ke penyimpanan analitik',
      'Read-only replica isolation mencegah query analitik membebani writer'
    ],
    generatedBy: 'preset',
    updatedAt: '2026-12-15 00:00',
    nodes: [
      {
        id: 'o-cdn',
        name: 'Multi-CDN Ingress',
        category: 'ingress',
        tech: 'Nginx Ingress + Cert-Mgr',
        layer: 0,
        x: 45,
        y: 255,
        replicas: '3 Edge Gateways',
        cpuMem: '2 vCPU / 4 GB',
        port: '443/QUIC',
        description: 'HTTP/3 terminasi otomatis dengan Let’s Encrypt & OCSP stapling.',
        haMode: 'Active-Active'
      },
      {
        id: 'o-gw',
        name: 'GraphQL / REST BFF',
        category: 'gateway',
        tech: 'Node.js Fastify BFF',
        layer: 1,
        x: 270,
        y: 255,
        replicas: '4 Pods',
        cpuMem: '2 vCPU / 4 GB',
        port: '8080/HTTP2',
        description: 'Agregasi API frontend, kompresi Brotli, dan cache-control headers.',
        haMode: 'HPA Auto-Scale'
      },
      {
        id: 'o-sop',
        name: 'SOP & Document Engine',
        category: 'service',
        tech: 'TypeScript Microservice',
        layer: 2,
        x: 505,
        y: 125,
        replicas: '3 Pods',
        cpuMem: '1 vCPU / 2 GB',
        port: '8081/HTTP',
        description: 'Indexing 217+ SOP engineering dan generator template dokumen.',
        haMode: 'Multi-AZ'
      },
      {
        id: 'o-search',
        name: 'Vector & Full-Text Search',
        category: 'service',
        tech: 'OpenSearch 2.15',
        layer: 2,
        x: 505,
        y: 355,
        replicas: '3 Data Nodes',
        cpuMem: '4 vCPU / 16 GB',
        port: '9200/HTTPS',
        description: 'Pencarian semantik dokumen teknis dan log insiden real-time.',
        haMode: '3-Node Quorum'
      },
      {
        id: 'o-otel',
        name: 'OTel & Prometheus Stack',
        category: 'observability',
        tech: 'OpenTelemetry + Grafana',
        layer: 3,
        x: 745,
        y: 155,
        replicas: '2 Collectors',
        cpuMem: '2 vCPU / 4 GB',
        port: '4317/OTLP',
        description: 'Pengumpulan metrik 4 Golden Signals, trace terdistribusi, dan alert.',
        haMode: 'HA Pair'
      },
      {
        id: 'o-redis',
        name: 'Query Cache Tier',
        category: 'cache',
        tech: 'Valkey / Redis Cluster',
        layer: 3,
        x: 745,
        y: 355,
        replicas: '2 Master + 2 Replica',
        cpuMem: '2 vCPU / 4 GB',
        port: '6379/TLS',
        description: 'Caching hasil pencarian SOP dan konfigurasi dashboard.',
        haMode: 'Cluster Failover'
      },
      {
        id: 'o-pg',
        name: 'PostgreSQL Primary/Replica',
        category: 'database',
        tech: 'PostgreSQL 16 + pgvector',
        layer: 4,
        x: 975,
        y: 255,
        replicas: '1 Writer + 2 Readers',
        cpuMem: '8 vCPU / 32 GB',
        port: '5432/SSL',
        description: 'Penyimpanan metadata SOP, vektor embedding, dan konfigurasi RBAC.',
        haMode: 'Streaming Replication'
      }
    ],
    edges: [
      {
        id: 'oe-1',
        source: 'o-cdn',
        target: 'o-gw',
        protocol: 'HTTP/2 TLS',
        trafficType: 'sync',
        label: 'Client Requests'
      },
      {
        id: 'oe-2',
        source: 'o-gw',
        target: 'o-sop',
        protocol: 'REST/HTTP2',
        trafficType: 'sync',
        label: 'SOP Queries'
      },
      {
        id: 'oe-3',
        source: 'o-gw',
        target: 'o-search',
        protocol: 'HTTPS',
        trafficType: 'sync',
        label: 'Full-Text Search'
      },
      {
        id: 'oe-4',
        source: 'o-sop',
        target: 'o-redis',
        protocol: 'RESP3/TLS',
        trafficType: 'data',
        label: 'Doc Cache'
      },
      {
        id: 'oe-5',
        source: 'o-sop',
        target: 'o-otel',
        protocol: 'OTLP/gRPC',
        trafficType: 'async',
        label: 'Traces & Metrics'
      },
      {
        id: 'oe-6',
        source: 'o-search',
        target: 'o-otel',
        protocol: 'OTLP/gRPC',
        trafficType: 'async',
        label: 'Latency Spans'
      },
      {
        id: 'oe-7',
        source: 'o-sop',
        target: 'o-pg',
        protocol: 'SQL/SSL',
        trafficType: 'data',
        label: 'Metadata Read/Write'
      }
    ]
  }
];
