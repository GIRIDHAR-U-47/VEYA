import React, { useState, useEffect } from 'react';
import { AppState } from './types';
import { loadAppState, STATE_CHANGE_EVENT } from './services/storage';
import { Navbar } from './components/Navbar';
import { ParentHome } from './components/ParentHome';
import { CaregiverDashboard } from './components/CaregiverDashboard';

export type LanguageCode = 'en' | 'ta' | 'hi' | 'kn';

const LANG_STORAGE_KEY = 'veya_preferred_lang_v1';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [language, setLanguage] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'ta' || saved === 'hi' || saved === 'kn') {
        return saved;
      }
    }
    return 'en';
  });

  const handleLanguageChange = (lang: LanguageCode) => {
    setLanguage(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };
  const [activePage, setActivePage] = useState<'parent' | 'caregiver'>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('caregiver') || hash.includes('family')) return 'caregiver';
    }
    return 'parent';
  });

  // Listen to state changes from other components, tabs, or voice engine
  useEffect(() => {
    const handleStateUpdate = (e: any) => {
      if (e.detail) {
        setAppState({ ...e.detail });
      } else {
        setAppState(loadAppState());
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'veya_medicine_app_state_v1' || !e.key) {
        setAppState(loadAppState());
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('caregiver') || hash.includes('family')) {
        setActivePage('caregiver');
      } else {
        setActivePage('parent');
      }
    };

    window.addEventListener(STATE_CHANGE_EVENT, handleStateUpdate);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.removeEventListener(STATE_CHANGE_EVENT, handleStateUpdate);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const handlePageChange = (page: 'parent' | 'caregiver') => {
    setActivePage(page);
    window.location.hash = page === 'caregiver' ? '#caregiver' : '#parent';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStateChange = (newState: AppState) => {
    setAppState(newState);
  };

  return (
    <div className="min-h-screen bg-[#FDF7E7] text-[#1C2A39] flex flex-col font-sans selection:bg-[#0D665C] selection:text-white">
      {/* Top Header & Mobile Bottom Navigation */}
      <Navbar
        activePage={activePage}
        onNavigate={handlePageChange}
        appState={appState}
        language={language}
        onLanguageChange={handleLanguageChange}
      />

      {/* Main Content Area: Exactly 2 Webpages */}
      <main className="flex-1 pb-24 md:pb-12">
        {activePage === 'parent' ? (
          <ParentHome
            appState={appState}
            onStateChange={handleStateChange}
            language={language}
          />
        ) : (
          <CaregiverDashboard appState={appState} onStateChange={handleStateChange} />
        )}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-[#DFD8C2] bg-[#FFFDF8] py-5 text-center text-xs text-[#5A6B7C]">
        <div className="max-w-6xl mx-auto px-4 flex flex-row items-center justify-between gap-3">
          <p className="font-extrabold tracking-[0.18em] text-[#0D665C]">
            VEYA
          </p>
          <div className="flex items-center gap-4 text-[#0D665C]">
            <button
              onClick={() => handlePageChange('parent')}
              className="hover:underline font-semibold cursor-pointer"
            >
              Parent Home
            </button>
            <span className="text-[#DFD8C2]">•</span>
            <button
              onClick={() => handlePageChange('caregiver')}
              className="hover:underline font-semibold cursor-pointer"
            >
              Caregiver Dashboard
            </button>
          </div>
          <p className="text-[#5A6B7C]">
            VEYA is not a doctor. Ask your doctor about dosage.
          </p>
        </div>
      </footer>
    </div>
  );
}
