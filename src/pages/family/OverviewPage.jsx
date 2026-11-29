import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserPlus,
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../../lib/api';

const LANG_LABEL = {
  'ta-IN': 'Tamil',
  'hi-IN': 'Hindi',
  'en-IN': 'English',
  'te-IN': 'Telugu'
};

const STATUS_BADGE = {
  taken: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30',
  pending: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30',
  delayed: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30',
  missed: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30',
  not_taken: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30'
};

export default function OverviewPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      const res = await apiRequest('/api/dashboard');
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
    const timer = setInterval(() => loadDashboard(true), 3000);
    const onFocus = () => loadDashboard(true);
    const onStorage = (e) => {
      if (e.key === 'dawai_saathi_sync_ts') loadDashboard(true);
    };
    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('dawai_saathi_sync');
      channel.onmessage = () => loadDashboard(true);
    }
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[#A1A1AA] py-12 justify-center">
        <RefreshCw className="w-4 h-4 animate-spin text-[#0F9B83]" />
        Loading Dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-sm text-[#EF4444]">
        {error}
      </div>
    );
  }

  const m = data?.metrics || {};
  const stats = [
    { label: 'Registered Parents', value: m.totalParents ?? 0, icon: Users, color: 'text-white' },
    { label: 'Doses Taken', value: m.takenToday ?? 0, icon: CheckCircle2, color: 'text-[#22C55E]' },
    { label: 'Pending Doses', value: m.pendingToday ?? 0, icon: Clock, color: 'text-[#F59E0B]' },
    { label: 'Health Alerts', value: m.activeAlerts ?? 0, icon: AlertTriangle, color: 'text-[#EF4444]' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="text-sm text-[#A1A1AA]">
            Monitor parent medicine confirmations and voice updates.
          </p>
        </div>

        <Link
          to="/family/parents?add=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white transition"
        >
          <UserPlus className="w-4 h-4" /> Add Parent
        </Link>
      </div>

      {/* 4 Essential Statistic Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A1A1AA]">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className={`text-2xl font-semibold ${card.color}`}>{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Registered Parents */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">Registered Parents</h2>
        {data?.parents?.length === 0 ? (
          <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[#A1A1AA]">No parents registered yet. Add your mother or father to begin.</p>
            <Link
              to="/family/parents?add=1"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F9B83] text-sm font-medium text-white"
            >
              <UserPlus className="w-4 h-4" /> Add Parent
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.parents.map((p) => (
              <div
                key={p.id}
                className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{p.fullName}</h3>
                      {p.isDemo && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#F59E0B]">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      {p.relationship} · Age {p.age} · {LANG_LABEL[p.preferredLanguage] || p.preferredLanguage}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-semibold text-[#0F9B83]">{p.todayAdherence}%</div>
                    <div className="text-[11px] text-[#A1A1AA]">Today&apos;s adherence</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs bg-[#101010] border border-[#2B2B2B] rounded-xl px-3.5 py-2.5">
                  <span className="text-[#A1A1AA]">Pending doses today</span>
                  <span className="font-semibold text-white">{p.todayPending}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/family/parents?view=${p.id}`)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs font-medium text-white transition"
                  >
                    View Profile
                  </button>
                  <button
                    onClick={() => navigate(`/family/parents?edit=${p.id}`)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs font-medium text-white transition"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Today's Medicine Activity & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Today&apos;s Medicine Activity</h2>
            <Link to="/family/reminders" className="text-xs text-[#0F9B83] hover:underline">
              Manage Reminders →
            </Link>
          </div>

          {data?.timeline?.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-6 text-center">
              No scheduled medicines for today yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#2B2B2B] text-xs text-[#A1A1AA]">
                    <th className="pb-2.5 font-medium">Medicine</th>
                    <th className="pb-2.5 font-medium">Parent</th>
                    <th className="pb-2.5 font-medium">Scheduled Time</th>
                    <th className="pb-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B2B]">
                  {data.timeline.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3">
                        <div className="text-white font-medium">{row.medicineName}</div>
                        {row.note && <div className="text-[11px] text-[#A1A1AA] truncate max-w-[260px]">{row.note}</div>}
                      </td>
                      <td className="py-3 text-[#A1A1AA]">{row.parentName}</td>
                      <td className="py-3 text-[#A1A1AA] whitespace-nowrap">{row.scheduledTime}</td>
                      <td className="py-3 text-right">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
                            STATUS_BADGE[row.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {row.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent Activity</h2>
            <Link to="/family/activity" className="text-xs text-[#0F9B83] hover:underline">
              View all →
            </Link>
          </div>

          {data?.recentActivity?.length === 0 ? (
            <p className="text-sm text-[#A1A1AA] py-6 text-center">
              No recent parent voice responses yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#101010] border border-[#2B2B2B] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{act.parentName}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        act.detectedIntent === 'REPORT_SYMPTOM' ? 'text-[#EF4444]' : 'text-[#0F9B83]'
                      }`}
                    >
                      {act.confirmationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-[#E4E4E7]">“{act.recognizedText}”</p>
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>{act.medicineName}</span>
                    <span>
                      {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
