import React, { createContext, useContext, useState, ReactNode } from 'react';

export type LanguageCode = 'en' | 'hi';

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    brandTitle: 'National Certificate Registry',
    brandSubtitle: 'Academic • Caste • BPL Verification Service',
    trustBanner: 'Official Digital Certificate Verification Platform',
    trustTag: 'Tamper-evident Ethereum Blockchain Registry',
    verifiedTrustLayer: 'Verified Trust Layer',
    navHome: 'Home',
    navVerify: 'Verify Certificate',
    navCitizen: 'Citizen / Student Portal',
    navAuthority: 'Authority Portal',
    heroBadge: 'Public Trust & Verification Service',
    heroTitle: 'Verify Academic, Caste, and BPL Certificates',
    heroDesc:
      'A unified, tamper-evident verification registry backed by Ethereum blockchain. Authorized departments issue and manage credentials while institutions verify authenticity and current eligibility in seconds.',
    ctaVerify: 'Verify a Certificate',
    ctaCitizen: 'Citizen / Student Portal',
    ctaAuthority: 'Authority Portal',
    step1Title: '1. Issued by Authority',
    step1Desc: 'Tehsildar, BDO, or University issues your digital certificate on-chain.',
    step2Title: '2. Citizen Digital Locker',
    step2Desc: 'View your Caste, BPL, or Degree certificate and share via QR code.',
    step3Title: '3. Instant Verification & Schemes',
    step3Desc: 'Colleges & welfare departments verify status and match eligible schemes.',
    servicesHeading: 'Services & Portals',
    servicesSub: 'Select the service for your role: verifier, citizen/student, or issuing authority.',
    portalVerifyTitle: 'Verify a Certificate',
    portalVerifyDesc: 'For colleges, employers, and scholarship authorities. Check authenticity, revocation status, and BPL freshness.',
    portalVerifyCta: 'Start verification',
    portalCitizenTitle: 'Citizen / Student Portal',
    portalCitizenDesc: 'Sign in with your Citizen ID or Enrollment Number to view certificates, download PDFs, and share QR codes.',
    portalCitizenCta: 'Sign in to portal',
    portalAuthorityTitle: 'Authority Portal',
    portalAuthorityDesc: 'For authorized issuing officers. Issue Academic, Caste, and BPL certificates, or manage revocations and renewals.',
    portalAuthorityCta: 'Open authority portal',
    schemesHeading: 'Government Welfare Schemes & Scholarships',
    schemesSub: 'Official benefits directory linked to verified BPL, Caste, and Academic credentials.',
    searchSchemesLabel: 'Search Schemes',
    searchSchemesPlaceholder: 'Keyword, ministry, or benefit...',
    filterCertTypeLabel: 'Filter by Certificate Type',
    filterAll: 'All Government Schemes',
    filterBpl: 'BPL Eligibility',
    filterCaste: 'Caste (SC / ST / OBC / EWS)',
    filterAcademic: 'Academic Merit',
    alreadyHaveCertTitle: 'Already have a verified certificate?',
    alreadyHaveCertDesc: 'Sign in to the Citizen / Student Portal to automatically see schemes matched to your active blockchain records.',
    checkMyEligibility: 'Check My Eligibility',
    checkOfficialEligibility: 'Check eligibility',
    showingSchemes: 'Showing',
    ofSchemes: 'of',
    schemesWord: 'schemes',
    resetFilters: 'Reset filters',
    noSchemesFound: 'No schemes match your search criteria. Try clearing the filter.',
    pillarsHeading: 'How Blockchain Verification Protects Records',
    pillarsSub: 'Built for institutional interoperability, transparent audit history, and citizen privacy.',
    pillar1Title: 'Tamper-Proof Blockchain Records',
    pillar1Desc: 'Cryptographic SHA-256 hashes are anchored on Ethereum so forged or altered certificates are detected immediately.',
    pillar2Title: 'Live Revocation & BPL Freshness',
    pillar2Desc: 'Departments can check real-time certificate status—active, revoked with reason, or expired BPL eligibility requiring renewal.',
    pillar3Title: 'Cross-Department Verification',
    pillar3Desc: 'Colleges, scholarship boards, and government offices verify credentials through one common, privacy-preserving layer.',
    verifyTitle: 'Certificate Verification',
    verifySub: 'Verify any Academic Degree, Caste Certificate, or BPL Certificate on the Ethereum blockchain'
  },
  hi: {
    brandTitle: 'राष्ट्रीय प्रमाणपत्र रजिस्ट्री',
    brandSubtitle: 'शैक्षणिक • जाति • बीपीएल सत्यापन सेवा',
    trustBanner: 'आधिकारिक डिजिटल प्रमाणपत्र सत्यापन मंच',
    trustTag: 'एथेरियम ब्लॉकचेन द्वारा सुरक्षित रजिस्ट्री',
    verifiedTrustLayer: 'सत्यापित विश्वास परत',
    navHome: 'होम',
    navVerify: 'प्रमाणपत्र सत्यापित करें',
    navCitizen: 'नागरिक / छात्र पोर्टल',
    navAuthority: 'प्राधिकरण पोर्टल',
    heroBadge: 'लोक विश्वास एवं सत्यापन सेवा',
    heroTitle: 'शैक्षणिक, जाति और बीपीएल प्रमाणपत्र सत्यापित करें',
    heroDesc:
      'एथेरियम ब्लॉकचेन पर आधारित एक सुरक्षित सत्यापन मंच। अधिकृत विभाग प्रमाणपत्र जारी और प्रबंधित करते हैं तथा संस्थान कुछ ही सेकंड में प्रामाणिकता और पात्रता की जांच कर सकते हैं।',
    ctaVerify: 'प्रमाणपत्र सत्यापित करें',
    ctaCitizen: 'नागरिक / छात्र पोर्टल',
    ctaAuthority: 'प्राधिकरण पोर्टल',
    step1Title: '1. प्राधिकरण द्वारा जारी',
    step1Desc: 'तहसीलदार, बीडीओ या विश्वविद्यालय आपका डिजिटल प्रमाणपत्र जारी करता है।',
    step2Title: '2. नागरिक डिजिटल लॉकर',
    step2Desc: 'अपना जाति, बीपीएल या डिग्री प्रमाणपत्र देखें और क्यूआर कोड से साझा करें।',
    step3Title: '3. त्वरित सत्यापन एवं योजनाएं',
    step3Desc: 'कॉलेज व विभाग स्थिति की जांच करें और पात्र सरकारी योजनाएं देखें।',
    servicesHeading: 'सेवाएं और पोर्टल',
    servicesSub: 'अपनी भूमिका चुनें: सत्यापनकर्ता, नागरिक/छात्र, या जारीकर्ता प्राधिकरण।',
    portalVerifyTitle: 'प्रमाणपत्र सत्यापित करें',
    portalVerifyDesc: 'कॉलेजों, नियोक्ताओं और छात्रवृत्ति विभागों के लिए। प्रामाणिकता, निरस्तीकरण और बीपीएल वैधता जांचें।',
    portalVerifyCta: 'सत्यापन शुरू करें',
    portalCitizenTitle: 'नागरिक / छात्र पोर्टल',
    portalCitizenDesc: 'प्रमाणपत्र देखने, पीडीएफ डाउनलोड करने और क्यूआर कोड साझा करने के लिए लॉगिन करें।',
    portalCitizenCta: 'पोर्टल में लॉगिन करें',
    portalAuthorityTitle: 'प्राधिकरण पोर्टल',
    portalAuthorityDesc: 'अधिकृत अधिकारियों के लिए। शैक्षणिक, जाति व बीपीएल प्रमाणपत्र जारी, निरस्त या नवीनीकृत करें।',
    portalAuthorityCta: 'प्राधिकरण पोर्टल खोलें',
    schemesHeading: 'सरकारी कल्याण योजनाएं और छात्रवृत्तियां',
    schemesSub: 'सत्यापित बीपीएल, जाति और शैक्षणिक प्रमाणपत्रों से जुड़ी आधिकारिक योजना निर्देशिका।',
    searchSchemesLabel: 'योजनाएं खोजें',
    searchSchemesPlaceholder: 'नाम, मंत्रालय या लाभ लिखें...',
    filterCertTypeLabel: 'प्रमाणपत्र प्रकार से फ़िल्टर करें',
    filterAll: 'सभी सरकारी योजनाएं',
    filterBpl: 'बीपीएल पात्रता',
    filterCaste: 'जाति (SC / ST / OBC / EWS)',
    filterAcademic: 'शैक्षणिक योग्यता',
    alreadyHaveCertTitle: 'क्या आपके पास सत्यापित प्रमाणपत्र है?',
    alreadyHaveCertDesc: 'अपने सक्रिय ब्लॉकचेन रिकॉर्ड के आधार पर पात्र योजनाएं देखने के लिए नागरिक / छात्र पोर्टल में लॉगिन करें।',
    checkMyEligibility: 'मेरी पात्रता जांचें',
    checkOfficialEligibility: 'पात्रता जांचें',
    showingSchemes: 'दिखा रहा है',
    ofSchemes: 'में से',
    schemesWord: 'योजनाएं',
    resetFilters: 'फ़िल्टर हटाएं',
    noSchemesFound: 'आपकी खोज से कोई योजना नहीं मिली। कृपया फ़िल्टर बदलें।',
    pillarsHeading: 'ब्लॉकचेन सत्यापन रिकॉर्ड की सुरक्षा कैसे करता है',
    pillarsSub: 'अंतर-विभागीय सत्यापन, पारदर्शी ऑडिट इतिहास और नागरिक गोपनीयता के लिए निर्मित।',
    pillar1Title: 'छेड़छाड़-रोधी ब्लॉकचेन रिकॉर्ड',
    pillar1Desc: 'SHA-256 क्रिप्टोग्राफिक हैश एथेरियम पर सुरक्षित रहते हैं जिससे नकली या बदले गए प्रमाणपत्र तुरंत पकड़े जाते हैं।',
    pillar2Title: 'निरस्तीकरण और बीपीएल वैधता जांच',
    pillar2Desc: 'विभाग वास्तविक समय में प्रमाणपत्र की स्थिति—सक्रिय, निरस्त या समाप्त बीपीएल पात्रता—तुरंत देख सकते हैं।',
    pillar3Title: 'अंतर-विभागीय सत्यापन',
    pillar3Desc: 'कॉलेज, छात्रवृत्ति बोर्ड और सरकारी कार्यालय एक साझा और गोपनीयता-सुरक्षित प्रणाली से सत्यापन करते हैं।',
    verifyTitle: 'प्रमाणपत्र सत्यापन',
    verifySub: 'एथेरियम ब्लॉकचेन पर किसी भी शैक्षणिक, जाति या बीपीएल प्रमाणपत्र की जांच करें'
  }
};

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('certchain_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('certchain_lang', lang);
  };

  const t = (key: string) => TRANSLATIONS[language][key] || TRANSLATIONS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
