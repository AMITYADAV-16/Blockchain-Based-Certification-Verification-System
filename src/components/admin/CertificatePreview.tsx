import React, { forwardRef, useEffect, useState } from 'react';
import * as QRCode from 'qrcode';
import type { CertificateStatus, CertificateType } from '@/lib/blockchain';
import { AshokaEmblem } from '@/components/AshokaEmblem';

interface CertificatePreviewProps {
  certificateNumber: string;
  studentName: string;
  course: string;
  institution: string;
  issueDate: string;
  certificateHash: string;
  issuerName?: string;
  issuerTitle?: string;
  certType?: CertificateType;
  validUntil?: number;
  status?: CertificateStatus;
  revocationReason?: string;
  issuerAddress?: string;
  photoUrl?: string;
}

function formatDisplayDate(value?: string | number): string {
  if (!value) return 'N/A';
  let dateObj: Date;
  if (typeof value === 'number') {
    dateObj = new Date(value * 1000);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value.trim())) {
    const [day, month, year] = value.trim().split('/').map(Number);
    dateObj = new Date(year, month - 1, day);
  } else {
    dateObj = new Date(value);
  }

  if (Number.isNaN(dateObj.getTime())) return String(value);
  return dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

export const CertificatePreview = forwardRef<HTMLDivElement, CertificatePreviewProps>(
  (
    {
      certificateNumber,
      studentName,
      course,
      institution,
      issueDate,
      certificateHash,
      issuerName = 'Amit Yadav',
      issuerTitle = 'Registrar',
      certType = 'ACADEMIC',
      validUntil = 0,
      status = 'ACTIVE',
      revocationReason = '',
      issuerAddress = '',
      photoUrl = ''
    },
    ref
  ) => {
    const [qrDataUrl, setQrDataUrl] = useState('');

    const formattedDate = formatDisplayDate(issueDate);
    const formattedValidUntil = validUntil > 0 ? formatDisplayDate(validUntil) : 'Lifetime';

    useEffect(() => {
      let active = true;

      const generateQr = async () => {
        try {
          const verifyUrl = `${window.location.origin}/verify?hash=${
            certificateHash || 'preview-hash'
          }`;

          const url = await QRCode.toDataURL(verifyUrl, {
            errorCorrectionLevel: 'H',
            margin: 1,
            width: 220,
            color: {
              dark: '#111111',
              light: '#ffffff'
            }
          });

          if (active) {
            setQrDataUrl(url);
          }
        } catch (error) {
          console.error('QR generation failed:', error);
          if (active) {
            setQrDataUrl('');
          }
        }
      };

      generateQr();

      return () => {
        active = false;
      };
    }, [certificateHash]);

    // =========================================================================
    // INDIAN GOVERNMENT FORMAT FOR CASTE & BPL CERTIFICATES
    // =========================================================================
    if (certType === 'CASTE' || certType === 'BPL') {
      const isCaste = certType === 'CASTE';
      const titleText = isCaste ? 'CASTE CERTIFICATE' : 'BPL ELIGIBILITY CERTIFICATE';
      const subtitleText = isCaste
        ? 'Certificate of Social Category / Caste Verification'
        : 'Below Poverty Line (BPL) Family Eligibility Certificate';
      const fieldLabel = isCaste ? 'Caste / Category' : 'Verified Income Status';
      const validityLabel = isCaste ? 'Lifetime (Permanent Record)' : formattedValidUntil;

      return (
        <div className="flex justify-center bg-white p-4">
          <div
            ref={ref}
            className="relative bg-[#fffef8] text-[#111827]"
            style={{
              width: '794px',
              height: '1123px',
              padding: '22px',
              boxSizing: 'border-box',
              overflow: 'hidden',
              fontFamily: 'Georgia, "Times New Roman", serif'
            }}
          >
            {/* Outer official border */}
            <div
              className="flex h-full flex-col border-[3px] border-[#1e293b] p-1.5"
              style={{ boxSizing: 'border-box' }}
            >
              {/* Inner golden/ochre border */}
              <div
                className="relative flex h-full flex-col border-2 border-[#b45309] px-9 py-6"
                style={{ boxSizing: 'border-box' }}
              >
                {/* Tricolor official top bar */}
                <div className="mb-4 grid h-2 w-full grid-cols-3 overflow-hidden rounded-sm">
                  <div className="bg-[#ff9933]" />
                  <div className="border-y border-slate-200 bg-white" />
                  <div className="bg-[#138808]" />
                </div>

                {/* Government Emblem & Header + Optional Applicant Photo */}
                <div className="relative text-center">
                  {photoUrl && (
                    <div
                      className="absolute right-0 top-0 flex flex-col items-center border border-[#94a3b8] bg-white p-1 shadow-sm"
                      style={{ width: '98px' }}
                    >
                      <img
                        src={photoUrl}
                        alt={studentName || 'Citizen Photo'}
                        className="h-[110px] w-[88px] object-cover"
                      />
                      <span
                        className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#475569]"
                        style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                      >
                        Applicant Photo
                      </span>
                    </div>
                  )}

                  <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#b45309] bg-[#fef3c7]/50">
                    <AshokaEmblem className="h-12 w-12 text-[#000080]" />
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#7c2d12]">
                    Satyameva Jayate • Government Digital Verification Registry
                  </p>

                  <h1 className="mt-1 text-[22px] font-bold uppercase tracking-wide text-[#0f172a]">
                    {institution}
                  </h1>

                  <div className="mx-auto mt-3 inline-block border-y-2 border-[#1e293b] px-6 py-1.5">
                    <h2 className="text-[28px] font-extrabold tracking-[0.14em] text-[#1e3a8a]">
                      {titleText}
                    </h2>
                  </div>

                  <p className="mt-1.5 text-[13px] italic text-[#475569]">{subtitleText}</p>
                </div>

                {/* Certificate Reference Bar */}
                <div
                  className="mt-5 flex items-center justify-between border border-[#cbd5e1] bg-[#f8fafc] px-4 py-2 text-[13px]"
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  <div>
                    <span className="font-semibold text-[#475569]">Certificate No.: </span>
                    <span className="font-mono font-bold text-[#0f172a]">{certificateNumber}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#475569]">Date of Issue: </span>
                    <span className="font-bold text-[#0f172a]">{formattedDate}</span>
                  </div>
                </div>

                {/* Status Stamp if Revoked or Expired */}
                {status !== 'ACTIVE' && (
                  <div
                    className={`mt-3 rounded border-2 px-4 py-2 text-center text-[14px] font-bold uppercase tracking-wider ${
                      status === 'REVOKED'
                        ? 'border-red-600 bg-red-50 text-red-700'
                        : 'border-amber-600 bg-amber-50 text-amber-800'
                    }`}
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  >
                    {status === 'REVOKED'
                      ? `REVOKED BY AUTHORITY${revocationReason ? ` — ${revocationReason}` : ''}`
                      : 'EXPIRED — REQUIRES BPL ANNUAL RENEWAL'}
                  </div>
                )}

                {/* Official Attestation Text */}
                <div className="mt-6 space-y-4 text-justify text-[16px] leading-7 text-[#1f2937]">
                  <p className="text-center text-[15px] font-bold uppercase tracking-[0.15em] text-[#334155] underline underline-offset-4">
                    TO WHOMSOEVER IT MAY CONCERN
                  </p>

                  {isCaste ? (
                    <p>
                      This is to certify that{' '}
                      <span className="font-bold uppercase text-[#0f172a]">
                        Shri / Smt. / Kum. {studentName}
                      </span>{' '}
                      belongs to the{' '}
                      <span className="font-bold uppercase text-[#1e3a8a]">{course}</span> caste /
                      community, which is recognized under the applicable Government of India /
                      State Government reservation and welfare guidelines.
                    </p>
                  ) : (
                    <p>
                      This is to certify that the household of{' '}
                      <span className="font-bold uppercase text-[#0f172a]">
                        Shri / Smt. / Kum. {studentName}
                      </span>{' '}
                      has been duly assessed and verified under the{' '}
                      <span className="font-bold uppercase text-[#9a3412]">
                        Below Poverty Line (BPL)
                      </span>{' '}
                      category with{' '}
                      <span className="font-bold text-[#1e3a8a]">{course}</span>, eligible for
                      government welfare and scholarship schemes.
                    </p>
                  )}

                  <p>
                    This certificate is{' '}
                    <span className="font-bold text-[#0f172a]">verified by {institution}</span> on{' '}
                    <span className="font-semibold">{formattedDate}</span>
                    {!isCaste && validUntil > 0 && (
                      <>
                        {' '}
                        and remains valid until{' '}
                        <span className="font-semibold">{formattedValidUntil}</span>
                      </>
                    )}
                    . Its cryptographic record is anchored on the Ethereum Blockchain for instant,
                    tamper-proof verification across departments.
                  </p>
                </div>

                {/* Structured Official Particulars Table */}
                <div
                  className="mt-6 overflow-hidden rounded border border-[#cbd5e1]"
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  <table className="w-full border-collapse text-[13px]">
                    <tbody>
                      <tr className="border-b border-[#e2e8f0]">
                        <td className="w-[38%] bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          Beneficiary Name
                        </td>
                        <td className="px-4 py-2 font-bold uppercase text-[#0f172a]">
                          {studentName}
                        </td>
                      </tr>
                      <tr className="border-b border-[#e2e8f0]">
                        <td className="bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          {fieldLabel}
                        </td>
                        <td className="px-4 py-2 font-bold text-[#1e3a8a]">{course}</td>
                      </tr>
                      <tr className="border-b border-[#e2e8f0]">
                        <td className="bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          Verified By
                        </td>
                        <td className="px-4 py-2 font-semibold text-[#0f172a]">{institution}</td>
                      </tr>
                      <tr className="border-b border-[#e2e8f0]">
                        <td className="bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          Verification Date
                        </td>
                        <td className="px-4 py-2 text-[#0f172a]">{formattedDate}</td>
                      </tr>
                      <tr className="border-b border-[#e2e8f0]">
                        <td className="bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          Validity Period
                        </td>
                        <td className="px-4 py-2 font-semibold text-[#0f172a]">{validityLabel}</td>
                      </tr>
                      <tr>
                        <td className="bg-[#f1f5f9] px-4 py-2 font-semibold text-[#334155]">
                          Record Status
                        </td>
                        <td className="px-4 py-2 font-bold">
                          <span
                            className={
                              status === 'ACTIVE'
                                ? 'text-emerald-700'
                                : status === 'REVOKED'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Verified By Signature + Official Seal + QR Code */}
                <div
                  className="mt-7 grid grid-cols-2 items-end gap-6"
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#166534] bg-[#dcfce7]/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#166534]">
                      <span>✓ Digitally Verified on Blockchain</span>
                    </div>
                    <div className="pt-4">
                      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#64748b]">
                        Verified By
                      </p>
                      <p className="mt-1 text-[16px] font-bold text-[#0f172a]">{institution}</p>
                      <p className="text-[12px] text-[#475569]">Competent Issuing Authority</p>
                      {issuerAddress && (
                        <p className="mt-1 font-mono text-[10px] text-[#64748b]">
                          Authority Wallet: {issuerAddress.slice(0, 12)}...{issuerAddress.slice(-8)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <p className="mb-1.5 text-[12px] font-bold uppercase tracking-wider text-[#334155]">
                      Scan QR to Verify
                    </p>
                    <div className="inline-flex items-center justify-center rounded border border-[#cbd5e1] bg-white p-2">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Certificate Verification QR"
                          width={132}
                          height={132}
                          className="block"
                        />
                      ) : (
                        <div className="h-[132px] w-[132px] bg-white" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Official Footer */}
                <div
                  className="mt-auto border-t border-[#cbd5e1] pt-3 text-[11px] text-[#475569]"
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  <p className="font-semibold text-[#1e293b]">
                    Blockchain Verification Hash (SHA-256)
                  </p>
                  <p className="break-all font-mono text-[10px] text-[#334155]">
                    {certificateHash || 'Hash will appear here'}
                  </p>
                  <p className="mt-1 text-[10px] text-[#64748b]">
                    Note: This is a digitally verified electronic certificate. Physical signature is
                    not required; authenticity, revocation, and BPL freshness can be verified online.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // =========================================================================
    // ACADEMIC CERTIFICATE FORMAT (UNCHANGED)
    // =========================================================================
    return (
      <div className="flex justify-center bg-white p-4">
        <div
          ref={ref}
          className="bg-[#fcfbf7] text-[#1f2937]"
          style={{
            width: '794px',
            height: '1123px',
            padding: '20px',
            boxSizing: 'border-box',
            overflow: 'hidden'
          }}
        >
          <div
            className="h-full border-4 border-[#b89552] p-2"
            style={{ boxSizing: 'border-box' }}
          >
            <div
              className="relative flex h-full flex-col border-2 border-[#b89552] px-8 py-6"
              style={{ boxSizing: 'border-box' }}
            >
              {photoUrl && (
                <div
                  className="absolute right-8 top-6 flex flex-col items-center border border-[#b89552] bg-white p-1 shadow-sm"
                  style={{ width: '98px' }}
                >
                  <img
                    src={photoUrl}
                    alt={studentName || 'Student Photo'}
                    className="h-[110px] w-[88px] object-cover"
                  />
                  <span className="mt-0.5 text-[9px] font-semibold uppercase text-[#4b5563]">
                    Student Photo
                  </span>
                </div>
              )}

              <div className="mb-3 flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#6b2d2d] text-center">
                  <div className="leading-tight">
                    <div className="text-lg font-bold text-[#6b2d2d]">BC</div>
                    <div className="text-[8px] text-[#6b2d2d]">CHAIN</div>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <h1 className="text-[34px] font-bold tracking-wide text-[#111827]">
                  {institution}
                </h1>

                <h2
                  className="mt-3 text-[44px] tracking-[0.18em] text-[#2b2b52]"
                  style={{ fontFamily: 'serif' }}
                >
                  CERTIFICATE
                </h2>

                <p className="mt-3 text-[18px] font-semibold">
                  Certificate No: {certificateNumber}
                </p>
              </div>

              <div className="mt-7 text-center">
                <h3
                  className="text-[22px] font-bold uppercase underline"
                  style={{ fontFamily: 'serif' }}
                >
                  TO WHOM IT MAY CONCERN
                </h3>

                <p className="mt-6 text-[22px]">This is to certify that</p>

                <h4 className="mt-5 text-[40px] font-extrabold uppercase tracking-wide text-[#0f172a]">
                  {studentName}
                </h4>

                <p className="mt-4 text-[22px]">has successfully completed</p>

                <h5 className="mt-4 text-[34px] font-extrabold uppercase text-[#1e3a8a]">
                  {course}
                </h5>

                <p className="mt-5 text-[18px]">
                  at <span className="font-semibold">{institution}</span>, awarded on this{' '}
                  <span className="font-semibold">{formattedDate}</span>.
                </p>

                <p className="mx-auto mt-6 max-w-[620px] text-[15px] leading-7 text-[#4b5563]">
                  This certificate is registered on the blockchain and serves as verifiable proof
                  of successful completion and authenticity.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-2 items-start gap-8">
                <div className="pt-4">
                  <p className="text-[18px] font-semibold">For {institution}</p>
                  <div className="mt-10 w-[190px] border-t-2 border-[#333]" />
                  <p className="mt-4 text-[18px] font-bold">{issuerName}</p>
                  <p className="text-[16px] text-[#555]">{issuerTitle}</p>
                </div>

                <div className="text-right">
                  <p className="mb-2 text-[18px] font-semibold">Scan to Verify</p>
                  <div className="inline-flex min-h-[180px] min-w-[180px] items-center justify-center rounded-lg border p-3">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Certificate QR"
                        width={150}
                        height={150}
                        className="block"
                      />
                    ) : (
                      <div className="h-[150px] w-[150px] bg-white" />
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-auto border-t pt-4 text-[14px] text-[#374151]">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="font-semibold">{institution}</p>
                    <p>principal.mitr@mit.asia</p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold">Blockchain Certificate Hash</p>
                    <p className="break-all font-mono text-[11px] leading-5">
                      {certificateHash || 'Hash will appear here'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

CertificatePreview.displayName = 'CertificatePreview';
