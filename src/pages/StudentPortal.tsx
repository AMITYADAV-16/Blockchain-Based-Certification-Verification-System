import { useRef, useState } from 'react';
import {
  GraduationCap, LogIn, FileCheck, Download, QrCode,
  Eye, LogOut, Loader2, BadgeCheck, Banknote, User,
  AlertCircle, Shield, Calendar, Building2, Mail, Phone, FileText,
  Landmark, MessageSquareWarning
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Navbar } from '@/components/Navbar';
import { useAppContext } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DEFAULT_CONTRACT_ADDRESS, Certificate, GANACHE_RPC_URL, CONTRACT_ABI } from '@/lib/blockchain';
import { getCertificateMedia, CertificateMedia } from '@/lib/mediaStorage';
import { UploadedDocumentDialog } from '@/components/UploadedDocumentDialog';
import { recommendWelfareSchemes } from '@/lib/schemeRecommendations';
import {
  submitAppeal,
  getAppealsByApplicant,
  CertificateAppeal
} from '@/lib/appealsStorage';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ethers } from 'ethers';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CertificatePreview } from '@/components/admin/CertificatePreview';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type PortalMode = 'student' | 'citizen';

interface LoggedInUser {
  id: string;        // enrollmentNumber or citizenId
  name: string;
  mode: PortalMode;
  email?: string;
  mobileNumber?: string;
  department?: string;
  batchYear?: string;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'ACTIVE') return <Badge className="bg-emerald-50 text-emerald-800 border-emerald-300">✓ Active &amp; Valid</Badge>;
  if (status === 'REVOKED') return <Badge className="bg-red-50 text-red-800 border-red-300">✗ Revoked</Badge>;
  if (status === 'EXPIRED') return <Badge className="bg-amber-50 text-amber-800 border-amber-300">⚠ Expired</Badge>;
  return null;
}

function TypeBadge({ certType }: { certType: string }) {
  if (certType === 'ACADEMIC') return <Badge className="bg-blue-50 text-blue-800 border-blue-300 text-xs"><GraduationCap className="h-3 w-3 mr-1" />Academic</Badge>;
  if (certType === 'CASTE') return <Badge className="bg-purple-50 text-purple-800 border-purple-300 text-xs"><BadgeCheck className="h-3 w-3 mr-1" />Caste</Badge>;
  if (certType === 'BPL') return <Badge className="bg-orange-50 text-orange-800 border-orange-300 text-xs"><Banknote className="h-3 w-3 mr-1" />BPL</Badge>;
  return null;
}

