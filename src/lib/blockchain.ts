import { ethers } from 'ethers';

// ============================================
// ABI - Unified Caste / BPL / Academic Contract
// ============================================
export const CONTRACT_ABI = [
  // Events
  'event CertificateIssued(string indexed certificateHash, string certificateNumber, uint8 certType, string recipientName, uint256 issueDate, address issuerAddress)',
  'event CertificateRevoked(string indexed certificateHash, string reason, uint256 revokedAt, address revokedBy)',
  'event CertificateRenewed(string indexed certificateHash, uint256 newValidUntil, uint256 renewedAt, address renewedBy)',
  'event StudentRegistered(string indexed enrollmentNumber, string studentName, uint256 registrationDate)',
  'event CitizenRegistered(string indexed citizenId, string citizenName, uint256 registrationDate)',

  // Admin registration
  'function registerStudent(string _enrollmentNumber, string _name, string _email, string _mobileNumber, string _department, string _batchYear, string _password) public',
  'function registerCitizen(string _citizenId, string _citizenName, string _password) public',

  // Certificate issuance
  'function issueCertificate(string _certificateHash, string _certificateNumber, string _enrollmentNumber, string _studentName, string _course, string _institution, uint256 _issueYear, string _ipfsHash) public',
  'function issueCasteCertificate(string _certificateHash, string _certificateNumber, string _citizenName, string _citizenIdHash, string _citizenId, string _casteCategory, string _issuingAuthority, string _ipfsHash) public',
  'function issueBPLCertificate(string _certificateHash, string _certificateNumber, string _citizenName, string _citizenIdHash, string _citizenId, string _annualIncome, string _issuingAuthority, uint256 _validUntil, string _ipfsHash) public',

  // Lifecycle
  'function revokeCertificate(string _certificateHash, string _reason) public',
  'function renewCertificate(string _certificateHash, uint256 _newValidUntil) public',

  // Verification
  'function verifyCertificate(string _certificateHash) public returns (bool)',
  'function verifyCertificateView(string _certificateHash) public view returns (bool)',

  // Getters - certificate (split to avoid stack-too-deep in Solidity)
  'function getCertificateBase(string _certificateHash) public view returns (string certificateNumber, uint8 certType, string studentName, string enrollmentNumber, string course, string institution, uint256 issueYear)',
  'function getCertificateDetails(string _certificateHash) public view returns (string citizenName, string categoryOrIncome, string issuingAuthority, uint256 validUntil, uint256 issueDate, address issuerAddress, uint8 status, string revocationReason)',

  // Getters - student
  'function getStudent(string _enrollmentNumber) public view returns (string name, string email, string mobileNumber, string department, string batchYear, bool isRegistered, uint256 registrationDate)',
  'function verifyStudentLogin(string _enrollmentNumber, string _password) public view returns (bool)',
  'function getStudentCertificates(string _enrollmentNumber) public view returns (string[])',

  // Getters - citizen
  'function getCitizen(string _citizenId) public view returns (string citizenName, bool isRegistered, uint256 registrationDate)',
  'function verifyCitizenLogin(string _citizenId, string _password) public view returns (bool)',
  'function getCitizenCertificates(string _citizenId) public view returns (string[])',

  // Admin getters
  'function getAllCertificateHashes() public view returns (string[])',
  'function getAllEnrollmentNumbers() public view returns (string[])',
  'function getAllCitizenIds() public view returns (string[])',
  'function getTotalCertificates() public view returns (uint256)',
  'function getAdmin() public view returns (address)',
  'function isAdmin() public view returns (bool)',
  'function admin() public view returns (address)',
  'function totalCertificates() public view returns (uint256)',
  'function isCertificateNumberExists(string _certificateNumber) public view returns (bool)'
];

// ============================================
// CONFIGURATION - AUTO-UPDATED BY deploy.cjs
// ============================================

export const DEFAULT_CONTRACT_ADDRESS = '0xa513E6E4b8f2a923D98304ec87F64353C4D5C853';
export const ADMIN_WALLET_ADDRESS = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

// Ganache Network Configuration
export const GANACHE_RPC_URL = 'http://127.0.0.1:7545';
export const GANACHE_CHAIN_ID = 1337;
export const GANACHE_CHAIN_ID_HEX = '0x539';

// ============================================
// INTERFACES
// ============================================

