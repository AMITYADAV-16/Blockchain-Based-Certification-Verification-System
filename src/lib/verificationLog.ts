export interface VerificationLogEntry {
  id: string;
  certificateHash: string;
  certificateNumber: string;
  certType: string;
  outcome: 'VALID' | 'REVOKED' | 'EXPIRED' | 'NOT_FOUND';
  timestamp: string;
}

const LOG_STORAGE_KEY = 'certchain_verification_logs_v1';

export function getVerificationLogs(): VerificationLogEntry[] {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as VerificationLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function logVerificationEvent(
  entry: Omit<VerificationLogEntry, 'id' | 'timestamp'>
): void {
  try {
    const existing = getVerificationLogs();
    const next: VerificationLogEntry = {
      ...entry,
      id: `VER-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString()
    };
    const updated = [next, ...existing].slice(0, 100);
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}
