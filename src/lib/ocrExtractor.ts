import Tesseract from 'tesseract.js';

export interface ExtractedCertificateFields {
  rawText: string;
  citizenName?: string;
  citizenId?: string;
  casteCategory?: string;
  annualIncome?: string;
  issuingAuthority?: string;
  certificateNumber?: string;
}

/**
 * Runs client-side OCR on a certificate image data URL / file and extracts
 * structured Indian Caste / BPL / Academic certificate fields.
 */
export async function extractCertificateDetailsWithOCR(
  imageSource: string | File,
  onProgress?: (percent: number) => void
): Promise<ExtractedCertificateFields> {
  const result = await Tesseract.recognize(imageSource, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    }
  });

  const rawText = (result.data?.text || '').trim();
  return parseCertificateText(rawText);
}

export function parseCertificateText(rawText: string): ExtractedCertificateFields {
  const clean = rawText.replace(/\r/g, '');
  const lines = clean
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Citizen Name
  let citizenName: string | undefined;
  const nameMatch =
    clean.match(/(?:Beneficiary\s*Name|Citizen\s*Name|Holder\s*Name|Student\s*Name|Applicant\s*Name|Head\s*of\s*Family|Name)\s*[:;\-.]?\s*([A-Za-z][A-Za-z\s.]{2,45})/i) ||
    clean.match(/(?:certify\s+that|certified\s+that)\s+(?:the\s+household\s+of\s+)?(?:Shri|Smt\.?|Kum\.?|Kumari|Mr\.?|Ms\.?)?\s*([A-Za-z][A-Za-z\s.]{2,40}?)(?=\s*(?:,|son\s+of|daughter\s+of|wife\s+of|S\/o|D\/o|W\/o|resident|belongs|is\s+enrolled|has\s+been|\n))/i) ||
    clean.match(/(?:Shri|Smt\.?|Kum\.?|Kumari)\s+([A-Za-z][A-Za-z\s.]{2,40})/);
  if (nameMatch?.[1]) {
    citizenName = nameMatch[1].split('\n')[0].replace(/\s+/g, ' ').trim();
  } else {
    // Fallback: look for an ALL-CAPS 2-3 word person name line (common on Indian certificates)
    const capsLine = lines.find(
      (l) =>
        /^[A-Z]{2,}(?:\s+[A-Z.]{1,}){1,3}$/.test(l) &&
        !/CERTIFICATE|GOVERNMENT|INDIA|AUTHORITY|ACHIEVEMENT|BELOW\s+POVERTY|CASTE|VERIFIED|BLOCKCHAIN/.test(l)
    );
    if (capsLine) citizenName = capsLine;
  }

  // 2. Citizen ID / Aadhaar / Ration Card / Cert ID
  let citizenId: string | undefined;
  const idMatch =
    clean.match(/(?:Citizen\s*ID|Aadhaar(?:\s*No\.?)?|ID\s*No\.?|Ration\s*Card(?:\s*No\.?)?)\s*[:-]\s*([A-Za-z0-9-]{4,24})/i) ||
    clean.match(/\b([X\d]{4}[-\s]?[X\d]{4}[-\s]?\d{4})\b/i) ||
    clean.match(/\b(\d{12})\b/);
  if (idMatch?.[1]) {
    citizenId = idMatch[1].trim().replace(/\s+/g, '-');
  }

  // 3. Caste Category
  let casteCategory: string | undefined;
  if (/OBC\s*\(?\s*Non[-\s]?Creamy\s*Layer\s*\)?|Other\s+Backward\s+Class/i.test(clean)) {
    casteCategory = 'OBC (Non-Creamy Layer)';
  } else if (/OBC\s*\(?\s*Creamy\s*Layer\s*\)?/i.test(clean)) {
    casteCategory = 'OBC (Creamy Layer)';
  } else if (/\bScheduled\s+Caste\b|\bSC\b/i.test(clean)) {
    casteCategory = 'SC';
  } else if (/\bScheduled\s+Tribe\b|\bST\b/i.test(clean)) {
    casteCategory = 'ST';
  } else if (/\bEconomically\s+Weaker\b|\bEWS\b/i.test(clean)) {
    casteCategory = 'EWS';
  } else if (/\bOBC\b/i.test(clean)) {
    casteCategory = 'OBC (Non-Creamy Layer)';
  } else if (/\bGeneral\b/i.test(clean)) {
    casteCategory = 'General';
  }

  // 4. Annual Income (numeric)
  let annualIncome: string | undefined;
  const incomeMatch =
    clean.match(/(?:Annual\s*(?:Family\s*)?Income|Income)\s*[:-]?\s*(?:of\s*)?(?:Rs\.?|INR|₹)?\s*([\d,]{3,10})/i) ||
    clean.match(/(?:₹|Rs\.?|INR)\s*([\d,]{3,10})/i);
  if (incomeMatch?.[1]) {
    annualIncome = incomeMatch[1].replace(/,/g, '');
  }

  // 5. Issuing Authority
  let issuingAuthority: string | undefined;
  const authMatch =
    clean.match(/(?:Verified\s*By|Issued\s*By|Issuing\s*Authority)\s*[:;\-.]?\s*([^\n]{3,60})/i) ||
    clean.match(
      /(Office\s+of\s+(?:the\s+)?[^\n.;]{3,55}|(?:Naib\s+)?T[ae]h[ae]?sildar[^\n.;]{0,40}|Block\s+Development\s+Office[^\n.;]{0,40}|District\s+Magistrate[^\n.;]{0,40}|Sub[-\s]?Divisional\s+(?:Magistrate|Officer)[^\n.;]{0,40}|Revenue\s+Officer[^\n.;]{0,40}|Collector[^\n.;]{0,40}|Gram\s+Panchayat[^\n.;]{0,40})/i
    );
  if (authMatch?.[1]) {
    issuingAuthority = authMatch[1].replace(/\s+/g, ' ').trim();
  }

  // 6. Certificate Number
  let certificateNumber: string | undefined;
  const certNoMatch = clean.match(
    /(?:Certificate\s*No\.?|Cert\s*No\.?|BPL\s*No\.?|Case\s*No\.?|Sr\.?\s*No\.?)\s*[:#-]?\s*([A-Z0-9/-]{5,30})/i
  );
  if (certNoMatch?.[1]) {
    certificateNumber = certNoMatch[1].trim();
  }

  return {
    rawText,
    citizenName,
    citizenId,
    casteCategory,
    annualIncome,
    issuingAuthority,
    certificateNumber
  };
}
