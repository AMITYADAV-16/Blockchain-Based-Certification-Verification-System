import { useEffect, useState } from 'react';
import { Award, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { AshokaEmblem } from '@/components/AshokaEmblem';

export function HeroCertificateCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    { id: 'caste', label: 'Indian Caste Certificate' },
    { id: 'bpl', label: 'Indian BPL Certificate' },
    { id: 'mnc', label: 'MNC / Corporate Certificate' }
  ];

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  return (
    <div
      className="w-full max-w-md mx-auto lg:ml-auto"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="overflow-hidden rounded border-2 border-[#2b4c7e] bg-white shadow-2xl">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {/* SLIDE 1: AUTHENTIC INDIAN CASTE CERTIFICATE */}
          <div className="w-full flex-shrink-0 bg-[#fffef6] p-3 text-[#111827]">
            <div
              className="border-2 border-[#1e293b] p-1"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              <div className="border border-[#b45309] px-4 py-3.5">
                {/* Tricolor bar */}
                <div className="mb-2.5 grid h-1 w-full grid-cols-3">
                  <div className="bg-[#ff9933]" />
                  <div className="border-y border-slate-200 bg-white" />
                  <div className="bg-[#138808]" />
                </div>

                {/* Gov Header */}
                <div className="relative text-center">
                  <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#b45309] bg-[#fef3c7]/60 text-[#000080]">
                    <AshokaEmblem className="h-7 w-7" />
                  </div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#7c2d12]">
                    Satyameva Jayate • Government of India
                  </p>
                  <p className="text-[11px] font-bold uppercase text-[#0f172a]">
                    Office of the Tahsildar &amp; Executive Magistrate
                  </p>
                  <div className="mt-1.5 inline-block border-y border-[#1e293b] px-3 py-0.5">
                    <h3 className="text-xs font-extrabold tracking-[0.12em] text-[#1e3a8a]">
                      FORM OF CASTE CERTIFICATE
                    </h3>
                  </div>
                </div>

                {/* Ref & Date */}
                <div
                  className="mt-2.5 flex justify-between border-y border-slate-300 bg-slate-50 px-2 py-1 text-[10px]"
                  style={{ fontFamily: 'system-ui, sans-serif' }}
                >
                  <span>
                    <strong>Cert No:</strong> MH/PUN/2026/841029
                  </span>
                  <span>
                    <strong>Date:</strong> 14 Oct 2026
                  </span>
                </div>

                {/* Body prose */}
                <div className="mt-2.5 flex gap-3">
                  <div className="flex-1 text-[11px] leading-relaxed text-[#1f2937]">
                    <p>
                      This is to certify that{' '}
                      <strong className="uppercase text-[#0f172a]">
                        Shri Aarav R. Sharma
                      </strong>
                      , resident of Taluka Haveli, District Pune, belongs to the{' '}
                      <strong className="text-[#1e3a8a]">
                        OBC (Non-Creamy Layer)
                      </strong>{' '}
                      caste/community recognized under Government reservation norms.
                    </p>
                    <p className="mt-1.5 text-[10px] text-slate-600">
                      <strong>Verified by:</strong> Office of the Tahsildar, Pune
                    </p>
                  </div>
                  {/* Applicant Photo Box */}
                  <div className="flex h-16 w-14 flex-shrink-0 flex-col items-center justify-center border border-slate-400 bg-slate-100 text-[8px] font-semibold uppercase text-slate-500">
                    <span>Applicant</span>
                    <span>Photo</span>
                  </div>
                </div>

                {/* Signatures & QR */}
                <div
                  className="mt-3 flex items-end justify-between border-t border-slate-200 pt-2"
                  style={{ fontFamily: 'system-ui, sans-serif' }}
                >
                  <div>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 text-[9px] font-bold text-[#00703c]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Digitally Verified
                    </span>
                    <p className="mt-1 text-[9px] font-bold text-[#0f172a]">
                      Sd/- Tahsildar, Pune
                    </p>
                    <p className="text-[8px] text-slate-500">Competent Authority</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="text-right text-[8px] text-slate-500">
                      <div className="font-semibold text-slate-700">Scan QR</div>
                      <div>Blockchain Hash</div>
                    </div>
                    <div className="rounded border border-slate-300 bg-white p-1">
                      <QrCode className="h-7 w-7 text-[#111827]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SLIDE 2: AUTHENTIC INDIAN BPL CERTIFICATE */}
          <div className="w-full flex-shrink-0 bg-[#fffef8] p-3 text-[#111827]">
            <div
              className="border-2 border-[#1e293b] p-1"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              <div className="border border-[#b45309] px-4 py-3.5">
                {/* Tricolor bar */}
                <div className="mb-2.5 grid h-1 w-full grid-cols-3">
                  <div className="bg-[#ff9933]" />
                  <div className="border-y border-slate-200 bg-white" />
                  <div className="bg-[#138808]" />
                </div>

                {/* Gov Header */}
                <div className="text-center">
                  <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#b45309] bg-[#fef3c7]/60 text-[#000080]">
                    <AshokaEmblem className="h-7 w-7" />
                  </div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#7c2d12]">
                    Dept. of Food, Civil Supplies &amp; Rural Welfare
                  </p>
                  <p className="text-[11px] font-bold uppercase text-[#0f172a]">
                    Block Development Office, Nashik
                  </p>
                  <div className="mt-1.5 inline-block border-y border-[#1e293b] px-3 py-0.5">
                    <h3 className="text-xs font-extrabold tracking-[0.1em] text-[#9a3412]">
                      BPL ELIGIBILITY CERTIFICATE
                    </h3>
                  </div>
                </div>

                {/* Ref & Validity */}
                <div
                  className="mt-2.5 flex justify-between border-y border-slate-300 bg-slate-50 px-2 py-1 text-[10px]"
                  style={{ fontFamily: 'system-ui, sans-serif' }}
                >
                  <span>
                    <strong>BPL No:</strong> BPL-MH-2026-392014
                  </span>
                  <span className="text-[#00703c] font-semibold">
                    Valid: Nov 2027
                  </span>
                </div>

                {/* Body prose */}
                <div className="mt-2.5 flex gap-3">
                  <div className="flex-1 text-[11px] leading-relaxed text-[#1f2937]">
                    <p>
                      Certified that the family of{' '}
                      <strong className="uppercase text-[#0f172a]">
                        Smt. Meena S. Patil
                      </strong>{' '}
                      is enrolled in the official{' '}
                      <strong className="text-[#9a3412]">
                        Below Poverty Line (BPL)
                      </strong>{' '}
                      Register with verified annual family income of{' '}
                      <strong>₹42,000/-</strong>.
                    </p>
                    <p className="mt-1.5 text-[10px] text-slate-600">
                      <strong>Verified by:</strong> Block Development Officer, Nashik
                    </p>
                  </div>
                  <div className="flex h-16 w-14 flex-shrink-0 flex-col items-center justify-center border border-slate-400 bg-slate-100 text-[8px] font-semibold uppercase text-slate-500">
                    <span>Family</span>
                    <span>Photo</span>
                  </div>
                </div>

                {/* Signatures & QR */}
                <div
                  className="mt-3 flex items-end justify-between border-t border-slate-200 pt-2"
                  style={{ fontFamily: 'system-ui, sans-serif' }}
                >
                  <div>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 text-[9px] font-bold text-[#00703c]">
                      <ShieldCheck className="h-2.5 w-2.5" />
                      Fresh &amp; Eligible
                    </span>
                    <p className="mt-1 text-[9px] font-bold text-[#0f172a]">
                      Sd/- Block Dev. Officer
                    </p>
                    <p className="text-[8px] text-slate-500">Rural Welfare Dept.</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="text-right text-[8px] text-slate-500">
                      <div className="font-semibold text-slate-700">Scan QR</div>
                      <div>Live Freshness</div>
                    </div>
                    <div className="rounded border border-slate-300 bg-white p-1">
                      <QrCode className="h-7 w-7 text-[#111827]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SLIDE 3: AUTHENTIC MNC / CORPORATE CREDENTIAL CERTIFICATE */}
          <div className="w-full flex-shrink-0 bg-[#fcfbf7] p-3 text-[#111827]">
            <div className="border-2 border-[#112e51] p-1">
              <div className="border border-[#b89552] px-4 py-3.5">
                {/* Corporate Header */}
                <div className="text-center">
                  <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#b89552] bg-[#112e51] text-[#ffbe2e]">
                    <Award className="h-5 w-5" />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#005ea2]">
                    Tata Consultancy &amp; Global Cloud Academy
                  </p>
                  <h3
                    className="mt-1 text-sm font-extrabold tracking-[0.14em] text-[#112e51]"
                    style={{ fontFamily: 'Georgia, serif' }}
                  >
                    CERTIFICATE OF ACHIEVEMENT
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    Credential ID: MNC-2026-004812
                  </p>
                </div>

                {/* Body */}
                <div className="mt-3 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    This is to certify that
                  </p>
                  <p
                    className="mt-1 text-base font-extrabold uppercase tracking-wide text-[#0f172a]"
                    style={{ fontFamily: 'Georgia, serif' }}
                  >
                    PRIYA VIKRAM NAIR
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    has successfully completed the enterprise program in
                  </p>
                  <p className="mt-1 text-xs font-extrabold uppercase text-[#005ea2]">
                    Enterprise Cloud &amp; DevOps Architecture
                  </p>
                  <p className="mt-1.5 text-[10px] text-slate-500">
                    Issued on <strong>18 November 2026</strong> • Verified on Ethereum
                  </p>
                </div>

                {/* Footer */}
                <div className="mt-3.5 flex items-end justify-between border-t border-slate-200 pt-2">
                  <div>
                    <div className="w-24 border-t border-slate-400 pt-0.5 text-[9px] font-bold text-[#0f172a]">
                      Director, Global L&amp;D
                    </div>
                    <p className="text-[8px] text-slate-500">Authorized Signatory</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 text-[9px] font-bold text-[#00703c]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Verified
                    </span>
                    <div className="rounded border border-slate-300 bg-white p-1">
                      <QrCode className="h-7 w-7 text-[#111827]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Caption + Dot Indicators */}
      <div className="mt-2.5 flex items-center justify-between px-1">
        <span className="text-xs font-medium text-slate-200">
          {slides[activeIndex].label}
        </span>
        <div className="flex items-center gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${s.label}`}
              className={`h-2 rounded-full transition-all ${
                idx === activeIndex
                  ? 'w-7 bg-[#ffbe2e]'
                  : 'w-2 bg-slate-400/60 hover:bg-slate-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
