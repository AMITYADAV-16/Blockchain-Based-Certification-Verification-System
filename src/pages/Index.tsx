import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  ArrowRight,
  CheckCircle2,
  Lock,
  GraduationCap,
  FileCheck,
  RefreshCw,
  Landmark,
  Search,
  ExternalLink
} from 'lucide-react';
import { AshokaEmblem } from '@/components/AshokaEmblem';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Navbar } from '@/components/Navbar';
import { useLanguage } from '@/contexts/LanguageContext';
import { WELFARE_SCHEMES_CATALOG } from '@/lib/schemeRecommendations';

const Index = () => {
  const { t, language } = useLanguage();
  const isHi = language === 'hi';
  const [schemeFilter, setSchemeFilter] = useState<'ALL' | 'BPL' | 'CASTE' | 'ACADEMIC'>('ALL');
  const [schemeSearch, setSchemeSearch] = useState('');

  const filteredSchemes = WELFARE_SCHEMES_CATALOG.filter((s) => {
    const matchesType = schemeFilter === 'ALL' || s.requiredCertificate === schemeFilter;
    const q = schemeSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nameHi.toLowerCase().includes(q) ||
      s.ministry.toLowerCase().includes(q) ||
      s.ministryHi.toLowerCase().includes(q) ||
      s.benefit.toLowerCase().includes(q) ||
      s.benefitHi.toLowerCase().includes(q) ||
      s.categoryTag.toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  const pillars = [
    { icon: Lock, title: t('pillar1Title'), description: t('pillar1Desc') },
    { icon: RefreshCw, title: t('pillar2Title'), description: t('pillar2Desc') },
    { icon: CheckCircle2, title: t('pillar3Title'), description: t('pillar3Desc') }
  ];

  const portals = [
    {
      to: '/verify',
      icon: FileCheck,
      title: t('portalVerifyTitle'),
      description: t('portalVerifyDesc'),
      cta: t('portalVerifyCta'),
      accent: 'border-t-[#00703c]'
    },
    {
      to: '/student',
      icon: GraduationCap,
      title: t('portalCitizenTitle'),
      description: t('portalCitizenDesc'),
      cta: t('portalCitizenCta'),
      accent: 'border-t-[#005ea2]'
    },
    {
      to: '/admin',
      icon: Shield,
      title: t('portalAuthorityTitle'),
      description: t('portalAuthorityDesc'),
      cta: t('portalAuthorityCta'),
      accent: 'border-t-[#112e51]'
    }
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      {/* Civic Hero Banner with India Gate Background */}
      <section
        className="relative text-white border-b-4 border-[#dca72c] bg-cover bg-center"
        style={{ backgroundImage: "url('/images/india-gate-hero.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#244a7c]/90 via-[#29568f]/80 to-[#29568f]/55" />
        <div className="container relative py-16 md:py-24">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded bg-[#122643]/90 border border-[#c59b27]/60 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#ffbe2e]">
              <AshokaEmblem className="h-4 w-4" />
              <span>{t('heroBadge')}</span>
            </div>

            <h1 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl text-white">
              {t('heroTitle')}
            </h1>

            <p className="mb-8 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {t('heroDesc')}
            </p>

            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="bg-[#00703c] hover:bg-[#005a30] text-white font-semibold gap-2 rounded"
              >
                <Link to="/verify">
                  {t('ctaVerify')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="bg-white text-[#112e51] hover:bg-slate-100 font-semibold gap-2 rounded"
              >
                <Link to="/student">
                  <GraduationCap className="h-4 w-4" />
                  {t('ctaCitizen')}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-slate-400 bg-transparent text-white hover:bg-[#1a3f6b] hover:text-white font-semibold gap-2 rounded"
              >
                <Link to="/admin">
                  <Shield className="h-4 w-4" />
                  {t('ctaAuthority')}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Occoquan.gov-inspired "How Can We Help You?" Quick-Action Bar */}
      <section className="bg-[#f6f5f2] border-b border-border py-6">
        <div className="container">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { to: '/verify', icon: FileCheck, label: t('ctaVerify') },
              { to: '/student', icon: GraduationCap, label: t('ctaCitizen') },
              { to: '/admin', icon: Shield, label: t('ctaAuthority') },
              { to: '#welfare-schemes', icon: Landmark, label: t('schemesHeading').split('&')[0].trim() },
              { to: '/verify', icon: CheckCircle2, label: 'Tampering Check' }
            ].map((item, idx) => {
              const Icon = item.icon;
              const cardContent = (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#112e51] text-[#ffbe2e] group-hover:bg-[#005ea2] group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-[#112e51] group-hover:text-[#005ea2]">
                    {item.label}
                  </span>
                </>
              );
              const cardClassName = "group flex flex-col items-center justify-center gap-2 rounded-xl border border-[#dae1ea] bg-white p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#29568f] hover:shadow";

              if (item.to.startsWith('#')) {
                return (
                  <a
                    key={idx}
                    href={item.to}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(item.to.slice(1))?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={cardClassName}
                  >
                    {cardContent}
                  </a>
                );
              }

              return (
                <Link
                  key={idx}
                  to={item.to}
                  className={cardClassName}
                >
                  {cardContent}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Citizen-Friendly 3-Step Quick Guide */}
      <section className="bg-white border-b border-border py-6">
        <div className="container">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { title: t('step1Title'), desc: t('step1Desc') },
              { title: t('step2Title'), desc: t('step2Desc') },
              { title: t('step3Title'), desc: t('step3Desc') }
            ].map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-[#f7f9fc] p-4"
              >
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#005ea2] text-xs font-bold text-white">
                  {i + 1}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#112e51]">{step.title}</h3>
                  <p className="text-xs text-[#454d58] mt-0.5 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services & Portals Section */}
      <section className="py-12 bg-background">
        <div className="container">
          <div className="mb-8 border-b border-border pb-4">
            <h2 className="text-2xl font-bold text-[#112e51]">{t('servicesHeading')}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t('servicesSub')}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {portals.map((portal, index) => {
              const Icon = portal.icon;
              return (
                <Link key={index} to={portal.to} className="group block h-full">
                  <Card
                    className={`h-full bg-white border border-border border-t-4 ${portal.accent} shadow-sm transition-shadow hover:shadow-md`}
                  >
                    <CardHeader className="pb-3">
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded bg-[#eef1f4] text-[#112e51]">
                        <Icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="text-lg font-bold text-[#112e51] group-hover:text-[#005ea2] flex items-center justify-between">
                        <span>{portal.title}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <CardDescription className="text-sm text-[#454d58] leading-relaxed">
                        {portal.description}
                      </CardDescription>
                      <div className="text-sm font-semibold text-[#005ea2] group-hover:underline">
                        {portal.cta} →
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Welfare Schemes Directory with Red Fort Background */}
      <section
        id="welfare-schemes"
        className="relative py-14 border-t border-border bg-cover bg-center"
        style={{ backgroundImage: "url('/images/red-fort-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#244a7c]/85 via-[#29568f]/80 to-[#244a7c]/90" />
        <div className="container relative">
          <div className="mb-8 border-b border-white/25 pb-4">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Landmark className="h-6 w-6 text-[#dca72c]" />
              {t('schemesHeading')}
            </h2>
            <p className="text-sm text-slate-100 mt-1">{t('schemesSub')}</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Left Sidebar Filter Panel */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="rounded border border-[#cfd5dc] bg-white p-5 shadow-sm space-y-5">
                <div>
                  <label
                    htmlFor="scheme-search"
                    className="block text-xs font-bold uppercase tracking-wider text-[#112e51] mb-2"
                  >
                    {t('searchSchemesLabel')}
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="scheme-search"
                      value={schemeSearch}
                      onChange={(e) => setSchemeSearch(e.target.value)}
                      placeholder={t('searchSchemesPlaceholder')}
                      className="pl-9 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#112e51] mb-2">
                    {t('filterCertTypeLabel')}
                  </p>
                  <div className="space-y-1.5">
                    {(
                      [
                        { id: 'ALL', label: t('filterAll'), count: WELFARE_SCHEMES_CATALOG.length },
                        { id: 'BPL', label: t('filterBpl'), count: WELFARE_SCHEMES_CATALOG.filter((s) => s.requiredCertificate === 'BPL').length },
                        { id: 'CASTE', label: t('filterCaste'), count: WELFARE_SCHEMES_CATALOG.filter((s) => s.requiredCertificate === 'CASTE').length },
                        { id: 'ACADEMIC', label: t('filterAcademic'), count: WELFARE_SCHEMES_CATALOG.filter((s) => s.requiredCertificate === 'ACADEMIC').length }
                      ] as const
                    ).map((item) => {
                      const active = schemeFilter === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSchemeFilter(item.id)}
                          className={`w-full flex items-center justify-between rounded px-3 py-2 text-sm font-medium transition-colors text-left ${
                            active
                              ? 'bg-[#112e51] text-white'
                              : 'bg-[#f8fafc] text-[#1b1b1b] hover:bg-[#eef1f4]'
                          }`}
                        >
                          <span>{item.label}</span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded ${
                              active ? 'bg-[#005ea2] text-white' : 'bg-white border text-[#56606d]'
                            }`}
                          >
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded border-l-4 border-l-[#00703c] bg-[#f0f7f4] p-4 space-y-2">
                  <p className="text-xs font-bold text-[#112e51]">{t('alreadyHaveCertTitle')}</p>
                  <p className="text-xs text-[#454d58] leading-relaxed">{t('alreadyHaveCertDesc')}</p>
                  <Button
                    asChild
                    size="sm"
                    className="w-full bg-[#00703c] hover:bg-[#005a30] text-white font-semibold"
                  >
                    <Link to="/student">
                      {t('checkMyEligibility')}
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </aside>

            {/* Right Directory Listing */}
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-100 pb-1">
                <span>
                  {t('showingSchemes')}{' '}
                  <strong className="text-white">{filteredSchemes.length}</strong>{' '}
                  {t('ofSchemes')} {WELFARE_SCHEMES_CATALOG.length} {t('schemesWord')}
                </span>
                {(schemeFilter !== 'ALL' || schemeSearch.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSchemeFilter('ALL');
                      setSchemeSearch('');
                    }}
                    className="font-semibold text-[#ffbe2e] hover:underline"
                  >
                    {t('resetFilters')}
                  </button>
                )}
              </div>

              {filteredSchemes.length === 0 ? (
                <div className="rounded border border-[#cfd5dc] bg-white p-10 text-center text-sm text-muted-foreground">
                  {t('noSchemesFound')}
                </div>
              ) : (
                <div className="divide-y divide-[#dfe1e2] rounded border border-[#cfd5dc] bg-white shadow-sm">
                  {filteredSchemes.map((scheme) => (
                    <div
                      key={scheme.id}
                      className="p-5 transition-colors hover:bg-[#f8fafc] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#005ea2]">
                            {isHi ? scheme.nameHi : scheme.name}
                          </h3>
                          <Badge
                            variant="outline"
                            className="bg-[#f0f4f8] text-[#112e51] border-[#cfd5dc] text-[11px] font-semibold"
                          >
                            {isHi ? scheme.categoryTagHi : scheme.categoryTag}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="bg-white text-[#56606d] border-[#cfd5dc] text-[11px]"
                          >
                            {scheme.requiredCertificate}
                          </Badge>
                        </div>
                        <p className="text-xs font-medium text-[#56606d]">
                          {isHi ? scheme.ministryHi : scheme.ministry}
                        </p>
                        <p className="text-sm text-[#1b1b1b] pt-1">
                          {isHi ? scheme.benefitHi : scheme.benefit}
                        </p>
                        <p className="text-xs text-[#00703c] font-semibold pt-0.5">
                          {isHi ? scheme.eligibilityReasonHi : scheme.eligibilityReason}
                        </p>
                      </div>

                      <div className="sm:pt-1 flex-shrink-0">
                        <a
                          href={scheme.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded border border-[#005ea2] px-3 py-1.5 text-xs font-semibold text-[#005ea2] hover:bg-[#005ea2] hover:text-white transition-colors"
                        >
                          {t('checkOfficialEligibility')}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Compliance Standards */}
      <section className="border-y border-border bg-white py-14">
        <div className="container">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[#112e51]">{t('pillarsHeading')}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t('pillarsSub')}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {pillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <div key={index} className="rounded border border-border bg-[#f8fafc] p-6">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded bg-[#112e51] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#112e51] mb-2">{pillar.title}</h3>
                  <p className="text-sm text-[#454d58] leading-relaxed">{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Official Civic Footer */}
      <footer className="mt-auto bg-[#29568f] text-slate-100 border-t-4 border-[#dca72c] py-10">
        <div className="container flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <AshokaEmblem className="h-6 w-6 text-[#ffbe2e]" />
              <span className="text-base font-bold text-white">{t('brandTitle')}</span>
            </div>
            <p className="text-xs text-slate-300 max-w-md">{t('brandSubtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-semibold">
            <Link to="/verify" className="hover:text-[#ffbe2e]">{t('navVerify')}</Link>
            <Link to="/student" className="hover:text-[#ffbe2e]">{t('navCitizen')}</Link>
            <Link to="/admin" className="hover:text-[#ffbe2e]">{t('navAuthority')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