export default function StudentPortal() {
  const [mode, setMode] = useState<PortalMode>('student');
  const [idInput, setIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [mediaMap, setMediaMap] = useState<Record<string, CertificateMedia>>({});
  const [certsLoading, setCertsLoading] = useState(false);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [appeals, setAppeals] = useState<CertificateAppeal[]>([]);
  const [appealTargetCert, setAppealTargetCert] = useState<Certificate | null>(null);
  const [appealReason, setAppealReason] = useState('Incorrect Name / Personal Details');
  const [appealDetails, setAppealDetails] = useState('');
  const previewRef = useRef<HTMLDivElement | null>(null);
  const { getCertificateByHash } = useAppContext();
  const { toast } = useToast();

  const getReadOnlyContract = () => {
    const provider = new ethers.providers.JsonRpcProvider(GANACHE_RPC_URL);
    return new ethers.Contract(DEFAULT_CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  };

  const handleLogin = async () => {
    if (!idInput.trim() || !passwordInput.trim()) {
      toast({ title: 'Missing Fields', description: 'Please enter your ID and password.', variant: 'destructive' }); return;
    }
    setLoginLoading(true);
    try {
      const contract = getReadOnlyContract();

      if (mode === 'student') {
        const isValid = await contract.verifyStudentLogin(idInput.trim(), passwordInput.trim());
        if (!isValid) throw new Error('Invalid enrollment number or password.');
        const student = await contract.getStudent(idInput.trim());
        setLoggedInUser({
          id: idInput.trim(),
          name: student.name,
          mode: 'student',
          email: student.email,
          mobileNumber: student.mobileNumber,
          department: student.department,
          batchYear: student.batchYear
        });
      } else {
        const isValid = await contract.verifyCitizenLogin(idInput.trim(), passwordInput.trim());
        if (!isValid) throw new Error('Invalid Citizen ID or password.');
        const citizen = await contract.getCitizen(idInput.trim());
        setLoggedInUser({ id: idInput.trim(), name: citizen.citizenName, mode: 'citizen' });
      }

      toast({ title: 'Login Successful', description: 'Welcome to your dashboard!' });
      setAppeals(getAppealsByApplicant(idInput.trim()));
      await loadCertificates(idInput.trim(), mode);
    } catch (err: any) {
      toast({ title: 'Login Failed', description: err.message, variant: 'destructive' });
    } finally {
      setLoginLoading(false);
    }
  };

  const loadCertificates = async (id: string, currentMode: PortalMode) => {
    setCertsLoading(true);
    try {
      const contract = getReadOnlyContract();
      let hashes: string[] = [];
      if (currentMode === 'student') {
        hashes = await contract.getStudentCertificates(id);
      } else {
        hashes = await contract.getCitizenCertificates(id);
      }

      const certs = await Promise.all(hashes.map(async (hash: string) => {
        const [base, details] = await Promise.all([
          contract.getCertificateBase(hash),
          contract.getCertificateDetails(hash)
        ]);
        const validUntil = details.validUntil.toNumber();
        let status = 'ACTIVE';
        if (details.status === 1) status = 'REVOKED';
        else if (validUntil > 0 && Date.now() / 1000 > validUntil) status = 'EXPIRED';

        return {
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
        } as Certificate;
      }));
      setCertificates(certs);

      const nextMedia: Record<string, CertificateMedia> = {};
      await Promise.all(
        hashes.map(async (hash: string) => {
          const idb = await getCertificateMedia(hash);
          const local = getCertificateByHash(hash);
          const photoDataUrl = idb?.photoDataUrl || local?.studentPhoto;
          const documentDataUrl = idb?.documentDataUrl || local?.certificatePdf;
          if (photoDataUrl || documentDataUrl) {
            nextMedia[hash.toLowerCase()] = {
              certificateHash: hash.toLowerCase(),
              photoDataUrl,
              documentDataUrl,
              documentName: idb?.documentName
            };
          }
        })
      );
      setMediaMap(nextMedia);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setCertsLoading(false);
    }
  };

  const handleLogout = () => {
    setLoggedInUser(null); setCertificates([]); setAppeals([]); setIdInput(''); setPasswordInput(''); setSelectedCert(null);
  };

  const handleSubmitAppeal = () => {
    if (!loggedInUser || !appealTargetCert || !appealDetails.trim()) {
      toast({
        title: 'Missing Details',
        description: 'Please describe why you are challenging this record.',
        variant: 'destructive'
      });
      return;
    }
    submitAppeal({
      certificateHash: appealTargetCert.certificateHash,
      certificateNumber: appealTargetCert.certificateNumber,
      certType: appealTargetCert.certType,
      applicantId: loggedInUser.id,
      applicantName: loggedInUser.name,
      reasonCategory: appealReason,
      details: appealDetails.trim()
    });
    setAppeals(getAppealsByApplicant(loggedInUser.id));
    setAppealTargetCert(null);
    setAppealDetails('');
    toast({
      title: 'Appeal Submitted',
      description: 'Your appeal has been sent to the issuing authority for review.'
    });
  };

  const handleDownloadPdf = async (cert: Certificate) => {
    setSelectedCert(cert);
    setDownloadingPdf(true);
    setTimeout(async () => {
      try {
        if (!previewRef.current) { setDownloadingPdf(false); return; }
        const canvas = await html2canvas(previewRef.current, { scale: 2 });
        const img = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        pdf.addImage(img, 'PNG', 0, 0, 210, 297);
        const name = (cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName) || 'certificate';
        pdf.save(`${name.replace(/\s+/g, '_')}_${cert.certificateNumber}.pdf`);
        toast({ title: 'Downloaded!', description: 'Certificate PDF saved.' });
      } catch (err: any) {
        toast({ title: 'Download Failed', description: err.message, variant: 'destructive' });
      } finally {
        setDownloadingPdf(false);
      }
    }, 400);
  };

  const verifyUrl = (hash: string) => `${window.location.origin}/verify?hash=${hash}`;

  const handleCopyVerifyLink = async (hash: string) => {
    const url = verifyUrl(hash);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('textarea');
        el.value = url;
        el.style.position = 'fixed';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.focus();
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      toast({ title: 'Link Copied', description: 'Verification link copied to clipboard.' });
    } catch {
      toast({ title: 'Copy Failed', description: url, variant: 'destructive' });
    }
  };

  // ============ LOGIN PAGE ============
  if (!loggedInUser) {
    return (
      <div className="min-h-screen bg-[#f6f5f2] flex flex-col">
        <Navbar />

        <div className="container flex-1 flex items-center justify-center py-14 px-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden">
            {/* Solid Heritage Navy Header */}
            <div className="bg-[#1b365d] border-b-4 border-[#c59b27] px-6 py-4 text-center">
              <h1 className="text-xl font-bold text-white tracking-wide">
                Registered User
              </h1>
            </div>

            {/* Card Body */}
            <div className="px-8 py-7 space-y-5">
              <p className="text-center text-sm text-slate-600 leading-relaxed">
                Have an account? Log in now to view your certificates, download PDFs, or manage an appeal.
              </p>

              {/* Student / Citizen Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 rounded-md bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('student');
                    setIdInput('');
                    setPasswordInput('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'student'
                      ? 'bg-white text-[#1b365d] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('citizen');
                    setIdInput('');
                    setPasswordInput('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'citizen'
                      ? 'bg-white text-[#1b365d] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Citizen
                </button>
              </div>

              {/* Inputs */}
              <div className="space-y-3">
                <Input
                  placeholder={mode === 'student' ? 'Enrollment Number' : 'Citizen ID / Aadhaar'}
                  value={idInput}
                  onChange={(e) => setIdInput(e.target.value)}
                  className="h-11 rounded-md border-slate-300 focus-visible:ring-2 focus-visible:ring-[#60a5fa] focus-visible:border-[#60a5fa]"
                />
                <Input
                  type="password"
                  placeholder="Password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  className="h-11 rounded-md border-slate-300 focus-visible:ring-2 focus-visible:ring-[#60a5fa] focus-visible:border-[#60a5fa]"
                />
              </div>

              {/* Centered Outlined Log in Button */}
              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLogin}
                  disabled={loginLoading}
                  className="h-10 px-8 rounded-md border-[#1b365d] text-[#1b365d] hover:bg-[#1b365d] hover:text-white font-semibold transition-colors"
                >
                  {loginLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Logging in...
                    </span>
                  ) : (
                    'Log in'
                  )}
                </Button>
              </div>

              {/* Footer Link */}
              <div className="border-t border-slate-200 pt-4 text-center">
                <button
                  type="button"
                  onClick={() =>
                    toast({
                      title: 'Password Assistance',
                      description: 'Contact your issuing Authority (College / Tehsildar / BDO) to reset your portal password.'
                    })
                  }
                  className="text-sm font-medium text-[#1b365d] hover:underline"
                >
                  Forgotten your password?
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============ DASHBOARD ============
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container py-8 max-w-4xl mx-auto">

        {/* Hidden certificate preview for PDF */}
        {selectedCert && (
          <div className="fixed -top-[9999px] -left-[9999px]">
            <div ref={previewRef}>
              <CertificatePreview
                studentName={selectedCert.certType === 'ACADEMIC' ? selectedCert.studentName : selectedCert.citizenName}
                course={selectedCert.certType === 'ACADEMIC' ? selectedCert.course : selectedCert.categoryOrIncome}
                institution={selectedCert.certType === 'ACADEMIC' ? selectedCert.institution : selectedCert.issuingAuthority}
                issueDate={new Date(selectedCert.issueDate * 1000).toISOString()}
                certificateNumber={selectedCert.certificateNumber}
                certificateHash={selectedCert.certificateHash}
                certType={selectedCert.certType}
                validUntil={selectedCert.validUntil}
                status={selectedCert.status}
                revocationReason={selectedCert.revocationReason}
                issuerAddress={selectedCert.issuerAddress}
                photoUrl={mediaMap[selectedCert.certificateHash.toLowerCase()]?.photoDataUrl}
              />
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              {loggedInUser.mode === 'student' ? <GraduationCap className="h-8 w-8 text-primary" /> : <User className="h-8 w-8 text-primary" />}
              My Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">Welcome, <span className="font-semibold text-foreground">{loggedInUser.name}</span></p>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              {loggedInUser.mode === 'student' ? 'Enrollment' : 'Citizen ID'}: {loggedInUser.id}
            </p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="gap-2 self-start"><LogOut className="h-4 w-4" />Logout</Button>
        </div>

        {/* Profile Section */}
        {(() => {
          const profilePhoto = Object.values(mediaMap).find((m) => m.photoDataUrl)?.photoDataUrl;
          const uploadedDocsCount = certificates.filter(
            (c) => mediaMap[c.certificateHash.toLowerCase()]?.documentDataUrl
          ).length;

          return (
            <Card className="glass-card border-border/50 mb-8">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt={loggedInUser.name}
                      className="h-24 w-20 rounded-xl border-2 border-primary/40 object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="flex h-24 w-20 items-center justify-center rounded-xl border border-border bg-primary/10 flex-shrink-0">
                      {loggedInUser.mode === 'student' ? (
                        <GraduationCap className="h-10 w-10 text-primary" />
                      ) : (
                        <User className="h-10 w-10 text-primary" />
                      )}
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-2xl font-bold">{loggedInUser.name}</h2>
                      <Badge className="bg-primary/15 text-primary border-primary/30">
                        {loggedInUser.mode === 'student' ? 'Student Profile' : 'Citizen Profile'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      {loggedInUser.mode === 'student' ? 'Enrollment No' : 'Citizen ID'}: {loggedInUser.id}
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                      {loggedInUser.department && (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {loggedInUser.department} {loggedInUser.batchYear ? `(${loggedInUser.batchYear})` : ''}
                        </span>
                      )}
                      {loggedInUser.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          {loggedInUser.email}
                        </span>
                      )}
                      {loggedInUser.mobileNumber && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          {loggedInUser.mobileNumber}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-primary">
                        <FileText className="h-3.5 w-3.5" />
                        {uploadedDocsCount} Uploaded Original PDF{uploadedDocsCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* Summary cards */}
        {certificates.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { label: 'Total', value: certificates.length, color: 'text-primary' },
              { label: 'Active', value: certificates.filter(c => c.status === 'ACTIVE').length, color: 'text-green-400' },
              { label: 'Expired/Revoked', value: certificates.filter(c => c.status !== 'ACTIVE').length, color: 'text-red-400' },
            ].map((s, i) => (
              <Card key={i} className="glass-card border-border/50 text-center p-4">
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </Card>
            ))}
          </div>
        )}

        {/* Certificates List */}
        <div>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-primary" />My Certificates
            <Button variant="ghost" size="sm" onClick={() => loadCertificates(loggedInUser.id, loggedInUser.mode)} className="ml-auto">Refresh</Button>
          </h2>

          {certsLoading ? (
            <div className="text-center py-16 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />Loading certificates...</div>
          ) : certificates.length === 0 ? (
            <Card className="glass-card border-border/50">
              <CardContent className="py-16 text-center text-muted-foreground">
                <FileCheck className="h-12 w-12 mx-auto mb-4 opacity-30" />
                No certificates found. Contact your institution or government authority.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {certificates.map((cert, i) => {
                const certMedia = mediaMap[cert.certificateHash.toLowerCase()];
                return (
                <Card key={i} className="glass-card border-border/50">
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row gap-6">
                      {certMedia?.photoDataUrl && (
                        <img
                          src={certMedia.photoDataUrl}
                          alt={cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName}
                          className="h-28 w-24 rounded-lg border object-cover flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 space-y-3">
                        {/* Type + Status */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <TypeBadge certType={cert.certType} />
                          <StatusBadge status={cert.status} />
                        </div>

                        {/* Name & Cert No */}
                        <div>
                          <div className="font-bold text-lg">{cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName}</div>
                          <div className="text-xs font-mono text-muted-foreground">{cert.certificateNumber}</div>
                        </div>

                        {/* Details */}
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          {cert.certType === 'ACADEMIC' && (<>
                            <div className="flex items-center gap-1 text-muted-foreground"><GraduationCap className="h-3 w-3" />{cert.course}</div>
                            <div className="flex items-center gap-1 text-muted-foreground"><Building2 className="h-3 w-3" />{cert.institution}</div>
                          </>)}
                          {cert.certType === 'CASTE' && (<>
                            <div className="flex items-center gap-1 text-muted-foreground"><BadgeCheck className="h-3 w-3" />Category: {cert.categoryOrIncome}</div>
                            <div className="flex items-center gap-1 text-muted-foreground"><Building2 className="h-3 w-3" />{cert.issuingAuthority}</div>
                          </>)}
                          {cert.certType === 'BPL' && (<>
                            <div className="flex items-center gap-1 text-muted-foreground"><Banknote className="h-3 w-3" />{cert.categoryOrIncome}</div>
                            <div className="flex items-center gap-1 text-muted-foreground"><Calendar className="h-3 w-3" />Valid until: {cert.validUntil ? new Date(cert.validUntil * 1000).toLocaleDateString('en-IN') : 'Lifetime'}</div>
                          </>)}
                          <div className="flex items-center gap-1 text-muted-foreground"><Calendar className="h-3 w-3" />Issued: {new Date(cert.issueDate * 1000).toLocaleDateString('en-IN')}</div>
                        </div>

                        {cert.status === 'REVOKED' && cert.revocationReason && (
                          <div className="flex items-center gap-2 text-sm text-red-400 rounded-lg bg-red-500/10 p-2">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />Revoked: {cert.revocationReason}
                          </div>
                        )}
                        {cert.status === 'EXPIRED' && (
                          <div className="flex items-center gap-2 text-sm text-yellow-400 rounded-lg bg-yellow-500/10 p-2">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />This BPL certificate has expired. Contact the issuing authority for renewal.
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 items-stretch min-w-[160px]">
                        {/* QR Code */}
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-2"><QrCode className="h-4 w-4" />Show QR Code</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-sm text-center">
                            <DialogHeader><DialogTitle>Verification QR Code</DialogTitle></DialogHeader>
                            <div className="flex flex-col items-center gap-4 py-4">
                              <QRCodeSVG value={verifyUrl(cert.certificateHash)} size={200} level="H" />
                              <p className="text-xs text-muted-foreground">Scan this QR code to verify the certificate authenticity</p>
                              <div className="text-xs font-mono bg-muted px-2 py-1 rounded break-all">{cert.certificateHash.slice(0, 20)}...</div>
                              <Button size="sm" variant="outline" onClick={() => handleCopyVerifyLink(cert.certificateHash)}>Copy Verify Link</Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        {/* View Preview */}
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-2" onClick={() => setSelectedCert(cert)}><Eye className="h-4 w-4" />Preview</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader><DialogTitle>Certificate Preview</DialogTitle></DialogHeader>
                            <CertificatePreview
                              studentName={cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName}
                              course={cert.certType === 'ACADEMIC' ? cert.course : cert.categoryOrIncome}
                              institution={cert.certType === 'ACADEMIC' ? cert.institution : cert.issuingAuthority}
                              issueDate={new Date(cert.issueDate * 1000).toISOString()}
                              certificateNumber={cert.certificateNumber}
                              certificateHash={cert.certificateHash}
                              certType={cert.certType}
                              validUntil={cert.validUntil}
                              status={cert.status}
                              revocationReason={cert.revocationReason}
                              issuerAddress={cert.issuerAddress}
                              photoUrl={certMedia?.photoDataUrl}
                            />
                          </DialogContent>
                        </Dialog>

                        {/* View Actual Uploaded Certificate PDF */}
                        {certMedia?.documentDataUrl && (
                          <UploadedDocumentDialog
                            documentDataUrl={certMedia.documentDataUrl}
                            documentName={certMedia.documentName}
                            certificateNumber={cert.certificateNumber}
                            triggerLabel="View Uploaded PDF"
                          />
                        )}

                        {/* Download PDF */}
                        <Button size="sm" disabled={downloadingPdf} onClick={() => handleDownloadPdf(cert)} className="gap-2">
                          {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                          Download PDF
                        </Button>

                        {/* Challenge / Appeal Record */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAppealTargetCert(cert)}
                          className="gap-1.5 text-xs text-[#d4351c] hover:text-[#d4351c] hover:bg-red-50"
                        >
                          <MessageSquareWarning className="h-3.5 w-3.5" />
                          Appeal / Challenge
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Appeal Dialog */}
        <Dialog open={!!appealTargetCert} onOpenChange={(open) => !open && setAppealTargetCert(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-[#112e51]">
                <MessageSquareWarning className="h-5 w-5 text-[#d4351c]" />
                Challenge / File Appeal
              </DialogTitle>
            </DialogHeader>
            {appealTargetCert && (
              <div className="space-y-4">
                <div className="rounded bg-muted p-3 text-xs">
                  <div className="font-semibold">Certificate: {appealTargetCert.certificateNumber}</div>
                  <div className="text-muted-foreground">Type: {appealTargetCert.certType} • Status: {appealTargetCert.status}</div>
                </div>
                <div className="space-y-2">
                  <Label>Appeal Category</Label>
                  <Select value={appealReason} onValueChange={setAppealReason}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Incorrect Name / Personal Details">Incorrect Name / Personal Details</SelectItem>
                      <SelectItem value="Wrong Caste / Income Category">Wrong Caste / Income Category</SelectItem>
                      <SelectItem value="Unfair Revocation">Unfair Revocation</SelectItem>
                      <SelectItem value="BPL Renewal / Freshness Delay">BPL Renewal / Freshness Delay</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Explanation &amp; Supporting Details *</Label>
                  <textarea
                    rows={4}
                    value={appealDetails}
                    onChange={(e) => setAppealDetails(e.target.value)}
                    placeholder="Explain what is incorrect on this certificate or why it should be reconsidered..."
                    className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <Button onClick={handleSubmitAppeal} className="w-full bg-[#005ea2] hover:bg-[#1a4480] text-white">
                  Submit Official Appeal
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Welfare Scheme Recommendations */}
        {(() => {
          const schemes = recommendWelfareSchemes(certificates);
          if (schemes.length === 0) return null;
          return (
            <div className="mt-10">
              <h2 className="text-xl font-bold text-[#112e51] mb-4 flex items-center gap-2">
                <Landmark className="h-5 w-5 text-[#00703c]" />
                Recommended Government Welfare Schemes
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {schemes.map((s) => (
                  <Card key={s.id} className="glass-card border-border border-l-4 border-l-[#00703c]">
                    <CardContent className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#112e51]">{s.name}</span>
                        <Badge className="bg-emerald-50 text-emerald-800 border-emerald-300 text-[10px]">
                          {s.categoryTag}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{s.ministry}</p>
                      <p className="text-xs text-[#1b1b1b] font-medium">{s.benefit}</p>
                      <p className="text-[11px] text-[#00703c] font-semibold">{s.eligibilityReason}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })()}

        {/* My Appeals Status */}
        {appeals.length > 0 && (
          <div className="mt-10">
            <h2 className="text-xl font-bold text-[#112e51] mb-4 flex items-center gap-2">
              <MessageSquareWarning className="h-5 w-5 text-[#005ea2]" />
              My Appeals ({appeals.length})
            </h2>
            <div className="space-y-3">
              {appeals.map((a) => (
                <Card key={a.id} className="glass-card border-border">
                  <CardContent className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold">{a.id} • {a.certificateNumber}</span>
                      <Badge
                        className={
                          a.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : a.status === 'REJECTED'
                            ? 'bg-red-50 text-red-800 border-red-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }
                      >
                        {a.status}
                      </Badge>
                    </div>
                    <div className="text-sm font-semibold text-[#112e51]">{a.reasonCategory}</div>
                    <div className="text-xs text-muted-foreground">{a.details}</div>
                    {a.officerRemark && (
                      <div className="mt-1 rounded bg-muted p-2 text-xs">
                        <strong>Officer Remark:</strong> {a.officerRemark}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