export type CertificateType = 'ACADEMIC' | 'CASTE' | 'BPL';
export type CertificateStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export interface Certificate {
  certificateNumber: string;
  certType: CertificateType;
  // Academic
  studentName: string;
  enrollmentNumber: string;
  course: string;
  institution: string;
  issueYear: number;
  // Caste / BPL
  citizenName: string;
  citizenIdHash: string;
  categoryOrIncome: string;
  issuingAuthority: string;
  validUntil: number;
  // Common
  issueDate: number;
  certificateHash: string;
  ipfsHash: string;
  issuerAddress: string;
  status: CertificateStatus;
  revocationReason: string;
}

export interface Student {
  name: string;
  email: string;
  mobileNumber: string;
  department: string;
  batchYear: string;
  isRegistered: boolean;
  registrationDate: number;
}

export interface Citizen {
  citizenName: string;
  isRegistered: boolean;
  registrationDate: number;
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

// ============================================
// HELPER: map numeric type/status to enum
// ============================================
function mapCertType(n: number): CertificateType {
  if (n === 1) return 'CASTE';
  if (n === 2) return 'BPL';
  return 'ACADEMIC';
}

function mapCertStatus(n: number, validUntil: number): CertificateStatus {
  if (n === 1) return 'REVOKED';
  if (validUntil > 0 && Date.now() / 1000 > validUntil) return 'EXPIRED';
  return 'ACTIVE';
}

// ============================================
// BLOCKCHAIN SERVICE
// ============================================

export class BlockchainService {
  private provider: ethers.providers.Web3Provider | ethers.providers.JsonRpcProvider | null = null;
  private signer: ethers.Signer | null = null;
  private contract: ethers.Contract | null = null;
  private contractAddress = '';

