import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_CATEGORIES = new Set([
  'ingress',
  'gateway',
  'service',
  'database',
  'cache',
  'queue',
  'storage',
  'security',
  'observability'
]);

const VALID_TRAFFIC_TYPES = new Set(['sync', 'async', 'data', 'security']);

interface RawNode {
  id: string;
  name: string;
  category: string;
  tech: string;
  layer: number;
  replicas: string;
  cpuMem: string;
  port: string;
  description: string;
  haMode: string;
}

interface RawEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
  trafficType: string;
  label: string;
}

interface RawTopology {
  title: string;
  summary: string;
  estimatedMonthlyCostUsd: number;
  slaTarget: string;
  securityHighlights: string[];
  nodes: RawNode[];
  edges: RawEdge[];
}

function layoutNodesByLayer(nodes: RawNode[]) {
  const byLayer = new Map<number, RawNode[]>();
  for (const node of nodes) {
    const clampedLayer = Math.max(0, Math.min(4, Math.round(Number(node.layer) || 0)));
    const list = byLayer.get(clampedLayer) ?? [];
    list.push({
      ...node,
      layer: clampedLayer,
      category: VALID_CATEGORIES.has(node.category) ? node.category : 'service'
    });
    byLayer.set(clampedLayer, list);
  }

  const layerXPositions: Record<number, number> = {
    0: 45,
    1: 270,
    2: 505,
    3: 745,
    4: 975
  };

  const positioned: Array<RawNode & { x: number; y: number }> = [];
  const canvasHeight = 640;

  for (const [layer, group] of byLayer.entries()) {
    const count = group.length;
    const x = layerXPositions[layer] ?? 505;
    const nodeHeight = 112;
    const minGap = 24;
    const totalNeeded = count * nodeHeight + Math.max(0, count - 1) * minGap;
    const startY = Math.max(36, Math.round((canvasHeight - totalNeeded) / 2));

    group.forEach((node, index) => {
      positioned.push({
        ...node,
        x,
        y: startY + index * (nodeHeight + minGap)
      });
    });
  }

  return positioned;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'islamicity-cloudops-api' });
  });

  app.post('/api/architecture/generate', async (req, res) => {
    try {
      const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const cloudProvider =
        typeof req.body?.cloudProvider === 'string' && req.body.cloudProvider.trim()
          ? req.body.cloudProvider.trim().slice(0, 60)
          : 'GCP / GKE';
      const scaleTier =
        typeof req.body?.scaleTier === 'string' && req.body.scaleTier.trim()
          ? req.body.scaleTier.trim().slice(0, 60)
          : 'Enterprise HA';

      if (!rawPrompt || rawPrompt.length < 6) {
        return res.status(400).json({
          error: 'Masukkan deskripsi kebutuhan arsitektur cloud minimal 6 karakter.'
        });
      }

      if (rawPrompt.length > 2000) {
        return res.status(400).json({
          error: 'Deskripsi arsitektur maksimal 2000 karakter.'
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY belum terkonfigurasi. Silakan periksa API key di panel Settings > Secrets.'
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const systemInstruction = [
        'Anda adalah Principal Cloud Architect & Enterprise Kubernetes Specialist.',
        'Tugas Anda adalah merancang topologi arsitektur cloud microservices dan database berstandar produksi berdasarkan kebutuhan pengguna.',
        'Gunakan bahasa Indonesia yang ringkas dan profesional untuk summary, description, dan securityHighlights, serta terminologi teknis cloud yang akurat.',
        'Aturan lapisan (layer 0 sampai 4) agar diagram rapi dari kiri ke kanan:',
        '- layer 0: ingress / CDN / WAF (1-2 node)',
        '- layer 1: gateway / security / IAM / service mesh (1-2 node)',
        '- layer 2: microservices inti (2-4 node)',
        '- layer 3: queue / event bus / cache / observability (1-3 node)',
        '- layer 4: database utama, read-replica, atau object storage (2-3 node)',
        'Hasilkan antara 6 hingga 11 node dan 6 hingga 15 edge yang saling terhubung dengan ID node yang valid.'
      ].join('\n');

      const userContents = `Rancang topologi arsitektur cloud untuk:
Kebutuhan: ${rawPrompt}
Penyedia Cloud Target: ${cloudProvider}
Tingkat Skala & SLA: ${scaleTier}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Nama singkat topologi arsitektur.' },
              summary: { type: Type.STRING, description: 'Ringkasan arsitektur dalam 1-2 kalimat.' },
              estimatedMonthlyCostUsd: {
                type: Type.NUMBER,
                description: 'Estimasi biaya infrastruktur bulanan dalam USD.'
              },
              slaTarget: { type: Type.STRING, description: 'Contoh: 99.99% Multi-AZ' },
              securityHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 sampai 4 poin keamanan utama.'
              },
              nodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description:
                        'Salah satu dari: ingress, gateway, service, database, cache, queue, storage, security, observability'
                    },
                    tech: { type: Type.STRING, description: 'Contoh: PostgreSQL 16 HA, Go gRPC, Kong' },
                    layer: {
                      type: Type.INTEGER,
                      description: '0 (Edge), 1 (Gateway/Security), 2 (Services), 3 (Queue/Cache), 4 (Database/Storage)'
                    },
                    replicas: { type: Type.STRING, description: 'Contoh: 3 Pods (HPA 3-12)' },
                    cpuMem: { type: Type.STRING, description: 'Contoh: 2 vCPU / 4 GB' },
                    port: { type: Type.STRING, description: 'Contoh: 8080/gRPC atau 5432/TLS' },
                    description: { type: Type.STRING },
                    haMode: { type: Type.STRING, description: 'Contoh: Multi-AZ Active-Active' }
                  },
                  required: [
                    'id',
                    'name',
                    'category',
                    'tech',
                    'layer',
                    'replicas',
                    'cpuMem',
                    'port',
                    'description',
                    'haMode'
                  ]
                }
              },
              edges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    source: { type: Type.STRING, description: 'ID node sumber' },
                    target: { type: Type.STRING, description: 'ID node tujuan' },
                    protocol: { type: Type.STRING, description: 'Contoh: HTTPS/TLS 1.3, gRPC mTLS, SQL/SSL' },
                    trafficType: {
                      type: Type.STRING,
                      description: 'Salah satu dari: sync, async, data, security'
                    },
                    label: { type: Type.STRING, description: 'Label singkat koneksi (2-4 kata)' }
                  },
                  required: ['id', 'source', 'target', 'protocol', 'trafficType', 'label']
                }
              }
            },
            required: [
              'title',
              'summary',
              'estimatedMonthlyCostUsd',
              'slaTarget',
              'securityHighlights',
              'nodes',
              'edges'
            ]
          }
        }
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Model AI mengembalikan respons kosong. Silakan coba lagi.'
        });
      }

      const parsed = JSON.parse(rawText) as RawTopology;
      const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes.slice(0, 14) : [];
      if (rawNodes.length === 0) {
        return res.status(502).json({
          error: 'Topologi yang dihasilkan tidak memiliki komponen node. Silakan perjelas prompt.'
        });
      }

      const positionedNodes = layoutNodesByLayer(rawNodes);
      const validNodeIds = new Set(positionedNodes.map((n) => n.id));

      const rawEdges = Array.isArray(parsed.edges) ? parsed.edges : [];
      const cleanedEdges = rawEdges
        .filter((e) => validNodeIds.has(e.source) && validNodeIds.has(e.target) && e.source !== e.target)
        .map((e, idx) => ({
          id: e.id || `edge-${idx + 1}`,
          source: e.source,
          target: e.target,
          protocol: e.protocol || 'HTTPS',
          trafficType: VALID_TRAFFIC_TYPES.has(e.trafficType) ? e.trafficType : 'sync',
          label: e.label || e.protocol || 'Traffic'
        }));

      return res.json({
        diagram: {
          id: `arch-ai-${Date.now()}`,
          title: parsed.title || 'Arsitektur Cloud AI',
          summary: parsed.summary || 'Topologi microservices dan database berbasis cloud.',
          cloudProvider,
          scaleTier,
          estimatedMonthlyCostUsd: Math.max(50, Math.round(Number(parsed.estimatedMonthlyCostUsd) || 650)),
          slaTarget: parsed.slaTarget || '99.95% Multi-AZ',
          securityHighlights: Array.isArray(parsed.securityHighlights)
            ? parsed.securityHighlights.slice(0, 5)
            : ['mTLS antar microservice', 'Enkripsi database at-rest AES-256'],
          nodes: positionedNodes,
          edges: cleanedEdges,
          generatedBy: 'gemini-ai',
          updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16)
        }
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil layanan AI.';
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
            ? 429
            : message.includes('API_KEY_INVALID') || message.includes('400')
              ? 400
              : 500;
      return res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Islamicity CloudOps server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
