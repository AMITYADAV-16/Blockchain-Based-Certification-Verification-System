import type { Certificate } from '@/lib/blockchain';
import type { CertificateMedia } from '@/lib/mediaStorage';
import { extractCertificateDetailsWithOCR } from '@/lib/ocrExtractor';

export interface TamperingCheckResult {
  isTampered: boolean;
  summary: string;
  checks: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
  extractedText?: string;
}

async function sha256OfDataUrl(dataUrl: string): Promise<string> {
  const buf = new TextEncoder().encode(dataUrl);
  const hashBuf = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Checks an uploaded suspect document (image or PDF) against the on-chain
 * certificate record and any registered original document in mediaStorage.
 */
export async function detectDocumentTampering(
  file: File,
  fileDataUrl: string,
  onChainCert: Certificate,
  registeredMedia?: CertificateMedia | null,
  onProgress?: (percent: number) => void
): Promise<TamperingCheckResult> {
  const checks: TamperingCheckResult['checks'] = [];
  let isTampered = false;
  let extractedText: string | undefined;

  // 1. Cryptographic file comparison against registered original document (if available)
  if (registeredMedia?.documentDataUrl) {
    const [uploadedDigest, originalDigest] = await Promise.all([
      sha256OfDataUrl(fileDataUrl),
      sha256OfDataUrl(registeredMedia.documentDataUrl)
    ]);
    const fileMatch = uploadedDigest === originalDigest;
    if (!fileMatch) isTampered = true;
    checks.push({
      label: 'Original Document Fingerprint',
      passed: fileMatch,
      detail: fileMatch
        ? 'Uploaded file matches the exact SHA-256 fingerprint of the registered document.'
        : 'Uploaded file differs from the original registered document (possible modification or re-export).'
    });
  } else {
    checks.push({
      label: 'Original Document Fingerprint',
      passed: true,
      detail: 'No original PDF stored locally for byte-level comparison; relying on OCR vs. on-chain field verification.'
    });
  }

  // 2. OCR field consistency check for image files
  if (file.type.startsWith('image/')) {
    const ocr = await extractCertificateDetailsWithOCR(fileDataUrl, onProgress);
    extractedText = ocr.rawText;
    const rawLower = ocr.rawText.toLowerCase();

    const expectedName = (
      onChainCert.certType === 'ACADEMIC'
        ? onChainCert.studentName
        : onChainCert.citizenName
    )
      .trim()
      .toLowerCase();

    // Holder name check (at least first/last token present in OCR text)
    if (expectedName) {
      const nameTokens = expectedName.split(/\s+/).filter((t) => t.length >= 3);
      const nameFound =
        nameTokens.length === 0 || nameTokens.some((tok) => rawLower.includes(tok));
      if (!nameFound) isTampered = true;
      checks.push({
        label: 'Holder Name Consistency',
        passed: nameFound,
        detail: nameFound
          ? `Holder name "${expectedName}" is consistent with the document text.`
          : `Expected holder "${expectedName}" was not found in the uploaded document.`
      });
    }

    // Certificate number check
    if (ocr.certificateNumber) {
      const certNoMatch =
        ocr.certificateNumber.toLowerCase() === onChainCert.certificateNumber.toLowerCase() ||
        rawLower.includes(onChainCert.certificateNumber.toLowerCase());
      if (!certNoMatch) isTampered = true;
      checks.push({
        label: 'Certificate Number Consistency',
        passed: certNoMatch,
        detail: certNoMatch
          ? `Certificate number "${onChainCert.certificateNumber}" matches on-chain record.`
          : `Document shows "${ocr.certificateNumber}", but blockchain record is "${onChainCert.certificateNumber}".`
      });
    }

    // Caste Category / BPL Income consistency
    if (onChainCert.certType === 'CASTE' && ocr.casteCategory) {
      const expectedCat = onChainCert.categoryOrIncome.toLowerCase();
      const extractedCat = ocr.casteCategory.toLowerCase();
      const catMatch =
        expectedCat.includes(extractedCat) || extractedCat.includes(expectedCat);
      if (!catMatch) isTampered = true;
      checks.push({
        label: 'Caste Category Consistency',
        passed: catMatch,
        detail: catMatch
          ? `Category "${onChainCert.categoryOrIncome}" matches blockchain record.`
          : `Tampering alert: document states "${ocr.casteCategory}", but blockchain record is "${onChainCert.categoryOrIncome}".`
      });
    }

    if (onChainCert.certType === 'BPL' && ocr.annualIncome) {
      const onChainDigits = onChainCert.categoryOrIncome.replace(/[^\d]/g, '');
      const incomeMatch = !onChainDigits || onChainDigits === ocr.annualIncome;
      if (!incomeMatch) isTampered = true;
      checks.push({
        label: 'BPL Annual Income Consistency',
        passed: incomeMatch,
        detail: incomeMatch
          ? `Income "${onChainCert.categoryOrIncome}" matches blockchain record.`
          : `Tampering alert: document states income "₹${ocr.annualIncome}", but blockchain record is "${onChainCert.categoryOrIncome}".`
      });
    }
  } else {
    checks.push({
      label: 'OCR Field Inspection',
      passed: true,
      detail: 'PDF uploaded — upload a PNG/JPG image to also run OCR field-by-field text comparison.'
    });
  }

  return {
    isTampered,
    summary: isTampered
      ? 'Tampering or inconsistency detected between the uploaded document and the blockchain record.'
      : 'No tampering detected — uploaded document is consistent with the blockchain record.',
    checks,
    extractedText
  };
}