  async connectWallet(): Promise<string> {
    if (!window.ethereum) {
      throw new Error('MetaMask not installed! Please install MetaMask extension.');
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (!accounts || accounts.length === 0) throw new Error('No wallet account approved in MetaMask.');

      let chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== GANACHE_CHAIN_ID_HEX) {
        try {
          await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: GANACHE_CHAIN_ID_HEX }] });
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{ chainId: GANACHE_CHAIN_ID_HEX, chainName: 'Ganache Local', nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: [GANACHE_RPC_URL] }]
            });
          } else {
            throw new Error('Please switch MetaMask to Ganache network manually.');
          }
        }
        chainId = await window.ethereum.request({ method: 'eth_chainId' });
        if (chainId !== GANACHE_CHAIN_ID_HEX) throw new Error('MetaMask is not connected to Ganache (Chain ID 1337).');
      }

      this.provider = new ethers.providers.Web3Provider(window.ethereum);
      this.signer = this.provider.getSigner();
      const address = await this.signer.getAddress();
      if (!address) throw new Error('Failed to get connected wallet address.');
      return address;
    } catch (error: any) {
      this.reset();
      throw new Error(`Failed to connect wallet: ${error.message}`);
    }
  }

  isAdminWallet(walletAddress: string): boolean {
    return walletAddress.toLowerCase() === ADMIN_WALLET_ADDRESS.toLowerCase();
  }

  async initContract(contractAddress: string): Promise<void> {
    if (!this.signer) throw new Error('Wallet not connected');
    this.contractAddress = contractAddress;
    this.contract = new ethers.Contract(contractAddress, CONTRACT_ABI, this.signer);
  }

  async isAdmin(): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.isAdmin();
  }

  async getAdminAddress(): Promise<string> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.admin();
  }

  // ---- Student methods ----
  async registerStudent(enrollmentNumber: string, name: string, email: string, mobileNumber: string, department: string, batchYear: string, password: string): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.registerStudent(enrollmentNumber, name, email, mobileNumber, department, batchYear, password);
  }

  async getStudent(enrollmentNumber: string): Promise<Student> {
    if (!this.contract) throw new Error('Contract not initialized');
    const r = await this.contract.getStudent(enrollmentNumber);
    return { name: r.name, email: r.email, mobileNumber: r.mobileNumber, department: r.department, batchYear: r.batchYear, isRegistered: r.isRegistered, registrationDate: r.registrationDate.toNumber() };
  }

  async verifyStudentLogin(enrollmentNumber: string, password: string): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.verifyStudentLogin(enrollmentNumber, password);
  }

  async getStudentCertificates(enrollmentNumber: string): Promise<string[]> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getStudentCertificates(enrollmentNumber);
  }

  // ---- Citizen methods ----
  async registerCitizen(citizenId: string, citizenName: string, password: string): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.registerCitizen(citizenId, citizenName, password);
  }

  async getCitizen(citizenId: string): Promise<Citizen> {
    if (!this.contract) throw new Error('Contract not initialized');
    const r = await this.contract.getCitizen(citizenId);
    return { citizenName: r.citizenName, isRegistered: r.isRegistered, registrationDate: r.registrationDate.toNumber() };
  }

  async verifyCitizenLogin(citizenId: string, password: string): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.verifyCitizenLogin(citizenId, password);
  }

  async getCitizenCertificates(citizenId: string): Promise<string[]> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getCitizenCertificates(citizenId);
  }

  // ---- Certificate issuance ----
  async issueCertificate(certificateHash: string, certificateNumber: string, enrollmentNumber: string, studentName: string, course: string, institution: string, issueYear: number, ipfsHash: string = ''): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.issueCertificate(certificateHash, certificateNumber, enrollmentNumber, studentName, course, institution, issueYear, ipfsHash);
  }

  async issueCasteCertificate(certificateHash: string, certificateNumber: string, citizenName: string, citizenIdHash: string, citizenId: string, casteCategory: string, issuingAuthority: string, ipfsHash: string = ''): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.issueCasteCertificate(certificateHash, certificateNumber, citizenName, citizenIdHash, citizenId, casteCategory, issuingAuthority, ipfsHash);
  }

  async issueBPLCertificate(certificateHash: string, certificateNumber: string, citizenName: string, citizenIdHash: string, citizenId: string, annualIncome: string, issuingAuthority: string, validUntil: number, ipfsHash: string = ''): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.issueBPLCertificate(certificateHash, certificateNumber, citizenName, citizenIdHash, citizenId, annualIncome, issuingAuthority, validUntil, ipfsHash);
  }

  // ---- Lifecycle ----
  async revokeCertificate(certificateHash: string, reason: string): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.revokeCertificate(certificateHash, reason);
  }

  async renewCertificate(certificateHash: string, newValidUntil: number): Promise<ethers.ContractTransaction> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.renewCertificate(certificateHash, newValidUntil);
  }

  // ---- Certificate getter (two calls to avoid stack-too-deep) ----
  async getCertificate(certificateHash: string): Promise<Certificate> {
    if (!this.contract) throw new Error('Contract not initialized');
    const [base, details] = await Promise.all([
      this.contract.getCertificateBase(certificateHash),
      this.contract.getCertificateDetails(certificateHash)
    ]);
    const validUntil = details.validUntil.toNumber();
    return {
      certificateNumber: base.certificateNumber,
      certType: mapCertType(base.certType),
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
      certificateHash,
      ipfsHash: '',
      issuerAddress: details.issuerAddress,
      status: mapCertStatus(details.status, validUntil),
      revocationReason: details.revocationReason
    };
  }

  async verifyCertificate(certificateHash: string): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.verifyCertificateView(certificateHash);
  }

  // ---- Admin list getters ----
  async getAllCertificateHashes(): Promise<string[]> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getAllCertificateHashes();
  }

  async getAllEnrollmentNumbers(): Promise<string[]> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getAllEnrollmentNumbers();
  }

  async getAllCitizenIds(): Promise<string[]> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getAllCitizenIds();
  }

  async getTotalCertificates(): Promise<number> {
    if (!this.contract) throw new Error('Contract not initialized');
    const total = await this.contract.getTotalCertificates();
    return total.toNumber();
  }

  async isCertificateNumberExists(certificateNumber: string): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.isCertificateNumberExists(certificateNumber);
  }

  getContractAddress(): string { return this.contractAddress; }

  async getConnectedAddress(): Promise<string | null> {
    if (!this.signer) return null;
    return await this.signer.getAddress();
  }

  async getNetwork(): Promise<ethers.providers.Network | null> {
    if (!this.provider) return null;
    return await this.provider.getNetwork();
  }

  reset(): void {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.contractAddress = '';
  }
}

export const blockchainService = new BlockchainService();

// SHA-256 hash generator
export async function generateCertificateHash(data: object): Promise<string> {
  const str = JSON.stringify(data) + Date.now().toString();
  const encoder = new TextEncoder();
  const buffer = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
