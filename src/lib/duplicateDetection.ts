import type { Certificate } from '@/lib/blockchain';

export interface OverlapWarning {
  severity: 'high' | 'medium';
  title: string;
  description: string;
  certificateNumber: string;
  certType: string;
  status: string;
  hash: string;
}

/**
 * Identifies duplicate or potentially overlapping welfare applications
 * across existing on-chain certificates (same Citizen ID, revoked/expired history,
 * or matching citizen name on the same welfare scheme).
 */
export function detectWelfareOverlaps(
  targetType: 'CASTE' | 'BPL',
  citizenId: string,
  citizenName: string,
  allCerts: (Certificate & { hash: string })[],
  citizenCertHashes: string[] = []
): OverlapWarning[] {
  const warnings: OverlapWarning[] = [];
  const seenHashes = new Set<string>();
  const normalizedName = citizenName.trim().toLowerCase().replace(/\s+/g, ' ');
  const normalizedCitizenHashSet = new Set(citizenCertHashes.map((h) => h.toLowerCase()));

  for (const cert of allCerts) {
    const hashLower = cert.hash.toLowerCase();
    const belongsToCitizenId = citizenId.trim() !== '' && normalizedCitizenHashSet.has(hashLower);

    if (belongsToCitizenId) {
      if (cert.certType === targetType && cert.status === 'ACTIVE') {
        seenHashes.add(hashLower);
        warnings.push({
          severity: 'high',
          title: `Active ${targetType} Certificate Already Exists`,
          description: `Citizen ID "${citizenId}" already holds an ACTIVE ${targetType} certificate (${cert.certificateNumber}). Issuing another creates a duplicate benefit record.`,
          certificateNumber: cert.certificateNumber,
          certType: cert.certType,
          status: cert.status,
          hash: cert.hash
        });
      } else if (cert.certType === targetType && cert.status === 'EXPIRED') {
        seenHashes.add(hashLower);
        warnings.push({
          severity: 'medium',
          title: `Expired ${targetType} Record Found — Consider Renewal`,
          description: `Citizen ID "${citizenId}" has an EXPIRED ${targetType} certificate (${cert.certificateNumber}). Use "Renew BPL Certificate" below instead of issuing a duplicate.`,
          certificateNumber: cert.certificateNumber,
          certType: cert.certType,
          status: cert.status,
          hash: cert.hash
        });
      } else if (cert.certType === targetType && cert.status === 'REVOKED') {
        seenHashes.add(hashLower);
        warnings.push({
          severity: 'high',
          title: `Previously Revoked ${targetType} Certificate`,
          description: `Citizen ID "${citizenId}" had a ${targetType} certificate (${cert.certificateNumber}) REVOKED${cert.revocationReason ? `: "${cert.revocationReason}"` : '.'}`,
          certificateNumber: cert.certificateNumber,
          certType: cert.certType,
          status: cert.status,
          hash: cert.hash
        });
      } else if (cert.certType !== targetType && cert.status === 'ACTIVE') {
        seenHashes.add(hashLower);
        warnings.push({
          severity: 'medium',
          title: `Existing Active ${cert.certType} Welfare Record`,
          description: `Citizen ID "${citizenId}" already holds an active ${cert.certType} certificate (${cert.certificateNumber}). Verify cross-scheme eligibility before approving.`,
          certificateNumber: cert.certificateNumber,
          certType: cert.certType,
          status: cert.status,
          hash: cert.hash
        });
      }
    }

    // Check same-name overlap across different IDs for the same welfare category
    const certName = (cert.citizenName || cert.studentName || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    if (
      !seenHashes.has(hashLower) &&
      normalizedName.length >= 3 &&
      certName === normalizedName &&
      cert.certType === targetType
    ) {
      seenHashes.add(hashLower);
      warnings.push({
        severity: 'medium',
        title: `Potential Duplicate Name on ${targetType} Scheme`,
        description: `Another ${targetType} certificate (${cert.certificateNumber}, Status: ${cert.status}) is already registered under the name "${cert.citizenName || cert.studentName}".`,
        certificateNumber: cert.certificateNumber,
        certType: cert.certType,
        status: cert.status,
        hash: cert.hash
      });
    }
  }

  return warnings;
}
