import React from 'react';
import { Heart, Activity } from 'lucide-react';
import { AppState } from '../types';
import { LanguageCode } from '../App';

interface NavbarProps {
  activePage: 'parent' | 'caregiver';
  onNavigate: (page: 'parent' | 'caregiver') => void;
  appState: AppState;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
}

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  appState,
  language,
  onLanguageChange,
}) => {
  return (
    <>
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-[#FDF7E7]/95 backdrop-blur-md border-b border-[#EAE2CC]">
        <div className="max-w-6xl mx-auto px-4 h-16 md:h-18 flex items-center justify-between gap-3">
          {/* Brand Wordmark matching reference image */}
          <button
            onClick={() => onNavigate('parent')}
            className="flex items-center gap-2 cursor-pointer group text-left"
          >
            <span className="font-black text-2xl md:text-[26px] text-[#0D665C] tracking-[0.2em] group-hover:opacity-85 transition">
              VEYA
            </span>
          </button>

          {/* Right Controls: Compact Language Pills + Desktop 2-Page Switcher */}
          <div className="flex items-center gap-2 md:gap-4">
            {/* Compact Language Pill Selector (EN / தமிழ் / हिंदी / ಕನ್ನಡ) */}
            <div className="flex items-center gap-1" role="group" aria-label="Select Language">
              {LANGUAGES.map((lang) => {
                const isActive = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => onLanguageChange(lang.code)}
                    className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 border whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0D665C] text-white border-[#0D665C] shadow-xs'
                        : 'bg-white/70 text-[#0D665C] border-[#0D665C]/40 hover:bg-[#0D665C]/10'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            {/* Desktop 2-Page Switcher */}
            <nav className="hidden md:flex items-center gap-1 bg-white/80 p-1 rounded-full border border-[#DFD8C2]">
              <button
                onClick={() => onNavigate('parent')}
                className={`px-4 py-1.5 rounded-full text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activePage === 'parent'
                    ? 'bg-[#0D665C] text-white shadow-xs'
                    : 'text-[#1C2A39] hover:bg-[#FDF7E7]'
                }`}
              >
                <Heart className="w-4 h-4" />
                <span>Parent Home</span>
              </button>

              <button
                onClick={() => onNavigate('caregiver')}
                className={`relative px-4 py-1.5 rounded-full text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activePage === 'caregiver'
                    ? 'bg-[#0D665C] text-white shadow-xs'
                    : 'text-[#1C2A39] hover:bg-[#FDF7E7]'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Caregiver Dashboard</span>

                {appState.emergencyActive && (
                  <span className="flex h-2.5 w-2.5 relative ml-0.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                  </span>
                )}
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Bottom Navigation Bar (Thumb-friendly) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#FFFDF8]/95 backdrop-blur-lg border-t border-[#DFD8C2] shadow-[0_-4px_20px_rgba(28,42,57,0.06)] pb-safe"
      >
        <div className="grid grid-cols-2 gap-2.5 px-3 py-2">
          <button
            onClick={() => onNavigate('parent')}
            className={`py-2.5 px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
              activePage === 'parent'
                ? 'bg-[#0D665C] text-white shadow-sm'
                : 'text-[#0D665C] bg-[#FDF7E7] border border-[#DFD8C2]'
            }`}
          >
            <Heart className="w-5 h-5" />
            <span className="text-xs font-extrabold tracking-tight">Parent Home</span>
          </button>

          <button
            onClick={() => onNavigate('caregiver')}
            className={`relative py-2.5 px-3 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
              activePage === 'caregiver'
                ? 'bg-[#0D665C] text-white shadow-sm'
                : 'text-[#0D665C] bg-[#FDF7E7] border border-[#DFD8C2]'
            }`}
          >
            <div className="relative">
              <Activity className="w-5 h-5" />
              {appState.emergencyActive && (
                <span className="absolute -top-1 -right-2 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600 border border-white"></span>
                </span>
              )}
            </div>
            <span className="text-xs font-extrabold tracking-tight">Caregiver</span>
          </button>
        </div>
      </nav>
    </>
  );
};
