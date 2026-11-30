import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Pill,
  Clock,
  Activity,
  User,
  LogOut,
  Menu,
  X,
  Mic,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

const NAV_ITEMS = [
  { to: '/family', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/family/parents', label: 'My Parents', icon: Users },
  { to: '/family/medicines', label: 'Medicines', icon: Pill },
  { to: '/family/reminders', label: 'Reminders', icon: Clock },
  { to: '/family/activity', label: 'Activity & Alerts', icon: Activity }
];

export default function DashboardLayout() {
  const { caregiver, logout, refreshCaregiver } = useAuth();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (caregiver) {
      setProfileName(caregiver.fullName || '');
      setProfileMobile(caregiver.mobileNumber || '');
    }
  }, [caregiver]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSaved(false);
    try {
      await apiRequest('/api/auth/settings', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: profileName,
          mobileNumber: profileMobile
        })
      });
      await refreshCaregiver();
      setProfileSaved(true);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#E8DFCF]">
        <div className="text-lg font-black tracking-wider text-[#0F766E]">VEYA</div>
        <div className="text-xs text-[#5A6B82] mt-0.5 font-medium">Dawai Saathi · Family</div>
        {caregiver?.isDemo && (
          <div className="mt-3 inline-block px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[11px] font-semibold text-[#B45309]">
            Demo Mode
          </div>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#5A6B82] hover:text-[#1B2838] hover:bg-white/70'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E8DFCF] space-y-1">
        <button
          onClick={() => {
            setProfileSaved(false);
            setProfileOpen(true);
            setMobileNavOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A6B82] hover:text-[#1B2838] hover:bg-white/70 transition text-left cursor-pointer"
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="truncate">{caregiver?.fullName || 'Profile'}</span>
        </button>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A6B82] hover:text-[#991B1B] hover:bg-[#FDF2F2] transition text-left cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1B2838] flex">
      <aside className="hidden lg:block w-60 shrink-0 bg-[#F4EFE4] border-r border-[#E8DFCF] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1B2838]/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-[#F4EFE4] border-r border-[#E8DFCF] h-full z-10">
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 p-1.5 rounded-lg text-[#5A6B82] hover:text-[#1B2838]"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#FAF6EE]/95 backdrop-blur border-b border-[#E8DFCF] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white border border-[#E8DFCF] text-[#1B2838]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-[#5A6B82] hidden sm:inline">
              Your Parents&apos; Health Companion. A Caring Voice, Even When You&apos;re Away.
            </span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E6F3F0] border border-[#B7D7CE] hover:bg-[#d5ebe6] text-xs font-bold text-[#0F766E] transition"
          >
            <Mic className="w-3.5 h-3.5" />
            Parent Voice Screen
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Editable Caregiver Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B2838]/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E8DFCF] rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1B2838]">Caregiver Profile</h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="text-[#5A6B82] hover:text-[#1B2838]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={caregiver?.email || ''}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4EFE4] border border-[#E8DFCF] text-sm text-[#5A6B82]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={profileMobile}
                  onChange={(e) => setProfileMobile(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                />
              </div>
            </div>

            {profileSaved && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#167A44]">
                <CheckCircle2 className="w-4 h-4" /> Profile updated!
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex-1 py-2 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] text-sm font-semibold text-[#5A6B82]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="flex-1 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-sm font-semibold text-white cursor-pointer"
              >
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
