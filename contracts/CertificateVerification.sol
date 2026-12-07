// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title CertificateVerification
 * @dev Unified blockchain certificate verification for Academic Degrees,
 *      Caste Certificates, and BPL (Below Poverty Line) Certificates.
 */
contract CertificateVerification {

    // ============================================
    // ENUMS
    // ============================================

    enum CertificateType { ACADEMIC, CASTE, BPL }
    enum CertificateStatus { ACTIVE, REVOKED, EXPIRED }

    // ============================================
    // STATE VARIABLES
    // ============================================

    address public admin;
    uint256 public totalCertificates;

    // ============================================
    // STRUCTS
    // ============================================

    struct Certificate {
        string certificateNumber;
        CertificateType certType;        // ACADEMIC, CASTE, or BPL
        // Academic fields
        string studentName;
        string enrollmentNumber;
        string course;
        string institution;
        uint256 issueYear;
        // Caste / BPL fields
        string citizenName;
        string citizenIdHash;            // SHA-256 of Aadhaar/NationalID for privacy
        string categoryOrIncome;         // e.g. "SC", "OBC-NCL", "Annual: Rs 45000"
        string issuingAuthority;         // e.g. "Tehsildar Office, Pune"
        uint256 validUntil;              // 0 = lifetime (Caste); timestamp = expiry (BPL)
        // Common fields
        uint256 issueDate;
        string certificateHash;
        string ipfsHash;
        address issuerAddress;
        CertificateStatus status;        // ACTIVE, REVOKED
        string revocationReason;
        bool exists;
    }

    struct Student {
        string name;
        string enrollmentNumber;
        string email;
        string mobileNumber;
        string department;
        string batchYear;
        string password;
        bool isRegistered;
        uint256 registrationDate;
    }

    // Citizen (for Caste/BPL lookup)
    struct Citizen {
        string citizenName;
        string citizenId;                // e.g. masked Aadhaar or unique citizen code
        string password;
        bool isRegistered;
        uint256 registrationDate;
    }

    // ============================================
    // MAPPINGS
    // ============================================

    mapping(string => Certificate) private certificates;         // key = certificateHash
    mapping(string => Student) private students;                 // key = enrollmentNumber
    mapping(string => Citizen) private citizens;                 // key = citizenId
    mapping(string => string[]) private studentCertificates;     // enrollmentNumber => hashes
    mapping(string => string[]) private citizenCertificates;     // citizenId => hashes
    mapping(string => bool) private certificateNumberExists;

    string[] private allCertificateHashes;
    string[] private allEnrollmentNumbers;
    string[] private allCitizenIds;

    // ============================================
    // EVENTS
    // ============================================

    event CertificateIssued(
        string indexed certificateHash,
        string certificateNumber,
        uint8 certType,
        string recipientName,
        uint256 issueDate,
        address issuerAddress
    );

    event CertificateRevoked(
        string indexed certificateHash,
        string reason,
        uint256 revokedAt,
        address revokedBy
    );

    event CertificateRenewed(
        string indexed certificateHash,
        uint256 newValidUntil,
        uint256 renewedAt,
        address renewedBy
    );

    event StudentRegistered(
        string indexed enrollmentNumber,
        string studentName,
        uint256 registrationDate
    );

    event CitizenRegistered(
        string indexed citizenId,
        string citizenName,
        uint256 registrationDate
    );

    // ============================================
    // MODIFIERS
    // ============================================

    modifier onlyAdmin() {
        require(msg.sender == admin, "Access denied: Only admin can perform this action");
        _;
    }

    // ============================================
    // CONSTRUCTOR
    // ============================================

    constructor() {
        admin = msg.sender;
        totalCertificates = 0;
    }

    // ============================================
    // ADMIN: REGISTER STUDENT (Academic)
    // ============================================

    function registerStudent(
        string memory _enrollmentNumber,
        string memory _name,
        string memory _email,
        string memory _mobileNumber,
        string memory _department,
        string memory _batchYear,
        string memory _password
    ) public onlyAdmin {
        require(!students[_enrollmentNumber].isRegistered, "Student already registered");
        require(bytes(_enrollmentNumber).length > 0, "Enrollment number required");
        require(bytes(_name).length > 0, "Student name required");

        students[_enrollmentNumber] = Student({
            name: _name,
            enrollmentNumber: _enrollmentNumber,
            email: _email,
            mobileNumber: _mobileNumber,
            department: _department,
            batchYear: _batchYear,
            password: _password,
            isRegistered: true,
            registrationDate: block.timestamp
        });

        allEnrollmentNumbers.push(_enrollmentNumber);
        emit StudentRegistered(_enrollmentNumber, _name, block.timestamp);
    }

    // ============================================
    // ADMIN: REGISTER CITIZEN (Caste / BPL)
    // ============================================

    function registerCitizen(
        string memory _citizenId,
        string memory _citizenName,
        string memory _password
    ) public onlyAdmin {
        require(!citizens[_citizenId].isRegistered, "Citizen already registered");
        require(bytes(_citizenId).length > 0, "Citizen ID required");
        require(bytes(_citizenName).length > 0, "Citizen name required");

        citizens[_citizenId] = Citizen({
            citizenName: _citizenName,
            citizenId: _citizenId,
            password: _password,
            isRegistered: true,
            registrationDate: block.timestamp
        });

        allCitizenIds.push(_citizenId);
        emit CitizenRegistered(_citizenId, _citizenName, block.timestamp);
    }

    // ============================================
    // ADMIN: ISSUE ACADEMIC CERTIFICATE
    // ============================================

    function issueCertificate(
        string memory _certificateHash,
        string memory _certificateNumber,
        string memory _enrollmentNumber,
        string memory _studentName,
        string memory _course,
        string memory _institution,
        uint256 _issueYear,
        string memory _ipfsHash
    ) public onlyAdmin {
        _validateNewCertificate(_certificateHash, _certificateNumber);
        require(students[_enrollmentNumber].isRegistered, "Student not registered");
        require(bytes(_studentName).length > 0, "Student name required");
        require(bytes(_course).length > 0, "Course required");
        require(bytes(_institution).length > 0, "Institution required");

        certificates[_certificateHash] = Certificate({
            certificateNumber: _certificateNumber,
            certType: CertificateType.ACADEMIC,
            studentName: _studentName,
            enrollmentNumber: _enrollmentNumber,
            course: _course,
            institution: _institution,
            issueYear: _issueYear,
            citizenName: "",
            citizenIdHash: "",
            categoryOrIncome: "",
            issuingAuthority: "",
            validUntil: 0,
            issueDate: block.timestamp,
            certificateHash: _certificateHash,
            ipfsHash: _ipfsHash,
            issuerAddress: msg.sender,
            status: CertificateStatus.ACTIVE,
            revocationReason: "",
            exists: true
        });

        _finalizeCertificate(_certificateHash, _certificateNumber);
        studentCertificates[_enrollmentNumber].push(_certificateHash);

        emit CertificateIssued(
            _certificateHash, _certificateNumber, 0,
            _studentName, block.timestamp, msg.sender
        );
    }

    // ============================================
    // ADMIN: ISSUE CASTE CERTIFICATE
    // ============================================

    function issueCasteCertificate(
        string memory _certificateHash,
        string memory _certificateNumber,
        string memory _citizenName,
        string memory _citizenIdHash,
        string memory _citizenId,
        string memory _casteCategory,
        string memory _issuingAuthority,
        string memory _ipfsHash
    ) public onlyAdmin {
        _validateNewCertificate(_certificateHash, _certificateNumber);
        require(bytes(_citizenName).length > 0, "Citizen name required");
        require(bytes(_casteCategory).length > 0, "Caste category required");
        require(bytes(_issuingAuthority).length > 0, "Issuing authority required");

        certificates[_certificateHash] = Certificate({
            certificateNumber: _certificateNumber,
            certType: CertificateType.CASTE,
            studentName: "",
            enrollmentNumber: "",
            course: "",
            institution: "",
            issueYear: 0,
            citizenName: _citizenName,
            citizenIdHash: _citizenIdHash,
            categoryOrIncome: _casteCategory,
            issuingAuthority: _issuingAuthority,
            validUntil: 0,              // Lifetime
            issueDate: block.timestamp,
            certificateHash: _certificateHash,
            ipfsHash: _ipfsHash,
            issuerAddress: msg.sender,
            status: CertificateStatus.ACTIVE,
            revocationReason: "",
            exists: true
        });

        _finalizeCertificate(_certificateHash, _certificateNumber);
        if (bytes(_citizenId).length > 0) {
            citizenCertificates[_citizenId].push(_certificateHash);
        }

        emit CertificateIssued(
            _certificateHash, _certificateNumber, 1,
            _citizenName, block.timestamp, msg.sender
        );
    }

    // ============================================
    // ADMIN: ISSUE BPL CERTIFICATE
    // ============================================

    function issueBPLCertificate(
        string memory _certificateHash,
        string memory _certificateNumber,
        string memory _citizenName,
        string memory _citizenIdHash,
        string memory _citizenId,
        string memory _annualIncome,
        string memory _issuingAuthority,
        uint256 _validUntil,
        string memory _ipfsHash
    ) public onlyAdmin {
        _validateNewCertificate(_certificateHash, _certificateNumber);
        require(bytes(_citizenName).length > 0, "Citizen name required");
        require(bytes(_annualIncome).length > 0, "Annual income required");
        require(bytes(_issuingAuthority).length > 0, "Issuing authority required");
        require(_validUntil > block.timestamp, "Validity must be in the future");

        certificates[_certificateHash] = Certificate({
            certificateNumber: _certificateNumber,
            certType: CertificateType.BPL,
            studentName: "",
            enrollmentNumber: "",
            course: "",
            institution: "",
            issueYear: 0,
            citizenName: _citizenName,
            citizenIdHash: _citizenIdHash,
            categoryOrIncome: _annualIncome,
            issuingAuthority: _issuingAuthority,
            validUntil: _validUntil,
            issueDate: block.timestamp,
            certificateHash: _certificateHash,
            ipfsHash: _ipfsHash,
            issuerAddress: msg.sender,
            status: CertificateStatus.ACTIVE,
            revocationReason: "",
            exists: true
        });

        _finalizeCertificate(_certificateHash, _certificateNumber);
        if (bytes(_citizenId).length > 0) {
            citizenCertificates[_citizenId].push(_certificateHash);
        }

        emit CertificateIssued(
            _certificateHash, _certificateNumber, 2,
            _citizenName, block.timestamp, msg.sender
        );
    }

    // ============================================
    // ADMIN: REVOKE CERTIFICATE
    // ============================================

    function revokeCertificate(
        string memory _certificateHash,
        string memory _reason
    ) public onlyAdmin {
        require(certificates[_certificateHash].exists, "Certificate does not exist");
        require(
            certificates[_certificateHash].status == CertificateStatus.ACTIVE,
            "Certificate is not active"
        );
        require(bytes(_reason).length > 0, "Revocation reason required");

        certificates[_certificateHash].status = CertificateStatus.REVOKED;
        certificates[_certificateHash].revocationReason = _reason;

        emit CertificateRevoked(_certificateHash, _reason, block.timestamp, msg.sender);
    }

    // ============================================
    // ADMIN: RENEW BPL CERTIFICATE
    // ============================================

    function renewCertificate(
        string memory _certificateHash,
        uint256 _newValidUntil
    ) public onlyAdmin {
        require(certificates[_certificateHash].exists, "Certificate does not exist");
        require(
            certificates[_certificateHash].certType == CertificateType.BPL,
            "Only BPL certificates can be renewed"
        );
        require(
            certificates[_certificateHash].status != CertificateStatus.REVOKED,
            "Cannot renew a revoked certificate"
        );
        require(_newValidUntil > block.timestamp, "New validity must be in the future");

        certificates[_certificateHash].validUntil = _newValidUntil;
        certificates[_certificateHash].status = CertificateStatus.ACTIVE;

        emit CertificateRenewed(_certificateHash, _newValidUntil, block.timestamp, msg.sender);
    }

    // ============================================
    // VIEW: VERIFY CERTIFICATE
    // ============================================

    function verifyCertificateView(string memory _certificateHash) public view returns (bool) {
        if (!certificates[_certificateHash].exists) return false;
        if (certificates[_certificateHash].status == CertificateStatus.REVOKED) return false;
        // BPL expiry check
        uint256 validUntil = certificates[_certificateHash].validUntil;
        if (validUntil > 0 && block.timestamp > validUntil) return false;
        return true;
    }

    function verifyCertificate(string memory _certificateHash) public returns (bool) {
        return verifyCertificateView(_certificateHash);
    }

    // ============================================
    // VIEW: GET CERTIFICATE — split to avoid stack-too-deep
    // ============================================

    // Part 1: identifiers + academic fields
    function getCertificateBase(string memory _certificateHash) public view returns (
        string memory certificateNumber,
        uint8 certType,
        string memory studentName,
        string memory enrollmentNumber,
        string memory course,
        string memory institution,
        uint256 issueYear
    ) {
        require(certificates[_certificateHash].exists, "Certificate does not exist");
        Certificate memory c = certificates[_certificateHash];
        return (
            c.certificateNumber,
            uint8(c.certType),
            c.studentName,
            c.enrollmentNumber,
            c.course,
            c.institution,
            c.issueYear
        );
    }

    // Part 2: citizen + common + status fields
    function getCertificateDetails(string memory _certificateHash) public view returns (
        string memory citizenName,
        string memory categoryOrIncome,
        string memory issuingAuthority,
        uint256 validUntil,
        uint256 issueDate,
        address issuerAddress,
        uint8 status,
        string memory revocationReason
    ) {
        require(certificates[_certificateHash].exists, "Certificate does not exist");
        Certificate memory c = certificates[_certificateHash];
        return (
            c.citizenName,
            c.categoryOrIncome,
            c.issuingAuthority,
            c.validUntil,
            c.issueDate,
            c.issuerAddress,
            uint8(c.status),
            c.revocationReason
        );
    }

    // ============================================
    // VIEW: STUDENT HELPERS
    // ============================================

    function getStudent(string memory _enrollmentNumber) public view returns (
        string memory name,
        string memory email,
        string memory mobileNumber,
        string memory department,
        string memory batchYear,
        bool isRegistered,
        uint256 registrationDate
    ) {
        Student memory s = students[_enrollmentNumber];
        return (s.name, s.email, s.mobileNumber, s.department, s.batchYear, s.isRegistered, s.registrationDate);
    }

    function verifyStudentLogin(string memory _enrollmentNumber, string memory _password) public view returns (bool) {
        Student memory s = students[_enrollmentNumber];
        if (!s.isRegistered) return false;
        return keccak256(bytes(s.password)) == keccak256(bytes(_password));
    }

    function getStudentCertificates(string memory _enrollmentNumber) public view returns (string[] memory) {
        return studentCertificates[_enrollmentNumber];
    }

    // ============================================
    // VIEW: CITIZEN HELPERS
    // ============================================

    function getCitizen(string memory _citizenId) public view returns (
        string memory citizenName,
        bool isRegistered,
        uint256 registrationDate
    ) {
        Citizen memory c = citizens[_citizenId];
        return (c.citizenName, c.isRegistered, c.registrationDate);
    }

    function verifyCitizenLogin(string memory _citizenId, string memory _password) public view returns (bool) {
        Citizen memory c = citizens[_citizenId];
        if (!c.isRegistered) return false;
        return keccak256(bytes(c.password)) == keccak256(bytes(_password));
    }

    function getCitizenCertificates(string memory _citizenId) public view returns (string[] memory) {
        return citizenCertificates[_citizenId];
    }

    // ============================================
    // VIEW: ADMIN GETTERS
    // ============================================

    function getAllCertificateHashes() public view onlyAdmin returns (string[] memory) {
        return allCertificateHashes;
    }

    function getAllEnrollmentNumbers() public view onlyAdmin returns (string[] memory) {
        return allEnrollmentNumbers;
    }

    function getAllCitizenIds() public view onlyAdmin returns (string[] memory) {
        return allCitizenIds;
    }

    function getTotalCertificates() public view returns (uint256) {
        return totalCertificates;
    }

    function getAdmin() public view returns (address) {
        return admin;
    }

    function isAdmin() public view returns (bool) {
        return msg.sender == admin;
    }

    function isCertificateNumberExists(string memory _certificateNumber) public view returns (bool) {
        return certificateNumberExists[_certificateNumber];
    }

    // ============================================
    // INTERNAL HELPERS
    // ============================================

    function _validateNewCertificate(
        string memory _certificateHash,
        string memory _certificateNumber
    ) internal view {
        require(bytes(_certificateHash).length > 0, "Certificate hash required");
        require(bytes(_certificateNumber).length > 0, "Certificate number required");
        require(!certificates[_certificateHash].exists, "Certificate hash already exists");
        require(!certificateNumberExists[_certificateNumber], "Certificate number already exists");
    }

    function _finalizeCertificate(
        string memory _certificateHash,
        string memory _certificateNumber
    ) internal {
        certificateNumberExists[_certificateNumber] = true;
        allCertificateHashes.push(_certificateHash);
        totalCertificates++;
    }
}
