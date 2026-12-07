import { useState, useRef, useEffect } from 'react';
import {
  CheckCircle, Search, Upload, XCircle, User, Loader2,
  Eye, Download, AlertCircle, BadgeCheck, Banknote, GraduationCap,
  Calendar, Building2, Shield, Clock, ShieldAlert, FileSearch, QrCode
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DEFAULT_CONTRACT_ADDRESS, Certificate, GANACHE_RPC_URL, CONTRACT_ABI } from '@/lib/blockchain';
import { getCertificateMedia, CertificateMedia, readFileAsDataUrl } from '@/lib/mediaStorage';
import { UploadedDocumentDialog } from '@/components/UploadedDocumentDialog';
import { detectDocumentTampering, TamperingCheckResult } from '@/lib/tamperingDetection';
import { logVerificationEvent } from '@/lib/verificationLog';
import { useLanguage } from '@/contexts/LanguageContext';
import { ethers } from 'ethers';
import { Badge } from '@/components/ui/badge';
import { CertificatePreview } from '@/components/admin/CertificatePreview';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useLocation } from 'react-router-dom';

interface VerificationResult {
  isValid: boolean;
  certificate?: Certificate;
  bplFresh?: boolean;
  verifiedOnBlockchain: boolean;
  media?: CertificateMedia | null;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'ACTIVE')
    return <Badge className="bg-emerald-50 text-emerald-800 border-emerald-300 text-sm px-3 py-1"><CheckCircle className="h-4 w-4 mr-1" />Active &amp; Valid</Badge>;
  if (status === 'REVOKED')
    return <Badge className="bg-red-50 text-red-800 border-red-300 text-sm px-3 py-1"><XCircle className="h-4 w-4 mr-1" />Revoked</Badge>;
  if (status === 'EXPIRED')
    return <Badge className="bg-amber-50 text-amber-800 border-amber-300 text-sm px-3 py-1"><Clock className="h-4 w-4 mr-1" />Expired</Badge>;
  return null;
}

function TypeBadge({ certType }: { certType: string }) {
  if (certType === 'ACADEMIC')
    return <Badge className="bg-blue-50 text-blue-800 border-blue-300"><GraduationCap className="h-3 w-3 mr-1" />Academic Degree</Badge>;
  if (certType === 'CASTE')
    return <Badge className="bg-purple-50 text-purple-800 border-purple-300"><BadgeCheck className="h-3 w-3 mr-1" />Caste Certificate</Badge>;
  if (certType === 'BPL')
    return <Badge className="bg-orange-50 text-orange-800 border-orange-300"><Banknote className="h-3 w-3 mr-1" />BPL Certificate</Badge>;
  return null;
}

