export type AppealStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CertificateAppeal {
  id: string;
  certificateHash: string;
  certificateNumber: string;
  certType: string;
  applicantId: string;
  applicantName: string;
  reasonCategory: string;
  details: string;
  status: AppealStatus;
  officerRemark?: string;
  createdAt: string;
  updatedAt?: string;
}

const APPEALS_STORAGE_KEY = 'certchain_appeals_v1';

export function getAllAppeals(): CertificateAppeal[] {
  try {
    const raw = localStorage.getItem(APPEALS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CertificateAppeal[]) : [];
  } catch {
    return [];
  }
}

export function getAppealsByApplicant(applicantId: string): CertificateAppeal[] {
  const clean = applicantId.trim().toLowerCase();
  return getAllAppeals().filter((a) => a.applicantId.trim().toLowerCase() === clean);
}

export function submitAppeal(
  input: Omit<CertificateAppeal, 'id' | 'status' | 'createdAt'>
): CertificateAppeal {
  const appeals = getAllAppeals();
  const next: CertificateAppeal = {
    ...input,
    id: `APL-${Date.now().toString().slice(-6)}`,
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
  localStorage.setItem(APPEALS_STORAGE_KEY, JSON.stringify([next, ...appeals]));
  return next;
}

export function resolveAppeal(
  appealId: string,
  status: 'APPROVED' | 'REJECTED',
  officerRemark: string
): CertificateAppeal[] {
  const appeals = getAllAppeals().map((a) =>
    a.id === appealId
      ? { ...a, status, officerRemark, updatedAt: new Date().toISOString() }
      : a
  );
  localStorage.setItem(APPEALS_STORAGE_KEY, JSON.stringify(appeals));
  return appeals;
}
