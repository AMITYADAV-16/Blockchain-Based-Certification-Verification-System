import { useEffect, useState } from 'react';
import {
  Shield, Wallet, AlertCircle, CheckCircle2, FileCheck,
  List, LogOut, RefreshCw, Link as LinkIcon, Copy, Users,
  FileText, BadgeCheck, Banknote, XCircle, RotateCcw, Search, Eye,
  Sparkles, AlertTriangle, Loader2, MessageSquareWarning
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Navbar } from '@/components/Navbar';
import { useBlockchain } from '@/contexts/BlockchainContext';
import { useAppContext } from '@/contexts/AppContext';
import { useToast } from '@/hooks/use-toast';
import { IssueCertificate } from '@/components/admin/IssueCertificate';
import { ViewAllRecords } from '@/components/admin/ViewAllRecords';
import { CertificatePreview } from '@/components/admin/CertificatePreview';
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard';
import { UploadedDocumentDialog } from '@/components/UploadedDocumentDialog';
import { DEFAULT_CONTRACT_ADDRESS, ADMIN_WALLET_ADDRESS, generateCertificateHash, Certificate } from '@/lib/blockchain';
import {
  saveCertificateMedia,
  getCertificateMedia,
  readFileAsDataUrl,
  CertificateMedia
} from '@/lib/mediaStorage';
import { extractCertificateDetailsWithOCR } from '@/lib/ocrExtractor';
import { detectWelfareOverlaps, OverlapWarning } from '@/lib/duplicateDetection';
import { getAllAppeals, resolveAppeal, CertificateAppeal } from '@/lib/appealsStorage';
import { getVerificationLogs, VerificationLogEntry } from '@/lib/verificationLog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';

type AdminSection = 'dashboard' | 'academic' | 'caste' | 'bpl' | 'records' | 'appeals';

const CASTE_CATEGORIES = ['SC', 'ST', 'OBC (Non-Creamy Layer)', 'OBC (Creamy Layer)', 'EWS', 'General'];
const BPL_VALIDITY_OPTIONS = [
  { label: '1 Year', months: 12 },
  { label: '2 Years', months: 24 },
  { label: '3 Years', months: 36 },
];

function statusBadge(status: string) {
  if (status === 'ACTIVE') return <Badge className="bg-emerald-50 text-emerald-800 border-emerald-300">Active</Badge>;
  if (status === 'REVOKED') return <Badge className="bg-red-50 text-red-800 border-red-300">Revoked</Badge>;
  if (status === 'EXPIRED') return <Badge className="bg-amber-50 text-amber-800 border-amber-300">Expired</Badge>;
  return null;
}

function typeBadge(certType: string) {
  if (certType === 'ACADEMIC') return <Badge className="bg-blue-50 text-blue-800 border-blue-300">Academic</Badge>;
  if (certType === 'CASTE') return <Badge className="bg-purple-50 text-purple-800 border-purple-300">Caste</Badge>;
  if (certType === 'BPL') return <Badge className="bg-orange-50 text-orange-800 border-orange-300">BPL</Badge>;
  return null;
}

