import type { Certificate } from '@/lib/blockchain';

export interface WelfareScheme {
  id: string;
  name: string;
  nameHi: string;
  ministry: string;
  ministryHi: string;
  benefit: string;
  benefitHi: string;
  eligibilityReason: string;
  eligibilityReasonHi: string;
  categoryTag: string;
  categoryTagHi: string;
  requiredCertificate: 'BPL' | 'CASTE' | 'ACADEMIC';
  officialUrl: string;
}

export const WELFARE_SCHEMES_CATALOG: WelfareScheme[] = [
  {
    id: 'pm-jay',
    name: 'Ayushman Bharat (PM-JAY)',
    nameHi: 'आयुष्मान भारत (पीएम-जेएवाई)',
    ministry: 'Ministry of Health & Family Welfare',
    ministryHi: 'स्वास्थ्य एवं परिवार कल्याण मंत्रालय',
    benefit: '₹5 Lakh annual cashless health insurance per family',
    benefitHi: 'प्रति परिवार ₹5 लाख प्रति वर्ष का कैशलेस स्वास्थ्य बीमा',
    eligibilityReason: 'Requires an active BPL Eligibility Certificate',
    eligibilityReasonHi: 'सक्रिय बीपीएल पात्रता प्रमाणपत्र आवश्यक है',
    categoryTag: 'Healthcare',
    categoryTagHi: 'स्वास्थ्य सेवा',
    requiredCertificate: 'BPL',
    officialUrl: 'https://beneficiary.nha.gov.in/'
  },
  {
    id: 'pmay',
    name: 'Pradhan Mantri Awas Yojana (PMAY)',
    nameHi: 'प्रधानमंत्री आवास योजना (पीएमएवाई)',
    ministry: 'Ministry of Housing & Urban / Rural Affairs',
    ministryHi: 'आवासन एवं शहरी/ग्रामीण कार्य मंत्रालय',
    benefit: 'Subsidized housing assistance for BPL households',
    benefitHi: 'बीपीएल परिवारों के लिए सब्सिडी युक्त आवास सहायता',
    eligibilityReason: 'Requires an active BPL Eligibility Certificate',
    eligibilityReasonHi: 'सक्रिय बीपीएल पात्रता प्रमाणपत्र आवश्यक है',
    categoryTag: 'Housing',
    categoryTagHi: 'आवास',
    requiredCertificate: 'BPL',
    officialUrl: 'https://pmaymis.gov.in/'
  },
  {
    id: 'ujjwala',
    name: 'PM Ujjwala Yojana & AAY Ration',
    nameHi: 'पीएम उज्ज्वला योजना और अंत्योदय राशन',
    ministry: 'Ministry of Consumer Affairs & Petroleum',
    ministryHi: 'उपभोक्ता मामले एवं पेट्रोलियम मंत्रालय',
    benefit: 'Subsidized LPG connection and Priority Household foodgrain ration',
    benefitHi: 'सब्सिडी वाला एलपीजी कनेक्शन और प्राथमिकता खाद्यान्न राशन',
    eligibilityReason: 'Requires an active BPL Eligibility Certificate',
    eligibilityReasonHi: 'सक्रिय बीपीएल पात्रता प्रमाणपत्र आवश्यक है',
    categoryTag: 'Food & Energy',
    categoryTagHi: 'खाद्य एवं ऊर्जा',
    requiredCertificate: 'BPL',
    officialUrl: 'https://www.pmuy.gov.in/eligibility.html'
  },
  {
    id: 'post-matric-scst',
    name: 'Post-Matric Scholarship for SC / ST Students',
    nameHi: 'अनुसूचित जाति / जनजाति पोस्ट-मैट्रिक छात्रवृत्ति',
    ministry: 'Ministry of Social Justice & Empowerment',
    ministryHi: 'सामाजिक न्याय एवं अधिकारिता मंत्रालय',
    benefit: 'Full tuition fee reimbursement + monthly maintenance allowance',
    benefitHi: 'पूर्ण शिक्षण शुल्क प्रतिपूर्ति + मासिक रखरखाव भत्ता',
    eligibilityReason: 'Requires a verified SC or ST Caste Certificate',
    eligibilityReasonHi: 'सत्यापित एससी या एसटी जाति प्रमाणपत्र आवश्यक है',
    categoryTag: 'Education',
    categoryTagHi: 'शिक्षा',
    requiredCertificate: 'CASTE',
    officialUrl: 'https://scholarships.gov.in/'
  },
  {
    id: 'standup-india',
    name: 'Stand-Up India Entrepreneurship Scheme',
    nameHi: 'स्टैंड-अप इंडिया उद्यमिता योजना',
    ministry: 'Ministry of Finance',
    ministryHi: 'वित्त मंत्रालय',
    benefit: 'Bank loans from ₹10 Lakh to ₹1 Crore for greenfield enterprises',
    benefitHi: 'नए उद्यमों के लिए ₹10 लाख से ₹1 करोड़ तक का बैंक ऋण',
    eligibilityReason: 'Requires a verified SC or ST Caste Certificate',
    eligibilityReasonHi: 'सत्यापित एससी या एसटी जाति प्रमाणपत्र आवश्यक है',
    categoryTag: 'Employment',
    categoryTagHi: 'रोजगार',
    requiredCertificate: 'CASTE',
    officialUrl: 'https://www.standupmitra.in/'
  },
  {
    id: 'pm-yasasvi',
    name: 'PM-YASASVI Scholarship Scheme',
    nameHi: 'पीएम-यशस्वी छात्रवृत्ति योजना',
    ministry: 'Ministry of Social Justice & Empowerment',
    ministryHi: 'सामाजिक न्याय एवं अधिकारिता मंत्रालय',
    benefit: 'Pre-matric & post-matric scholarship for OBC / EWS students',
    benefitHi: 'ओबीसी / ईडब्ल्यूएस छात्रों के लिए प्री-मैट्रिक और पोस्ट-मैट्रिक छात्रवृत्ति',
    eligibilityReason: 'Requires a verified OBC or EWS Caste Certificate',
    eligibilityReasonHi: 'सत्यापित ओबीसी या ईडब्ल्यूएस जाति प्रमाणपत्र आवश्यक है',
    categoryTag: 'Education',
    categoryTagHi: 'शिक्षा',
    requiredCertificate: 'CASTE',
    officialUrl: 'https://yet.nta.ac.in/'
  },
  {
    id: 'nsp-merit',
    name: 'National Scholarship Portal (NSP) Merit-cum-Means',
    nameHi: 'राष्ट्रीय छात्रवृत्ति पोर्टल (NSP) मेरिट-कम-मीन्स',
    ministry: 'Ministry of Education',
    ministryHi: 'शिक्षा मंत्रालय',
    benefit: 'Higher education & technical degree scholarship support',
    benefitHi: 'उच्च शिक्षा एवं तकनीकी डिग्री के लिए छात्रवृत्ति सहायता',
    eligibilityReason: 'Requires a verified Academic Degree / Diploma',
    eligibilityReasonHi: 'सत्यापित शैक्षणिक डिग्री / डिप्लोमा आवश्यक है',
    categoryTag: 'Higher Education',
    categoryTagHi: 'उच्च शिक्षा',
    requiredCertificate: 'ACADEMIC',
    officialUrl: 'https://scholarships.gov.in/'
  }
];

