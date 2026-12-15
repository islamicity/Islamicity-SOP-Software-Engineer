import { BankApiEndpoint, BankingSyncEvent, FinancialTransaction } from '../types';
import { generateSimpleHash } from '../utils/exportUtils';

export const initialBankEndpoints: BankApiEndpoint[] = [
  {
    id: 'bank-bsi',
    bankName: 'Bank Syariah Indonesia (BSI)',
    bankCode: '451',
    protocol: 'SNAP BI Open API v2.4',
    status: 'connected',
    latencyMs: 38,
    lastSyncTime: 'Baru saja',
    endpointUrl: 'https://api.bankbsi.co.id/openapi/v1.0/transfer-va',
    successRate: 99.98,
    activeAccounts: ['9888-0812-3456-7890 (VA Kas Masjid)', '7123-4567-8901 (Rekening Giro DKM)']
  },
  {
    id: 'bank-muamalat',
    bankName: 'Bank Muamalat Indonesia',
    bankCode: '147',
    protocol: 'ISO 20022 REST',
    status: 'connected',
    latencyMs: 46,
    lastSyncTime: '1 menit yang lalu',
    endpointUrl: 'https://openbanking.bankmuamalat.co.id/api/v2/transactions',
    successRate: 99.92,
    activeAccounts: ['3010-0987-6543 (Infaq Operasional)', '3010-1122-3344 (Dana Zakat Mal)']
  },
  {
    id: 'bank-bca-syariah',
    bankName: 'BCA Syariah',
    bankCode: '536',
    protocol: 'SNAP BI Open API v2.4',
    status: 'connected',
    latencyMs: 32,
    lastSyncTime: '3 menit yang lalu',
    endpointUrl: 'https://api.bcasyariah.co.id/snap/v1.0/qr-payment',
    successRate: 99.95,
    activeAccounts: ['8800-1234-5678 (QRIS Dinamis Masjid)']
  },
  {
    id: 'bank-mega-syariah',
    bankName: 'Bank Mega Syariah',
    bankCode: '506',
    protocol: 'mTLS Webhook Gateway',
    status: 'connected',
    latencyMs: 58,
    lastSyncTime: '5 menit yang lalu',
    endpointUrl: 'https://gateway.megasyariah.co.id/webhook/v1/inbound',
    successRate: 99.85,
    activeAccounts: ['1000-8877-6655 (Wakaf Produktif)']
  }
];

export const initialSyncEvents: BankingSyncEvent[] = [
  {
    id: 'EVT-SNAP-9901',
    timestamp: '2026-10-08 06:48:12',
    bankName: 'Bank Syariah Indonesia (BSI)',
    eventType: 'INBOUND_VA_PAYMENT',
    amount: 1000000,
    referenceNo: 'BSI-REF-88912384',
    accountNo: '9888-0812-3456-7890',
    customerName: 'Hj. Fatimah Zahra',
    status: 'SUCCESS',
    signatureVerified: true
  },
  {
    id: 'EVT-SNAP-9902',
    timestamp: '2026-10-08 06:12:45',
    bankName: 'BCA Syariah',
    eventType: 'QRIS_SETTLEMENT',
    amount: 350000,
    referenceNo: 'BCAS-QRIS-109283',
    accountNo: '8800-1234-5678',
    customerName: 'Jamaah Subuh Barokah',
    status: 'SUCCESS',
    signatureVerified: true
  },
  {
    id: 'EVT-SNAP-9903',
    timestamp: '2026-10-08 05:30:10',
    bankName: 'Bank Muamalat Indonesia',
    eventType: 'MUTATION_RECONCILE',
    amount: 500000,
    referenceNo: 'BMI-REC-441209',
    accountNo: '3010-0987-6543',
    customerName: 'H. Ridwan Kamiludin',
    status: 'SUCCESS',
    signatureVerified: true
  }
];

export function generateMockBankTransaction(
  endpoint: BankApiEndpoint,
  donorName: string,
  amount: number,
  category: 'Infaq Jumat' | 'Sedekah Subuh' | 'Zakat Mal' | 'Iuran Bulanan',
  lastTransactionHash: string
): { transaction: FinancialTransaction; event: BankingSyncEvent } {
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const refNo = `SNAP-${endpoint.bankCode}-${Date.now().toString().slice(-8)}`;
  const txnId = `TXN-BANK-${Date.now().toString().slice(-6)}`;
  const prevHash = lastTransactionHash || '0000000000000000000000000000000000000000000000000000000000000000';
  const newHash = generateSimpleHash(`${prevHash}${amount}${refNo}${timestamp}`);

  const paymentMethodMap: { [key: string]: FinancialTransaction['paymentMethod'] } = {
    '451': 'BSI Virtual Account',
    '147': 'Bank Muamalat',
    '536': 'BCA Syariah',
    '506': 'BSI Virtual Account'
  };

  const transaction: FinancialTransaction = {
    id: txnId,
    date: timestamp,
    type: 'Pemasukan',
    category: category,
    amount: amount,
    donorName: donorName,
    description: `Sinkronisasi Real-Time ${endpoint.bankName} (${refNo})`,
    paymentMethod: paymentMethodMap[endpoint.bankCode] || 'BSI Virtual Account',
    status: 'Berhasil',
    previousHash: prevHash,
    hash: newHash,
    encryptedSignature: `SNAP-HMAC-SHA512-${Date.now().toString(16)}`
  };

  const event: BankingSyncEvent = {
    id: `EVT-${Date.now().toString().slice(-6)}`,
    timestamp: timestamp,
    bankName: endpoint.bankName,
    eventType: category === 'Iuran Bulanan' ? 'INBOUND_VA_PAYMENT' : 'QRIS_SETTLEMENT',
    amount: amount,
    referenceNo: refNo,
    accountNo: endpoint.activeAccounts[0]?.split(' ')[0] || '9888-0812-3456-7890',
    customerName: donorName,
    status: 'SUCCESS',
    signatureVerified: true
  };

  return { transaction, event };
}