export default function AdminPortal() {
  const [contractAddress, setContractAddress] = useState(DEFAULT_CONTRACT_ADDRESS);
  const [section, setSection] = useState<AdminSection>('dashboard');

  // Caste form state
  const [casteForm, setCasteForm] = useState({
    citizenName: '', citizenId: '', category: '', issuingAuthority: '', password: ''
  });
  const [castePhoto, setCastePhoto] = useState('');
  const [castePdf, setCastePdf] = useState('');
  const [castePdfName, setCastePdfName] = useState('');
  const [casteLoading, setCasteLoading] = useState(false);
  const [casteOverlaps, setCasteOverlaps] = useState<OverlapWarning[]>([]);
  const [casteOverlapAck, setCasteOverlapAck] = useState(false);

  // BPL form state
  const [bplForm, setBplForm] = useState({
    citizenName: '', citizenId: '', annualIncome: '', issuingAuthority: '', validityMonths: '12', password: ''
  });
  const [bplPhoto, setBplPhoto] = useState('');
  const [bplPdf, setBplPdf] = useState('');
  const [bplPdfName, setBplPdfName] = useState('');
  const [bplLoading, setBplLoading] = useState(false);
  const [bplOverlaps, setBplOverlaps] = useState<OverlapWarning[]>([]);
  const [bplOverlapAck, setBplOverlapAck] = useState(false);

  // OCR extraction state
  const [ocrLoadingTarget, setOcrLoadingTarget] = useState<'CASTE' | 'BPL' | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrRawText, setOcrRawText] = useState<{ target: 'CASTE' | 'BPL'; text: string } | null>(null);

  // Appeals & Verification Analytics
  const [appeals, setAppeals] = useState<CertificateAppeal[]>(() => getAllAppeals());
  const [appealRemarks, setAppealRemarks] = useState<Record<string, string>>({});
  const [verificationLogs, setVerificationLogs] = useState<VerificationLogEntry[]>(() =>
    getVerificationLogs()
  );

  // Records
  const [allCerts, setAllCerts] = useState<(Certificate & { hash: string })[]>([]);
  const [mediaMap, setMediaMap] = useState<Record<string, CertificateMedia>>({});
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  // Revoke / Renew
  const [revokeHash, setRevokeHash] = useState('');
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [renewHash, setRenewHash] = useState('');
  const [renewMonths, setRenewMonths] = useState('12');
  const [renewLoading, setRenewLoading] = useState(false);

  const { isConnected, walletAddress, contractAddress: connectedContract, isAdmin, isLoading, error, connectWallet, initContract, disconnect, service } = useBlockchain();
  const { addCertificate } = useAppContext();
  const { toast } = useToast();

  const handleConnect = async () => {
    try {
      await connectWallet();
      toast({ title: 'Wallet Connected', description: 'MetaMask wallet connected!' });
    } catch (err: any) {
      toast({ title: 'Connection Failed', description: err.message, variant: 'destructive' });
    }
  };

  const handleInitContract = async () => {
    if (!contractAddress.trim()) return;
    try {
      await initContract(contractAddress.trim());
      toast({ title: 'Contract Connected', description: 'Smart contract initialized!' });
    } catch (err: any) {
      toast({ title: 'Contract Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDisconnect = () => { setSection('dashboard'); disconnect(); };

  const loadAllCertificates = async () => {
    if (!connectedContract || !isAdmin) return;
    setRecordsLoading(true);
    try {
      const hashes = await service.getAllCertificateHashes();
      const certs = await Promise.all(hashes.map(async (hash: string) => {
        const c = await service.getCertificate(hash);
        return { ...c, hash };
      }));
      setAllCerts(certs);

      const mediaEntries = await Promise.all(
        hashes.map(async (hash: string) => [hash.toLowerCase(), await getCertificateMedia(hash)] as const)
      );
      const nextMap: Record<string, CertificateMedia> = {};
      for (const [k, m] of mediaEntries) {
        if (m) nextMap[k] = m;
      }
      setMediaMap(nextMap);
    } catch (err: any) {
      toast({ title: 'Load Failed', description: err.message, variant: 'destructive' });
    } finally {
      setRecordsLoading(false);
    }
  };

  useEffect(() => {
    if (connectedContract && isAdmin) loadAllCertificates();
  }, [connectedContract, isAdmin]);

  // ---- Shared Duplicate & Welfare Overlap Detector ----
  const runOverlapCheck = async (
    targetType: 'CASTE' | 'BPL',
    citizenId: string,
    citizenName: string
  ) => {
    let citizenHashes: string[] = [];
    if (connectedContract && citizenId.trim()) {
      try {
        citizenHashes = await service.getCitizenCertificates(citizenId.trim());
      } catch {
        citizenHashes = [];
      }
    }
    const warnings = detectWelfareOverlaps(
      targetType,
      citizenId,
      citizenName,
      allCerts,
      citizenHashes
    );
    if (targetType === 'CASTE') {
      setCasteOverlaps(warnings);
      setCasteOverlapAck(false);
    } else {
      setBplOverlaps(warnings);
      setBplOverlapAck(false);
    }
    return warnings;
  };

  useEffect(() => {
    if (!connectedContract) return;
    const t = setTimeout(() => {
      if (casteForm.citizenId.trim() || casteForm.citizenName.trim().length >= 3) {
        runOverlapCheck('CASTE', casteForm.citizenId, casteForm.citizenName);
      } else {
        setCasteOverlaps([]);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [casteForm.citizenId, casteForm.citizenName, allCerts, connectedContract]);

  useEffect(() => {
    if (!connectedContract) return;
    const t = setTimeout(() => {
      if (bplForm.citizenId.trim() || bplForm.citizenName.trim().length >= 3) {
        runOverlapCheck('BPL', bplForm.citizenId, bplForm.citizenName);
      } else {
        setBplOverlaps([]);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [bplForm.citizenId, bplForm.citizenName, allCerts, connectedContract]);

  // ---- Shared AI OCR Document Extraction ----
  const handleOcrExtraction = async (target: 'CASTE' | 'BPL', file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Image Required for OCR',
        description: 'Please upload a scanned certificate image (PNG, JPG, WEBP) for AI OCR extraction.',
        variant: 'destructive'
      });
      return;
    }
    setOcrLoadingTarget(target);
    setOcrProgress(0);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const extracted = await extractCertificateDetailsWithOCR(dataUrl, setOcrProgress);
      setOcrRawText({ target, text: extracted.rawText });

      if (target === 'CASTE') {
        setCasteForm((prev) => ({
          ...prev,
          citizenName: extracted.citizenName || prev.citizenName,
          citizenId: extracted.citizenId || prev.citizenId,
          category: extracted.casteCategory || prev.category,
          issuingAuthority: extracted.issuingAuthority || prev.issuingAuthority
        }));
      } else {
        setBplForm((prev) => ({
          ...prev,
          citizenName: extracted.citizenName || prev.citizenName,
          citizenId: extracted.citizenId || prev.citizenId,
          annualIncome: extracted.annualIncome || prev.annualIncome,
          issuingAuthority: extracted.issuingAuthority || prev.issuingAuthority
        }));
      }

      const filled: string[] = [];
      if (extracted.citizenName) filled.push('Name');
      if (extracted.citizenId) filled.push('Citizen ID');
      if (target === 'CASTE' && extracted.casteCategory) filled.push('Category');
      if (target === 'BPL' && extracted.annualIncome) filled.push('Income');
      if (extracted.issuingAuthority) filled.push('Authority');

      toast({
        title: 'OCR Extraction Complete',
        description:
          filled.length > 0
            ? `Auto-filled: ${filled.join(', ')}. Please review before issuing.`
            : 'Text extracted below, but no labeled fields matched. You can copy from the extracted text.'
      });
    } catch (err: any) {
      toast({
        title: 'OCR Extraction Failed',
        description: err.message || 'Could not extract text from image.',
        variant: 'destructive'
      });
    } finally {
      setOcrLoadingTarget(null);
      setOcrProgress(0);
    }
  };

  // ---- Caste Issuance ----
  const handleIssueCaste = async () => {
    const { citizenName, citizenId, category, issuingAuthority, password } = casteForm;
    if (!citizenName || !citizenId || !category || !issuingAuthority || !password) {
      toast({ title: 'Missing Fields', description: 'Please fill all required fields.', variant: 'destructive' }); return;
    }
    const hasHighOverlap = casteOverlaps.some((w) => w.severity === 'high');
    if (hasHighOverlap && !casteOverlapAck) {
      toast({
        title: 'Duplicate Welfare Application Blocked',
        description: 'Acknowledge the duplicate/overlap warning before proceeding.',
        variant: 'destructive'
      });
      return;
    }
    setCasteLoading(true);
    try {
      // Register citizen if not registered
      try {
        const existing = await service.getCitizen(citizenId);
        if (!existing.isRegistered) {
          const regTx = await service.registerCitizen(citizenId, citizenName, password);
          await regTx.wait();
        }
      } catch { }

      // Hash citizen ID for privacy
      const cidHashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(citizenId));
      const cidHash = '0x' + Array.from(new Uint8Array(cidHashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');

      const certHash = await generateCertificateHash({ citizenName, citizenId, category, type: 'CASTE' });
      const certNumber = `CAST-${Date.now().toString().slice(-8)}`;

      const tx = await service.issueCasteCertificate(certHash, certNumber, citizenName, cidHash, citizenId, category, issuingAuthority);
      const receipt = await tx.wait();
      await saveCertificateMedia({
        certificateHash: certHash,
        photoDataUrl: castePhoto || undefined,
        documentDataUrl: castePdf || undefined,
        documentName: castePdfName || undefined
      });
      addCertificate({
        certificateHash: certHash,
        certificateNumber: certNumber,
        transactionHash: receipt.transactionHash,
        studentName: citizenName,
        enrollmentNumber: citizenId,
        course: category,
        institution: issuingAuthority,
        issueYear: new Date().getFullYear(),
        issueDate: new Date().toISOString(),
        studentPhoto: castePhoto || undefined,
        certificatePdf: castePdf || undefined
      });
      toast({ title: 'Caste Certificate Issued!', description: `Certificate No: ${certNumber}` });
      setCasteForm({ citizenName: '', citizenId: '', category: '', issuingAuthority: '', password: '' });
      setCastePhoto(''); setCastePdf(''); setCastePdfName('');
      loadAllCertificates();
    } catch (err: any) {
      toast({ title: 'Issuance Failed', description: err.message, variant: 'destructive' });
    } finally {
      setCasteLoading(false);
    }
  };

  // ---- BPL Issuance ----
  const handleIssueBPL = async () => {
    const { citizenName, citizenId, annualIncome, issuingAuthority, validityMonths, password } = bplForm;
    if (!citizenName || !citizenId || !annualIncome || !issuingAuthority || !password) {
      toast({ title: 'Missing Fields', description: 'Please fill all required fields.', variant: 'destructive' }); return;
    }
    const hasHighOverlap = bplOverlaps.some((w) => w.severity === 'high');
    if (hasHighOverlap && !bplOverlapAck) {
      toast({
        title: 'Duplicate Welfare Application Blocked',
        description: 'Acknowledge the duplicate/overlap warning before proceeding.',
        variant: 'destructive'
      });
      return;
    }
    setBplLoading(true);
    try {
      try {
        const existing = await service.getCitizen(citizenId);
        if (!existing.isRegistered) {
          const regTx = await service.registerCitizen(citizenId, citizenName, password);
          await regTx.wait();
        }
      } catch { }

      const cidHashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(citizenId));
      const cidHash = '0x' + Array.from(new Uint8Array(cidHashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');

      const certHash = await generateCertificateHash({ citizenName, citizenId, annualIncome, type: 'BPL' });
      const certNumber = `BPL-${Date.now().toString().slice(-8)}`;
      const months = parseInt(validityMonths);
      const validUntil = Math.floor(Date.now() / 1000) + months * 30 * 24 * 60 * 60;

      const tx = await service.issueBPLCertificate(certHash, certNumber, citizenName, cidHash, citizenId, `Annual Income: Rs ${annualIncome}`, issuingAuthority, validUntil);
      const receipt = await tx.wait();
      await saveCertificateMedia({
        certificateHash: certHash,
        photoDataUrl: bplPhoto || undefined,
        documentDataUrl: bplPdf || undefined,
        documentName: bplPdfName || undefined
      });
      addCertificate({
        certificateHash: certHash,
        certificateNumber: certNumber,
        transactionHash: receipt.transactionHash,
        studentName: citizenName,
        enrollmentNumber: citizenId,
        course: `Annual Income: Rs ${annualIncome}`,
        institution: issuingAuthority,
        issueYear: new Date().getFullYear(),
        issueDate: new Date().toISOString(),
        studentPhoto: bplPhoto || undefined,
        certificatePdf: bplPdf || undefined
      });
      toast({ title: 'BPL Certificate Issued!', description: `Certificate No: ${certNumber}` });
      setBplForm({ citizenName: '', citizenId: '', annualIncome: '', issuingAuthority: '', validityMonths: '12', password: '' });
      setBplPhoto(''); setBplPdf(''); setBplPdfName('');
      loadAllCertificates();
    } catch (err: any) {
      toast({ title: 'Issuance Failed', description: err.message, variant: 'destructive' });
    } finally {
      setBplLoading(false);
    }
  };

  // ---- Revoke ----
  const handleRevoke = async () => {
    if (!revokeHash || !revokeReason) {
      toast({ title: 'Missing Fields', description: 'Please provide hash and reason.', variant: 'destructive' }); return;
    }
    setRevokeLoading(true);
    try {
      const tx = await service.revokeCertificate(revokeHash, revokeReason);
      await tx.wait();
      toast({ title: 'Certificate Revoked', description: 'The certificate has been revoked on-chain.' });
      setRevokeHash(''); setRevokeReason('');
      loadAllCertificates();
    } catch (err: any) {
      toast({ title: 'Revocation Failed', description: err.message, variant: 'destructive' });
    } finally {
      setRevokeLoading(false);
    }
  };

  // ---- Renew ----
  const handleRenew = async () => {
    if (!renewHash) {
      toast({ title: 'Missing Fields', description: 'Please provide certificate hash.', variant: 'destructive' }); return;
    }
    setRenewLoading(true);
    try {
      const months = parseInt(renewMonths);
      const newValidUntil = Math.floor(Date.now() / 1000) + months * 30 * 24 * 60 * 60;
      const tx = await service.renewCertificate(renewHash, newValidUntil);
      await tx.wait();
      toast({ title: 'BPL Certificate Renewed!', description: `Extended by ${months} months.` });
      setRenewHash(''); setRenewMonths('12');
      loadAllCertificates();
    } catch (err: any) {
      toast({ title: 'Renewal Failed', description: err.message, variant: 'destructive' });
    } finally {
      setRenewLoading(false);
    }
  };

  const filteredCerts = allCerts.filter(c => {
    const matchType = typeFilter === 'All' || c.certType === typeFilter;
    const name = (c.studentName || c.citizenName || '').toLowerCase();
    const matchSearch = !searchTerm || name.includes(searchTerm.toLowerCase()) || c.certificateNumber.toLowerCase().includes(searchTerm.toLowerCase());
    return matchType && matchSearch;
  });

  const stats = {
    total: allCerts.length,
    academic: allCerts.filter(c => c.certType === 'ACADEMIC').length,
    caste: allCerts.filter(c => c.certType === 'CASTE').length,
    bpl: allCerts.filter(c => c.certType === 'BPL').length,
    active: allCerts.filter(c => c.status === 'ACTIVE').length,
    revoked: allCerts.filter(c => c.status === 'REVOKED').length,
  };

  // ============ CONNECT UI ============
  if (!isConnected || !walletAddress) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container max-w-md mx-auto py-24">
          <Card className="glass-card border-border/50">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <CardTitle>Admin Portal</CardTitle>
              <CardDescription>Connect your MetaMask wallet to access the admin dashboard</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {error && <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"><AlertCircle className="h-4 w-4" />{error}</div>}
              <Button onClick={handleConnect} disabled={isLoading} className="gap-2">
                <Wallet className="h-4 w-4" />
                {isLoading ? 'Connecting...' : 'Connect MetaMask Wallet'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isCurrentAdmin = walletAddress.toLowerCase() === ADMIN_WALLET_ADDRESS.toLowerCase();

  if (!connectedContract) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container max-w-md mx-auto py-24">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><LinkIcon className="h-5 w-5 text-primary" />Connect Contract</CardTitle>
              <CardDescription>Wallet: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {!isCurrentAdmin && (
                <div className="flex items-center gap-2 rounded-lg bg-yellow-500/10 p-3 text-sm text-yellow-500">
                  <AlertCircle className="h-4 w-4" />Only the admin wallet can manage records. You are logged in as a viewer.
                </div>
              )}
              <div className="space-y-2">
                <Label>Contract Address</Label>
                <Input value={contractAddress} onChange={e => setContractAddress(e.target.value)} placeholder="0x..." />
              </div>
              <Button onClick={handleInitContract} disabled={isLoading} className="gap-2">
                <LinkIcon className="h-4 w-4" />{isLoading ? 'Connecting...' : 'Connect Contract'}
              </Button>
              <Button variant="outline" onClick={handleDisconnect} className="gap-2">
                <LogOut className="h-4 w-4" />Disconnect Wallet
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ============ MAIN DASHBOARD ============
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container py-8">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-bold text-[#112e51] flex items-center gap-3"><Shield className="h-8 w-8 text-[#005ea2]" />Authority Portal</h1>
            <p className="text-muted-foreground mt-1">Issue and manage Academic, Caste &amp; BPL Certificates on Ethereum</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {isAdmin ? (
              <Badge className="bg-emerald-50 text-emerald-800 border-emerald-300"><CheckCircle2 className="h-3 w-3 mr-1" />Admin Verified</Badge>
            ) : (
              <Badge className="bg-amber-50 text-amber-800 border-amber-300"><AlertCircle className="h-3 w-3 mr-1" />Read-Only</Badge>
            )}
            <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded border">{walletAddress.slice(0, 8)}...{walletAddress.slice(-6)}</span>
            <Button variant="outline" size="sm" onClick={handleDisconnect} className="gap-2"><LogOut className="h-4 w-4" />Disconnect</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          {[
            { label: 'Total', value: stats.total, color: 'text-[#112e51]' },
            { label: 'Academic', value: stats.academic, color: 'text-[#005ea2]' },
            { label: 'Caste', value: stats.caste, color: 'text-purple-700' },
            { label: 'BPL', value: stats.bpl, color: 'text-orange-700' },
            { label: 'Active', value: stats.active, color: 'text-[#00703c]' },
            { label: 'Revoked', value: stats.revoked, color: 'text-[#d4351c]' },
          ].map((s, i) => (
            <Card key={i} className="glass-card border-border border-t-2 border-t-[#005ea2] text-center p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1 font-medium">{s.label}</div>
            </Card>
          ))}
        </div>

        {/* Tabs — Simplified 4-section navigation */}
        <Tabs value={section} onValueChange={(v) => setSection(v as AdminSection)}>
          <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full mb-8">
            <TabsTrigger value="dashboard"><List className="h-4 w-4 mr-1.5" />Overview</TabsTrigger>
            <TabsTrigger value="academic"><FileCheck className="h-4 w-4 mr-1.5" />Academic</TabsTrigger>
            <TabsTrigger value="caste"><BadgeCheck className="h-4 w-4 mr-1.5" />Caste</TabsTrigger>
            <TabsTrigger value="bpl"><Banknote className="h-4 w-4 mr-1.5" />BPL &amp; Lifecycle</TabsTrigger>
            <TabsTrigger value="records">
              <FileText className="h-4 w-4 mr-1.5" />
              Records {appeals.filter((a) => a.status === 'PENDING').length > 0 && `(${appeals.filter((a) => a.status === 'PENDING').length} Appeals)`}
            </TabsTrigger>
          </TabsList>

          {/* ---- DASHBOARD TAB ---- */}
          <TabsContent value="dashboard" className="space-y-8">
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { title: 'Academic Certificates', desc: 'Issue degree/diploma certificates with auto-registration on blockchain.', icon: FileCheck, color: 'bg-[#005ea2]', tab: 'academic' },
                { title: 'Caste Certificates', desc: 'Issue government-backed Caste certificates (SC/ST/OBC/EWS) with OCR & overlap checks.', icon: BadgeCheck, color: 'bg-purple-700', tab: 'caste' },
                { title: 'BPL Certificates', desc: 'Issue time-bound Below Poverty Line eligibility certificates with renewal support.', icon: Banknote, color: 'bg-orange-600', tab: 'bpl' },
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <Card key={i} className="glass-card border-border cursor-pointer hover:shadow-md transition-all" onClick={() => setSection(card.tab as AdminSection)}>
                    <CardHeader>
                      <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded ${card.color}`}>
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <CardTitle className="text-lg text-[#112e51]">{card.title}</CardTitle>
                    </CardHeader>
                    <CardContent><CardDescription className="text-sm">{card.desc}</CardDescription></CardContent>
                  </Card>
                );
              })}
            </div>

            <AnalyticsDashboard
              certificates={allCerts}
              verificationLogs={verificationLogs}
              pendingAppealsCount={appeals.filter((a) => a.status === 'PENDING').length}
            />
          </TabsContent>

          {/* ---- ACADEMIC TAB ---- */}
          <TabsContent value="academic">
            <div className="max-w-3xl mx-auto">
              <IssueCertificate />
            </div>
          </TabsContent>

          {/* ---- CASTE TAB ---- */}
          <TabsContent value="caste">
            <div className="max-w-2xl mx-auto">
              <Card className="glass-card border-border/50">
                <CardHeader>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 mb-2">
                    <BadgeCheck className="h-6 w-6 text-purple-400" />
                  </div>
                  <CardTitle>Issue Caste Certificate</CardTitle>
                  <CardDescription>SC / ST / OBC / EWS — Lifetime validity, government-backed, blockchain-verified</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* AI OCR Extraction Box */}
                  <div className="rounded border border-dashed border-[#005ea2]/50 bg-[#f0f7ff] p-4 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#112e51] flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-[#005ea2]" />
                          AI-Based Document Extraction (OCR)
                        </p>
                        <p className="text-xs text-[#454d58]">
                          Upload a scanned Caste certificate image to auto-fill details using OCR.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#005ea2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4480]">
                        {ocrLoadingTarget === 'CASTE' ? (
                          <><Loader2 className="h-3.5 w-3.5 animate-spin" />Extracting ({ocrProgress}%)</>
                        ) : (
                          <><Sparkles className="h-3.5 w-3.5" />Extract from Image</>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={ocrLoadingTarget !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleOcrExtraction('CASTE', f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    {ocrRawText?.target === 'CASTE' && ocrRawText.text && (
                      <pre className="max-h-24 overflow-y-auto rounded border bg-white p-2 text-[11px] text-slate-700 whitespace-pre-wrap">
                        {ocrRawText.text}
                      </pre>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Citizen Full Name *</Label>
                      <Input placeholder="e.g. Ravi Kumar" value={casteForm.citizenName} onChange={e => setCasteForm(f => ({ ...f, citizenName: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Citizen ID / Aadhaar *</Label>
                      <Input placeholder="e.g. XXXX-XXXX-1234" value={casteForm.citizenId} onChange={e => setCasteForm(f => ({ ...f, citizenId: e.target.value }))} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Caste Category *</Label>
                    <Select value={casteForm.category} onValueChange={v => setCasteForm(f => ({ ...f, category: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select category..." /></SelectTrigger>
                      <SelectContent>
                        {CASTE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Issuing Authority *</Label>
                    <Input placeholder="e.g. Office of the Tehsildar, Pune" value={casteForm.issuingAuthority} onChange={e => setCasteForm(f => ({ ...f, issuingAuthority: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Citizen Portal Password *</Label>
                    <Input type="password" placeholder="Password for citizen login" value={casteForm.password} onChange={e => setCasteForm(f => ({ ...f, password: e.target.value }))} />
                    <p className="text-xs text-muted-foreground">The citizen will use their Citizen ID + this password to login to the Citizen Portal.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Citizen Photo</Label>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setCastePhoto(await readFileAsDataUrl(f));
                        }}
                      />
                      {castePhoto && (
                        <div className="flex items-center gap-2 pt-1">
                          <img src={castePhoto} alt="Citizen" className="h-12 w-12 rounded border object-cover" />
                          <span className="text-xs text-[#00703c] font-medium">Photo attached</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Actual Caste Certificate PDF</Label>
                      <Input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) { setCastePdf(await readFileAsDataUrl(f)); setCastePdfName(f.name); }
                        }}
                      />
                      {castePdf && <p className="text-xs text-[#00703c] font-medium pt-1">Uploaded: {castePdfName}</p>}
                    </div>
                  </div>

                  {/* Duplicate & Overlapping Welfare Detection */}
                  {casteOverlaps.length > 0 && (
                    <div className="rounded border-l-4 border-l-[#d4351c] border border-red-200 bg-red-50 p-3.5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#d4351c] flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4" />
                        Duplicate / Overlapping Welfare Application Detected ({casteOverlaps.length})
                      </p>
                      <div className="space-y-1.5">
                        {casteOverlaps.map((w, idx) => (
                          <div key={idx} className="text-xs text-[#1b1b1b] bg-white rounded border border-red-200 p-2">
                            <span className="font-bold text-[#d4351c]">{w.title}: </span>
                            <span>{w.description}</span>
                          </div>
                        ))}
                      </div>
                      {casteOverlaps.some((w) => w.severity === 'high') && (
                        <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#1b1b1b] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={casteOverlapAck}
                            onChange={(e) => setCasteOverlapAck(e.target.checked)}
                          />
                          I have verified this is not an overlapping welfare duplicate and want to proceed.
                        </label>
                      )}
                    </div>
                  )}

                  <Button onClick={handleIssueCaste} disabled={casteLoading || !isAdmin} className="w-full gap-2">
                    <BadgeCheck className="h-4 w-4" />
                    {casteLoading ? 'Issuing on Blockchain...' : 'Issue Caste Certificate'}
                  </Button>
                  {!isAdmin && <p className="text-xs text-center text-muted-foreground">Only the admin wallet can issue certificates.</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ---- BPL TAB ---- */}
          <TabsContent value="bpl">
            <div className="max-w-2xl mx-auto space-y-6">
              <Card className="glass-card border-border/50">
                <CardHeader>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 mb-2">
                    <Banknote className="h-6 w-6 text-orange-400" />
                  </div>
                  <CardTitle>Issue BPL Certificate</CardTitle>
                  <CardDescription>Below Poverty Line — Time-bound, renewable, blockchain-verified eligibility</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* AI OCR Extraction Box */}
                  <div className="rounded border border-dashed border-[#005ea2]/50 bg-[#f0f7ff] p-4 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#112e51] flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-[#005ea2]" />
                          AI-Based Document Extraction (OCR)
                        </p>
                        <p className="text-xs text-[#454d58]">
                          Upload a scanned BPL certificate image to auto-fill details using OCR.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#005ea2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4480]">
                        {ocrLoadingTarget === 'BPL' ? (
                          <><Loader2 className="h-3.5 w-3.5 animate-spin" />Extracting ({ocrProgress}%)</>
                        ) : (
                          <><Sparkles className="h-3.5 w-3.5" />Extract from Image</>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={ocrLoadingTarget !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleOcrExtraction('BPL', f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    {ocrRawText?.target === 'BPL' && ocrRawText.text && (
                      <pre className="max-h-24 overflow-y-auto rounded border bg-white p-2 text-[11px] text-slate-700 whitespace-pre-wrap">
                        {ocrRawText.text}
                      </pre>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Citizen Full Name *</Label>
                      <Input placeholder="e.g. Meena Devi" value={bplForm.citizenName} onChange={e => setBplForm(f => ({ ...f, citizenName: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Citizen ID / Aadhaar *</Label>
                      <Input placeholder="e.g. XXXX-XXXX-5678" value={bplForm.citizenId} onChange={e => setBplForm(f => ({ ...f, citizenId: e.target.value }))} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Verified Annual Family Income (₹) *</Label>
                    <Input placeholder="e.g. 45000" value={bplForm.annualIncome} onChange={e => setBplForm(f => ({ ...f, annualIncome: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Issuing Authority *</Label>
                    <Input placeholder="e.g. Block Development Office, Nashik" value={bplForm.issuingAuthority} onChange={e => setBplForm(f => ({ ...f, issuingAuthority: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Certificate Validity *</Label>
                    <Select value={bplForm.validityMonths} onValueChange={v => setBplForm(f => ({ ...f, validityMonths: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {BPL_VALIDITY_OPTIONS.map(o => <SelectItem key={o.months} value={String(o.months)}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">BPL status must be re-verified after the validity period ends.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Citizen Portal Password *</Label>
                    <Input type="password" placeholder="Password for citizen login" value={bplForm.password} onChange={e => setBplForm(f => ({ ...f, password: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Citizen Photo</Label>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setBplPhoto(await readFileAsDataUrl(f));
                        }}
                      />
                      {bplPhoto && (
                        <div className="flex items-center gap-2 pt-1">
                          <img src={bplPhoto} alt="Citizen" className="h-12 w-12 rounded border object-cover" />
                          <span className="text-xs text-[#00703c] font-medium">Photo attached</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Actual BPL Certificate PDF</Label>
                      <Input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) { setBplPdf(await readFileAsDataUrl(f)); setBplPdfName(f.name); }
                        }}
                      />
                      {bplPdf && <p className="text-xs text-[#00703c] font-medium pt-1">Uploaded: {bplPdfName}</p>}
                    </div>
                  </div>

                  {/* Duplicate & Overlapping Welfare Detection */}
                  {bplOverlaps.length > 0 && (
                    <div className="rounded border-l-4 border-l-[#d4351c] border border-red-200 bg-red-50 p-3.5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#d4351c] flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4" />
                        Duplicate / Overlapping Welfare Application Detected ({bplOverlaps.length})
                      </p>
                      <div className="space-y-1.5">
                        {bplOverlaps.map((w, idx) => (
                          <div key={idx} className="text-xs text-[#1b1b1b] bg-white rounded border border-red-200 p-2">
                            <span className="font-bold text-[#d4351c]">{w.title}: </span>
                            <span>{w.description}</span>
                          </div>
                        ))}
                      </div>
                      {bplOverlaps.some((w) => w.severity === 'high') && (
                        <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#1b1b1b] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bplOverlapAck}
                            onChange={(e) => setBplOverlapAck(e.target.checked)}
                          />
                          I have verified this is not an overlapping welfare duplicate and want to proceed.
                        </label>
                      )}
                    </div>
                  )}

                  <Button onClick={handleIssueBPL} disabled={bplLoading || !isAdmin} className="w-full gap-2 bg-[#005ea2] hover:bg-[#1a4480] text-white">
                    <Banknote className="h-4 w-4" />
                    {bplLoading ? 'Issuing on Blockchain...' : 'Issue BPL Certificate'}
                  </Button>
                </CardContent>
              </Card>

              {/* Revoke and Renew */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="glass-card border-border/50 border-red-500/20">
                  <CardHeader>
                    <CardTitle className="text-red-400 flex items-center gap-2 text-base"><XCircle className="h-5 w-5" />Revoke Certificate</CardTitle>
                    <CardDescription>Instantly cancel any fraudulent or disqualified certificate</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Input placeholder="Certificate Hash (0x...)" value={revokeHash} onChange={e => setRevokeHash(e.target.value)} />
                    <Input placeholder="Reason for revocation" value={revokeReason} onChange={e => setRevokeReason(e.target.value)} />
                    <Button onClick={handleRevoke} disabled={revokeLoading || !isAdmin} variant="destructive" className="w-full gap-2">
                      <XCircle className="h-4 w-4" />{revokeLoading ? 'Revoking...' : 'Revoke Certificate'}
                    </Button>
                  </CardContent>
                </Card>

                <Card className="glass-card border-border/50 border-green-500/20">
                  <CardHeader>
                    <CardTitle className="text-green-400 flex items-center gap-2 text-base"><RotateCcw className="h-5 w-5" />Renew BPL Certificate</CardTitle>
                    <CardDescription>Extend validity after annual income re-verification</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Input placeholder="BPL Certificate Hash (0x...)" value={renewHash} onChange={e => setRenewHash(e.target.value)} />
                    <Select value={renewMonths} onValueChange={setRenewMonths}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {BPL_VALIDITY_OPTIONS.map(o => <SelectItem key={o.months} value={String(o.months)}>Extend by {o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button onClick={handleRenew} disabled={renewLoading || !isAdmin} className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white">
                      <RotateCcw className="h-4 w-4" />{renewLoading ? 'Renewing...' : 'Renew BPL Certificate'}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* ---- RECORDS TAB ---- */}
          <TabsContent value="records">
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <h2 className="text-xl font-bold flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />All Certificates ({filteredCerts.length})</h2>
                <div className="flex gap-3 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9 w-52" placeholder="Search name or cert no..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                  </div>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Types</SelectItem>
                      <SelectItem value="ACADEMIC">Academic</SelectItem>
                      <SelectItem value="CASTE">Caste</SelectItem>
                      <SelectItem value="BPL">BPL</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={loadAllCertificates} disabled={recordsLoading} size="sm" className="gap-2">
                    <RefreshCw className={`h-4 w-4 ${recordsLoading ? 'animate-spin' : ''}`} />Refresh
                  </Button>
                </div>
              </div>

              {recordsLoading ? (
                <div className="text-center py-16 text-muted-foreground">Loading certificates...</div>
              ) : filteredCerts.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">No certificates found.</div>
              ) : (
                <div className="space-y-3">
                  {filteredCerts.map((cert, i) => {
                    const media = mediaMap[cert.hash.toLowerCase()];
                    return (
                    <Card key={i} className="glass-card border-border/50">
                      <CardContent className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between">
                          {media?.photoDataUrl && (
                            <img
                              src={media.photoDataUrl}
                              alt="Holder"
                              className="h-16 w-14 rounded border object-cover flex-shrink-0"
                            />
                          )}
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              {typeBadge(cert.certType)}
                              {statusBadge(cert.status)}
                              <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{cert.certificateNumber}</span>
                            </div>
                            <div className="font-semibold">
                              {cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {cert.certType === 'ACADEMIC' && <>{cert.course} — {cert.institution}</>}
                              {cert.certType === 'CASTE' && <>Category: {cert.categoryOrIncome} | Authority: {cert.issuingAuthority}</>}
                              {cert.certType === 'BPL' && <>{cert.categoryOrIncome} | Authority: {cert.issuingAuthority} | Valid until: {cert.validUntil ? new Date(cert.validUntil * 1000).toLocaleDateString('en-IN') : 'N/A'}</>}
                            </div>
                            {cert.status === 'REVOKED' && cert.revocationReason && (
                              <div className="text-xs text-red-400">Revocation Reason: {cert.revocationReason}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {media?.documentDataUrl && (
                              <UploadedDocumentDialog
                                documentDataUrl={media.documentDataUrl}
                                documentName={media.documentName}
                                certificateNumber={cert.certificateNumber}
                                triggerLabel="Uploaded PDF"
                              />
                            )}
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-1.5">
                                  <Eye className="h-4 w-4" />Preview
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader><DialogTitle>Certificate Preview</DialogTitle></DialogHeader>
                                <CertificatePreview
                                  studentName={cert.certType === 'ACADEMIC' ? cert.studentName : cert.citizenName}
                                  course={cert.certType === 'ACADEMIC' ? cert.course : cert.categoryOrIncome}
                                  institution={cert.certType === 'ACADEMIC' ? cert.institution : cert.issuingAuthority}
                                  issueDate={new Date(cert.issueDate * 1000).toISOString()}
                                  certificateNumber={cert.certificateNumber}
                                  certificateHash={cert.hash}
                                  certType={cert.certType}
                                  validUntil={cert.validUntil}
                                  status={cert.status}
                                  revocationReason={cert.revocationReason}
                                  issuerAddress={cert.issuerAddress}
                                  photoUrl={media?.photoDataUrl}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button variant="ghost" size="icon" title="Copy hash" onClick={() => navigator.clipboard.writeText(cert.hash)}>
                              <Copy className="h-4 w-4" />
                            </Button>
                            <span className="text-xs text-muted-foreground font-mono hidden lg:block">{cert.hash.slice(0, 10)}...</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    );
                  })}
                </div>
              )}

              {/* ---- APPLICANT APPEALS SECTION ---- */}
              <div className="pt-8 border-t border-border space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#112e51] flex items-center gap-2">
                  <MessageSquareWarning className="h-5 w-5 text-[#005ea2]" />
                  Applicant Appeals ({appeals.length})
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAppeals(getAllAppeals());
                    setVerificationLogs(getVerificationLogs());
                  }}
                  className="gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
              </div>

              {appeals.length === 0 ? (
                <Card className="glass-card">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    No applicant appeals have been submitted yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {appeals.map((appeal) => (
                    <Card key={appeal.id} className="glass-card border-border">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold bg-muted px-2 py-0.5 rounded">{appeal.id}</span>
                            <span className="font-mono text-xs text-muted-foreground">{appeal.certificateNumber}</span>
                            <Badge variant="outline" className="text-[10px]">{appeal.certType}</Badge>
                          </div>
                          <Badge
                            className={
                              appeal.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : appeal.status === 'REJECTED'
                                ? 'bg-red-50 text-red-800 border-red-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }
                          >
                            {appeal.status}
                          </Badge>
                        </div>

                        <div>
                          <div className="text-sm font-bold text-[#112e51]">
                            {appeal.applicantName} ({appeal.applicantId}) — {appeal.reasonCategory}
                          </div>
                          <p className="text-xs text-[#454d58] mt-1">{appeal.details}</p>
                        </div>

                        {appeal.status === 'PENDING' ? (
                          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                            <Input
                              placeholder="Officer remark / resolution note..."
                              value={appealRemarks[appeal.id] || ''}
                              onChange={(e) =>
                                setAppealRemarks((prev) => ({ ...prev, [appeal.id]: e.target.value }))
                              }
                            />
                            <Button
                              size="sm"
                              className="bg-[#00703c] hover:bg-[#005a30] text-white shrink-0"
                              onClick={() => {
                                const next = resolveAppeal(
                                  appeal.id,
                                  'APPROVED',
                                  appealRemarks[appeal.id] || 'Approved by issuing authority.'
                                );
                                setAppeals(next);
                                toast({ title: 'Appeal Approved', description: `${appeal.id} marked as Approved.` });
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="shrink-0"
                              onClick={() => {
                                const next = resolveAppeal(
                                  appeal.id,
                                  'REJECTED',
                                  appealRemarks[appeal.id] || 'Rejected after record review.'
                                );
                                setAppeals(next);
                                toast({ title: 'Appeal Rejected', description: `${appeal.id} marked as Rejected.` });
                              }}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          appeal.officerRemark && (
                            <div className="rounded bg-muted p-2 text-xs">
                              <strong>Officer Remark:</strong> {appeal.officerRemark}
                            </div>
                          )
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
