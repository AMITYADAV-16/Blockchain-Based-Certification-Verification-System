import { Link, useLocation } from 'react-router-dom';
import { Shield, GraduationCap, CheckCircle, Menu, X, Lock, Home, Globe } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AshokaEmblem } from '@/components/AshokaEmblem';
import { useLanguage, LanguageCode } from '@/contexts/LanguageContext';

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();

  const navLinks = [
    { to: '/', label: t('navHome'), icon: Home },
    { to: '/verify', label: t('navVerify'), icon: CheckCircle },
    { to: '/student', label: t('navCitizen'), icon: GraduationCap },
    { to: '/admin', label: t('navAuthority'), icon: Shield },
  ];

  return (
    <header className="sticky top-0 z-50 w-full shadow-sm">
      {/* Official Trust Banner (USWDS / GOV.UK style) */}
      <div className="bg-[#f0f0f0] border-b border-[#dfe1e2] text-[#1b1b1b]">
        <div className="container flex h-8 items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <AshokaEmblem className="h-4 w-4 text-[#000080]" />
            <span className="font-medium">{t('trustBanner')}</span>
            <span className="hidden sm:inline text-[#565c65]">
              • {t('trustTag')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-[#00703c] font-semibold">
              <Lock className="h-3 w-3" />
              <span>{t('verifiedTrustLayer')}</span>
            </div>
            <div className="flex items-center gap-1 border-l border-[#cfd5dc] pl-3">
              <Globe className="h-3 w-3 text-[#112e51]" />
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'hi', label: 'हिन्दी' }
                ] as { code: LanguageCode; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[11px] font-semibold transition-colors',
                    language === lang.code
                      ? 'bg-[#112e51] text-white'
                      : 'text-[#454d58] hover:bg-slate-200'
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Civic Navy Navigation Bar (lighter civic blue) */}
      <nav className="bg-[#29568f] text-white border-b-4 border-[#dca72c]">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#000080] shadow-sm p-1">
              <AshokaEmblem className="h-8 w-8" />
            </div>
            <div className="leading-tight">
              <div className="text-base sm:text-lg font-bold tracking-tight text-white">
                {t('brandTitle')}
              </div>
              <div className="hidden sm:block text-[11px] uppercase tracking-wider text-slate-300">
                {t('brandSubtitle')}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={cn(
                    'flex items-center gap-2 whitespace-nowrap px-3.5 py-2 text-sm font-semibold transition-colors rounded-t',
                    isActive
                      ? 'bg-[#122643] text-[#ffbe2e] border-b-2 border-[#c59b27]'
                      : 'text-slate-100 hover:bg-[#244675] hover:text-white'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-white hover:bg-[#1a3f6b] hover:text-white"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="border-t border-[#1d4473] bg-[#0e2644] p-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded px-3.5 py-2.5 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-[#005ea2] text-white border-l-4 border-[#ffbe2e]'
                        : 'text-slate-200 hover:bg-[#1a3f6b] hover:text-white'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