/**
 * Recommends relevant Indian Central & State welfare schemes based on
 * the citizen/student's verified active certificates.
 */
export function recommendWelfareSchemes(certificates: Certificate[]): WelfareScheme[] {
  const activeCerts = certificates.filter((c) => c.status === 'ACTIVE');
  if (activeCerts.length === 0) return [];

  const schemes: WelfareScheme[] = [];
  const addedIds = new Set<string>();

  const addById = (id: string, reason: string, reasonHi: string) => {
    const found = WELFARE_SCHEMES_CATALOG.find((s) => s.id === id);
    if (found && !addedIds.has(id)) {
      addedIds.add(id);
      schemes.push({
        ...found,
        eligibilityReason: reason,
        eligibilityReasonHi: reasonHi
      });
    }
  };

  for (const cert of activeCerts) {
    if (cert.certType === 'BPL') {
      addById(
        'pm-jay',
        `Eligible via Active BPL Certificate (${cert.certificateNumber})`,
        `सक्रिय बीपीएल प्रमाणपत्र (${cert.certificateNumber}) के माध्यम से पात्र`
      );
      addById(
        'pmay',
        `Eligible via Active BPL Certificate (${cert.certificateNumber})`,
        `सक्रिय बीपीएल प्रमाणपत्र (${cert.certificateNumber}) के माध्यम से पात्र`
      );
      addById(
        'ujjwala',
        `Eligible via Active BPL Certificate (${cert.certificateNumber})`,
        `सक्रिय बीपीएल प्रमाणपत्र (${cert.certificateNumber}) के माध्यम से पात्र`
      );
    }

    if (cert.certType === 'CASTE') {
      const cat = cert.categoryOrIncome.toUpperCase();
      const reason = `Eligible via Verified ${cert.categoryOrIncome} Certificate`;
      const reasonHi = `सत्यापित ${cert.categoryOrIncome} प्रमाणपत्र के माध्यम से पात्र`;
      if (cat.includes('SC') || cat.includes('ST')) {
        addById('post-matric-scst', reason, reasonHi);
        addById('standup-india', reason, reasonHi);
      } else if (cat.includes('OBC') || cat.includes('EWS')) {
        addById('pm-yasasvi', reason, reasonHi);
      }
    }

    if (cert.certType === 'ACADEMIC') {
      addById(
        'nsp-merit',
        `Verified Academic Record (${cert.course})`,
        `सत्यापित शैक्षणिक रिकॉर्ड (${cert.course})`
      );
    }
  }

  return schemes;
}