export default function VerifyCertificate() {
  const [searchHash, setSearchHash] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [tamperChecking, setTamperChecking] = useState(false);
  const [tamperProgress, setTamperProgress] = useState(0);
  const [tamperResult, setTamperResult] = useState<TamperingCheckResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tamperInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { getCertificateByHash } = useAppContext();
  const { t } = useLanguage();
  const { toast } = useToast();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hash = params.get('hash');
    if (hash) {
      setSearchHash(hash);
      handleVerify(hash);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getContract = () => {
    const provider = new ethers.providers.JsonRpcProvider(GANACHE_RPC_URL);
    return new ethers.Contract(DEFAULT_CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  };

  const handleVerify = async (hashToVerify?: string) => {
    const hash = (hashToVerify || searchHash).trim();
    if (!hash) {
      toast({ title: 'Missing Hash', description: 'Please enter a certificate hash.', variant: 'destructive' });
      return;
    }
    setIsVerifying(true);
    setResult(null);
    setTamperResult(null);
    try {
      const contract = getContract();

      let base: any;
      let details: any;
      try {
        [base, details] = await Promise.all([
          contract.getCertificateBase(hash),
          contract.getCertificateDetails(hash)
        ]);
      } catch {
        base = null;
      }

      // Contract either reverted or returned an empty struct for an unknown hash
      if (!base || !base.certificateNumber) {
        logVerificationEvent({
          certificateHash: hash,
          certificateNumber: 'Unknown',
          certType: 'UNKNOWN',
          outcome: 'NOT_FOUND'
        });
        setResult({ isValid: false, verifiedOnBlockchain: true });
        return;
      }

      const validUntil = details.validUntil.toNumber();
      let status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' = 'ACTIVE';
      if (details.status === 1) status = 'REVOKED';
      else if (validUntil > 0 && Date.now() / 1000 > validUntil) status = 'EXPIRED';

      const cert: Certificate = {
        certificateNumber: base.certificateNumber,
        certType: base.certType === 0 ? 'ACADEMIC' : base.certType === 1 ? 'CASTE' : 'BPL',
        studentName: base.studentName,
        enrollmentNumber: base.enrollmentNumber,
        course: base.course,
        institution: base.institution,
        issueYear: base.issueYear.toNumber(),
        citizenName: details.citizenName,
        citizenIdHash: '',
        categoryOrIncome: details.categoryOrIncome,
        issuingAuthority: details.issuingAuthority,
        validUntil,
        issueDate: details.issueDate.toNumber(),
        certificateHash: hash,
        ipfsHash: '',
        issuerAddress: details.issuerAddress,
        status,
        revocationReason: details.revocationReason
      };

      const bplFresh = cert.certType === 'BPL'
        ? (validUntil === 0 || Date.now() / 1000 <= validUntil)
        : undefined;

      const idbMedia = await getCertificateMedia(hash);
      const localCert = getCertificateByHash(hash);
      const media: CertificateMedia | null =
        idbMedia || localCert?.studentPhoto || localCert?.certificatePdf
          ? {
            certificateHash: hash.toLowerCase(),
            photoDataUrl: idbMedia?.photoDataUrl || localCert?.studentPhoto,
            documentDataUrl: idbMedia?.documentDataUrl || localCert?.certificatePdf,
            documentName: idbMedia?.documentName
          }
          : null;

      logVerificationEvent({
        certificateHash: hash,
        certificateNumber: cert.certificateNumber,
        certType: cert.certType,
        outcome: status === 'ACTIVE' ? 'VALID' : status === 'REVOKED' ? 'REVOKED' : 'EXPIRED'
      });

      setResult({ isValid: status === 'ACTIVE', certificate: cert, bplFresh, verifiedOnBlockchain: true, media });
    } catch (err: any) {
      toast({ title: 'Verification Error', description: err.message, variant: 'destructive' });
      setResult({ isValid: false, verifiedOnBlockchain: false });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const scanner = new Html5Qrcode('qr-reader-hidden');
      const decodedText = await scanner.scanFile(file, false);
      await scanner.clear();

      let extractedHash = decodedText.trim();
      if (extractedHash.includes('hash=')) {
        const url = new URL(extractedHash.startsWith('http') ? extractedHash : `http://localhost${extractedHash}`);
        extractedHash = url.searchParams.get('hash') || extractedHash;
      }

      setSearchHash(extractedHash);
      toast({ title: 'QR Code Scanned', description: 'Verifying certificate on blockchain...' });
      await handleVerify(extractedHash);
    } catch {
      toast({
        title: 'Could Not Read QR Code',
        description: 'Please upload a clear QR code image or paste the 0x... hash manually.',
        variant: 'destructive'
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadPdf = async () => {
    if (!result?.certificate || !previewRef.current) return;
    setDownloadingPdf(true);
    try {
      const canvas = await html2canvas(previewRef.current, { scale: 2 });
      const img = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(img, 'PNG', 0, 0, 210, 297);
      const c = result.certificate;
      const name = (c.certType === 'ACADEMIC' ? c.studentName : c.citizenName) || 'certificate';
      pdf.save(`verified_${name.replace(/\s+/g, '_')}.pdf`);
      toast({ title: 'Downloaded!', description: 'Verified certificate PDF saved.' });
    } catch (err: any) {
      toast({ title: 'Download Failed', description: err.message, variant: 'destructive' });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleTamperFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !result?.certificate) return;
    setTamperChecking(true);
    setTamperProgress(0);
    setTamperResult(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const report = await detectDocumentTampering(
        file,
        dataUrl,
        result.certificate,
        result.media,
        setTamperProgress
      );
      setTamperResult(report);
    } catch (err: any) {
      toast({
        title: 'Tampering Check Failed',
        description: err.message || 'Could not inspect document.',
        variant: 'destructive'
      });
    } finally {
      setTamperChecking(false);
      setTamperProgress(0);
      e.target.value = '';
    }
  };

  const cert = result?.certificate;
  const displayName = cert ? (cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName) : '';

  const previewProps = cert
    ? {
      studentName: displayName,
      course: cert.certType === 'ACADEMIC' ? cert.course : cert.categoryOrIncome,
      institution: cert.certType === 'ACADEMIC' ? cert.institution : cert.issuingAuthority,
      issueDate: new Date(cert.issueDate * 1000).toISOString(),
      certificateNumber: cert.certificateNumber,
      certificateHash: cert.certificateHash,
      certType: cert.certType,
      validUntil: cert.validUntil,
      status: cert.status,
      revocationReason: cert.revocationReason,
      issuerAddress: cert.issuerAddress,
      photoUrl: result?.media?.photoDataUrl
    }
    : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Civic Header Banner */}
      <section className="bg-[#1b365d] text-white border-b-4 border-[#c59b27] py-10">
        <div className="container max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded bg-[#122643] border border-[#c59b27]/50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#ffbe2e] mb-3">
            <Shield className="h-3.5 w-3.5" />
            <span>Public Verification Service</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">{t('verifyTitle')}</h1>
          <p className="text-slate-200 mt-1 text-sm sm:text-base">{t('verifySub')}</p>
        </div>
      </section>

      {/* Off-screen preview used only for PDF export */}
      {previewProps && (
        <div className="fixed -top-[9999px] -left-[9999px]">
          <div ref={previewRef}>
            <CertificatePreview {...previewProps} />
          </div>
        </div>
      )}

      <div className="container max-w-4xl mx-auto py-10">
        <div id="qr-reader-hidden" className="hidden" />

        {/* Search + QR upload */}
        <Card className="gov-panel mb-8">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-[#1b365d] flex items-center gap-2">
              <QrCode className="h-5 w-5 text-[#c59b27]" />
              Verify by Certificate Hash or QR Code
            </CardTitle>
            <CardDescription>
              Paste the 0x... blockchain certificate hash or upload a QR code image to verify authenticity,
              revocation status, and BPL freshness.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="Paste certificate hash (0x...)"
                value={searchHash}
                onChange={e => setSearchHash(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleVerify()}
                className="font-mono h-11"
              />
              <Button
                onClick={() => handleVerify()}
                disabled={isVerifying}
                className="gap-2 shrink-0 h-11 px-6 bg-[#00703c] hover:bg-[#005a30] text-white font-semibold"
              >
                {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Verify Certificate
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground uppercase font-semibold">or scan QR image</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleQrUpload} />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl border-2 border-dashed border-[#1b365d]/35 bg-[#f7f9fc] p-6 text-center transition-colors hover:border-[#1b365d] hover:bg-[#eef2f6]"
            >
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#1b365d]/10 text-[#1b365d]">
                <Upload className="h-6 w-6" />
              </div>
              <div className="text-sm font-bold text-[#1b365d]">Click to Upload Certificate QR Code Image</div>
              <div className="text-xs text-muted-foreground mt-1">
                Supports PNG, JPG, or WEBP — decodes the QR and verifies automatically
              </div>
            </button>
          </CardContent>
        </Card>

        {/* Result */}
        {result && (
          <div className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
            {/* Overall verdict (always shown, including "not found") */}
            <Card className={`border-0 shadow-sm text-white ${result.isValid ? 'bg-[#00703c]' : 'bg-[#d4351c]'}`}>
              <CardContent className="py-6 flex items-center gap-4">
                {result.isValid ? (
                  <CheckCircle className="h-12 w-12 text-white flex-shrink-0" />
                ) : (
                  <XCircle className="h-12 w-12 text-white flex-shrink-0" />
                )}
                <div>
                  <div className="text-xl font-bold text-white">
                    {result.isValid ? 'Certificate is Authentic & Valid' : 'Certificate is NOT Valid'}
                  </div>
                  <div className="text-sm text-white/90 mt-1">
                    {result.verifiedOnBlockchain ? 'Checked against the Ethereum blockchain registry' : 'Blockchain verification failed'}
                    {!cert && result.verifiedOnBlockchain && ' — certificate hash not found in blockchain records.'}
                  </div>
                </div>
              </CardContent>
            </Card>

            {cert && (
              <Card className="glass-card border-border/50">
                <CardHeader>
                  <div className="flex items-center gap-3 flex-wrap">
                    <TypeBadge certType={cert.certType} />
                    <StatusBadge status={cert.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Holder photo + summary + QR */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-border/50 bg-muted/20 p-4">
                    {result.media?.photoDataUrl ? (
                      <img
                        src={result.media.photoDataUrl}
                        alt={displayName}
                        className="h-28 w-24 rounded-lg border-2 border-primary/40 object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="flex h-24 w-20 items-center justify-center rounded-lg border border-border bg-muted/40 flex-shrink-0">
                        <User className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <div className="space-y-1 flex-1">
                      <div className="text-xs text-muted-foreground uppercase tracking-wide">
                        {cert.certType === 'ACADEMIC' ? 'Student Photo & Identity' : 'Applicant Photo & Identity'}
                      </div>
                      <div className="font-bold text-2xl">{displayName}</div>
                      <div className="font-mono text-sm text-muted-foreground">{cert.certificateNumber}</div>
                      {!result.media?.photoDataUrl && (
                        <div className="text-xs text-muted-foreground">No photo uploaded for this record</div>
                      )}
                    </div>
                    <div className="flex flex-col items-center rounded-lg border bg-white p-2 flex-shrink-0">
                      <QRCodeSVG value={`${window.location.origin}/verify?hash=${cert.certificateHash}`} size={76} level="M" />
                      <span className="mt-1 text-[10px] font-semibold text-muted-foreground">Verified QR</span>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Left column */}
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wide">Certificate Holder</div>
                        <div className="font-bold text-xl">{displayName}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wide">Certificate Number</div>
                        <div className="font-mono text-sm">{cert.certificateNumber}</div>
                      </div>

                      {cert.certType === 'ACADEMIC' && (<>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Course / Program</div>
                          <div className="font-semibold flex items-center gap-1"><GraduationCap className="h-4 w-4 text-blue-700" />{cert.course}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Institution</div>
                          <div className="flex items-center gap-1"><Building2 className="h-4 w-4 text-muted-foreground" />{cert.institution}</div>
                        </div>
                      </>)}

                      {cert.certType === 'CASTE' && (<>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Category</div>
                          <div className="font-bold text-purple-700 flex items-center gap-1"><BadgeCheck className="h-4 w-4" />{cert.categoryOrIncome}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Issuing Authority</div>
                          <div className="flex items-center gap-1"><Building2 className="h-4 w-4 text-muted-foreground" />{cert.issuingAuthority}</div>
                        </div>
                        <div className="rounded-lg bg-purple-50 border border-purple-200 p-3 text-sm text-purple-800">
                          <Shield className="h-4 w-4 inline mr-2" />Government-issued lifetime caste certificate.
                        </div>
                      </>)}

                      {cert.certType === 'BPL' && (<>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Income Status</div>
                          <div className="font-bold text-orange-700 flex items-center gap-1"><Banknote className="h-4 w-4" />{cert.categoryOrIncome}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Issuing Authority</div>
                          <div className="flex items-center gap-1"><Building2 className="h-4 w-4 text-muted-foreground" />{cert.issuingAuthority}</div>
                        </div>
                        <div className={`rounded-lg border p-3 text-sm ${result.bplFresh ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                          {result.bplFresh ? (
                            <>
                              <CheckCircle className="h-4 w-4 inline mr-2" />
                              BPL eligibility is current
                              {cert.validUntil > 0 && <> — valid until {new Date(cert.validUntil * 1000).toLocaleDateString('en-IN')}</>}.
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-4 w-4 inline mr-2" />
                              BPL certificate has expired. Contact the issuing authority for annual re-verification and renewal.
                            </>
                          )}
                        </div>
                      </>)}
                    </div>

                    {/* Right column */}
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wide">Date of Issue</div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {new Date(cert.issueDate * 1000).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                      </div>
                      {cert.certType !== 'CASTE' && cert.validUntil > 0 && (
                        <div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">Valid Until</div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            {new Date(cert.validUntil * 1000).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wide">Issuer Wallet</div>
                        <div className="font-mono text-xs text-muted-foreground break-all">{cert.issuerAddress}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wide">Blockchain Hash</div>
                        <div className="font-mono text-xs text-muted-foreground break-all">{cert.certificateHash}</div>
                      </div>
                      {cert.status === 'REVOKED' && cert.revocationReason && (
                        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                          <XCircle className="h-4 w-4 inline mr-2" />Revoked: {cert.revocationReason}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-3 pt-2 border-t border-border/50 flex-wrap">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="gap-2"><Eye className="h-4 w-4" />Preview Certificate</Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader><DialogTitle>Certificate Preview</DialogTitle></DialogHeader>
                        {previewProps && <CertificatePreview {...previewProps} />}
                      </DialogContent>
                    </Dialog>
                    {result.media?.documentDataUrl && (
                      <UploadedDocumentDialog
                        documentDataUrl={result.media.documentDataUrl}
                        documentName={result.media.documentName}
                        certificateNumber={cert.certificateNumber}
                        triggerLabel="View Uploaded PDF"
                        size="default"
                      />
                    )}
                    <Button onClick={handleDownloadPdf} disabled={downloadingPdf} className="gap-2">
                      {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      Download PDF
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      onClick={() => {
                        navigator.clipboard.writeText(cert.certificateHash);
                        toast({ title: 'Copied', description: 'Certificate hash copied to clipboard.' });
                      }}
                    >
                      Copy Hash
                    </Button>
                  </div>

                  {/* Document tampering detection */}
                  <div className="rounded border border-[#cfd5dc] bg-[#f8fafc] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-[#112e51] flex items-center gap-2">
                          <FileSearch className="h-4 w-4 text-[#005ea2]" />
                          Document Tampering Detection
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Upload an applicant&apos;s certificate image or PDF to check for altered text, mismatched fields, or modified files.
                        </p>
                      </div>
                      <input
                        ref={tamperInputRef}
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={handleTamperFileUpload}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={tamperChecking}
                        onClick={() => tamperInputRef.current?.click()}
                        className="gap-2 shrink-0 border-[#005ea2] text-[#005ea2] hover:bg-[#005ea2] hover:text-white"
                      >
                        {tamperChecking ? (
                          <><Loader2 className="h-4 w-4 animate-spin" />Scanning ({tamperProgress}%)</>
                        ) : (
                          <><ShieldAlert className="h-4 w-4" />Check Document for Tampering</>
                        )}
                      </Button>
                    </div>

                    {tamperResult && (
                      <div
                        className={`rounded border-l-4 p-3 space-y-2 ${tamperResult.isTampered
                          ? 'border-l-[#d4351c] bg-red-50 border border-red-200'
                          : 'border-l-[#00703c] bg-emerald-50 border border-emerald-200'}`}
                      >
                        <div
                          className={`text-sm font-bold flex items-center gap-2 ${tamperResult.isTampered ? 'text-[#d4351c]' : 'text-[#00703c]'}`}
                        >
                          {tamperResult.isTampered ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                          {tamperResult.summary}
                        </div>
                        <div className="space-y-1.5">
                          {tamperResult.checks.map((chk, idx) => (
                            <div key={idx} className="text-xs bg-white rounded border p-2 flex items-start gap-2">
                              {chk.passed ? (
                                <CheckCircle className="h-3.5 w-3.5 text-[#00703c] mt-0.5 flex-shrink-0" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-[#d4351c] mt-0.5 flex-shrink-0" />
                              )}
                              <div>
                                <span className="font-semibold text-[#112e51]">{chk.label}: </span>
                                <span className="text-[#454d58]">{chk.detail}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Info section (only before a search) */}
        {!result && (
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: GraduationCap, color: 'text-[#005ea2]', title: 'Academic Degrees', desc: 'Verify university degrees and diplomas.' },
              { icon: BadgeCheck, color: 'text-purple-700', title: 'Caste Certificates', desc: 'Verify SC/ST/OBC/EWS government certificates.' },
              { icon: Banknote, color: 'text-orange-700', title: 'BPL Certificates', desc: 'Verify BPL eligibility and check freshness.' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <Card key={i} className="glass-card border-border text-center p-6">
                  <Icon className={`h-8 w-8 mx-auto mb-2 ${item.color}`} />
                  <div className="font-semibold mb-1 text-[#112e51]">{item.title}</div>
                  <div className="text-sm text-muted-foreground">{item.desc}</div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}