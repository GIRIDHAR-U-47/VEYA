import React, { useState } from 'react';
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
  Mic
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/family', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/family/parents', label: 'My Parents', icon: Users },
  { to: '/family/medicines', label: 'Medicines', icon: Pill },
  { to: '/family/reminders', label: 'Reminders', icon: Clock },
  { to: '/family/activity', label: 'Activity & Alerts', icon: Activity }
];

export default function DashboardLayout() {
  const { caregiver, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-[#2B2B2B]">
        <div className="text-base font-semibold text-white tracking-tight">Dawai Saathi</div>
        <div className="text-xs text-[#A1A1AA] mt-0.5">Family Dashboard</div>
        {caregiver?.isDemo && (
          <div className="mt-3 inline-block px-2 py-0.5 rounded bg-[#181818] border border-[#2B2B2B] text-[11px] text-[#F59E0B]">
            Demo Mode
          </div>
        )}
      </div>

      {/* Only 5 Main Sections */}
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
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#0F9B83]/15 text-[#0F9B83] border border-[#0F9B83]/30'
                    : 'text-[#A1A1AA] hover:text-white hover:bg-[#181818]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom of Sidebar: Profile & Logout */}
      <div className="p-3 border-t border-[#2B2B2B] space-y-1">
        <button
          onClick={() => {
            setProfileOpen(true);
            setMobileNavOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A1A1AA] hover:text-white hover:bg-[#181818] transition text-left"
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="truncate">{caregiver?.fullName || 'Profile'}</span>
        </button>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#A1A1AA] hover:text-[#EF4444] hover:bg-[#181818] transition text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090909] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-[#101010] border-r border-[#2B2B2B] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-[#101010] border-r border-[#2B2B2B] h-full z-10">
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 p-1.5 rounded-lg text-[#A1A1AA] hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#090909]/95 border-b border-[#2B2B2B] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#181818] border border-[#2B2B2B] text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs text-[#A1A1AA] hidden sm:inline">
              Your Parents&apos; Health Companion. A Caring Voice, Even When You&apos;re Away.
            </span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181818] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs font-medium text-white transition"
          >
            <Mic className="w-3.5 h-3.5 text-[#0F9B83]" />
            Parent Voice Screen
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Simple Caregiver Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Caregiver Profile</h2>
              <button onClick={() => setProfileOpen(false)} className="text-[#A1A1AA] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="p-3 rounded-xl bg-[#101010] border border-[#2B2B2B]">
                <div className="text-xs text-[#A1A1AA]">Name</div>
                <div className="text-white font-medium mt-0.5">{caregiver?.fullName}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#101010] border border-[#2B2B2B]">
                <div className="text-xs text-[#A1A1AA]">Email</div>
                <div className="text-white font-medium mt-0.5">{caregiver?.email}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#101010] border border-[#2B2B2B]">
                <div className="text-xs text-[#A1A1AA]">Mobile</div>
                <div className="text-white font-medium mt-0.5">{caregiver?.mobileNumber || 'Not provided'}</div>
              </div>
            </div>
            <button
              onClick={() => setProfileOpen(false)}
              className="w-full py-2 rounded-xl bg-[#0F9B83] text-sm font-medium text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
