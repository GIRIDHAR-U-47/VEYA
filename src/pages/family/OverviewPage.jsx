import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserPlus,
  RefreshCw,
  Mic
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { broadcastSync, subscribeSync } from '../../lib/sync';

const LANG_LABEL = {
  'ta-IN': 'Tamil',
  'hi-IN': 'Hindi',
  'en-IN': 'English',
  'te-IN': 'Telugu'
};

const STATUS_BADGE = {
  taken: 'bg-[#E8F5EE] text-[#167A44] border-[#BBE5CB]',
  pending: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  delayed: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  missed: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]',
  not_taken: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]'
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
    const unsub = subscribeSync(() => loadDashboard(true));
    return () => {
      clearInterval(timer);
      unsub();
    };
  }, [loadDashboard]);

  const handleDoseStatusChange = async (dose, newStatus) => {
    await apiRequest(`/api/doses/${dose.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });
    broadcastSync('dose_updated', dose.parentId);
    loadDashboard(true);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[#5A6B82] py-12 justify-center">
        <RefreshCw className="w-4 h-4 animate-spin text-[#0F766E]" />
        Loading Dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-[#FDF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
        {error}
      </div>
    );
  }

  const m = data?.metrics || {};
  const stats = [
    { label: 'Registered Parents', value: m.totalParents ?? 0, icon: Users, color: 'text-[#1B2838]' },
    { label: 'Doses Taken', value: m.takenToday ?? 0, icon: CheckCircle2, color: 'text-[#167A44]' },
    { label: 'Pending Doses', value: m.pendingToday ?? 0, icon: Clock, color: 'text-[#B45309]' },
    { label: 'Health Alerts', value: m.activeAlerts ?? 0, icon: AlertTriangle, color: 'text-[#991B1B]' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B2838]">Dashboard</h1>
          <p className="text-sm text-[#5A6B82]">
            Monitor parent medicine confirmations and voice updates.
          </p>
        </div>

        <Link
          to="/family/parents?add=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-sm font-semibold text-white transition"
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
              className="bg-white border border-[#E8DFCF] rounded-2xl p-4 space-y-2 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5A6B82]">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Registered Parents */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#1B2838]">Registered Parents</h2>
        {data?.parents?.length === 0 ? (
          <div className="bg-white border border-dashed border-[#D8CFC0] rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[#5A6B82]">No parents registered yet. Add your mother or father to begin.</p>
            <Link
              to="/family/parents?add=1"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F766E] text-sm font-semibold text-white"
            >
              <UserPlus className="w-4 h-4" /> Add Parent
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.parents.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E8DFCF] rounded-2xl p-5 space-y-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#1B2838]">{p.fullName}</h3>
                      {p.isDemo && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-semibold">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A6B82] mt-0.5">
                      {p.relationship} · Age {p.age} · {LANG_LABEL[p.preferredLanguage] || p.preferredLanguage}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-bold text-[#0F766E]">{p.todayAdherence}%</div>
                    <div className="text-[11px] text-[#5A6B82]">Today&apos;s adherence</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs bg-[#FAF6EE] border border-[#E8DFCF] rounded-xl px-3.5 py-2.5">
                  <span className="text-[#5A6B82]">Pending doses today</span>
                  <span className="font-bold text-[#1B2838]">{p.todayPending}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => navigate(`/family/parents?view=${p.id}`)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] hover:border-[#0F766E] text-xs font-semibold text-[#1B2838] transition cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    onClick={() => navigate(`/family/parents?edit=${p.id}`)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] hover:border-[#0F766E] text-xs font-semibold text-[#1B2838] transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <Link
                    to={`/?parentId=${p.id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#E6F3F0] border border-[#B7D7CE] hover:bg-[#d5ebe6] text-xs font-bold text-[#0F766E] ml-auto transition"
                  >
                    <Mic className="w-3.5 h-3.5" /> Voice Screen
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Today's Medicine Activity & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-white border border-[#E8DFCF] rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1B2838]">Today&apos;s Medicine Activity</h2>
            <Link to="/family/reminders" className="text-xs font-semibold text-[#0F766E] hover:underline">
              Manage Reminders →
            </Link>
          </div>

          {data?.timeline?.length === 0 ? (
            <p className="text-sm text-[#5A6B82] py-6 text-center">
              No scheduled medicines for today yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8DFCF] text-xs text-[#5A6B82]">
                    <th className="pb-2.5 font-semibold">Medicine</th>
                    <th className="pb-2.5 font-semibold">Parent</th>
                    <th className="pb-2.5 font-semibold">Scheduled Time</th>
                    <th className="pb-2.5 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9DC]">
                  {data.timeline.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3">
                        <div className="text-[#1B2838] font-semibold">{row.medicineName}</div>
                        {row.note && <div className="text-[11px] text-[#5A6B82] truncate max-w-[260px]">{row.note}</div>}
                      </td>
                      <td className="py-3 text-[#5A6B82]">{row.parentName}</td>
                      <td className="py-3 text-[#5A6B82] whitespace-nowrap">{row.scheduledTime}</td>
                      <td className="py-3 text-right">
                        <select
                          aria-label={`Status for ${row.medicineName}`}
                          value={row.status}
                          onChange={(e) => handleDoseStatusChange(row, e.target.value)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border capitalize cursor-pointer ${
                            STATUS_BADGE[row.status] || STATUS_BADGE.pending
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="taken">Taken</option>
                          <option value="delayed">Delayed</option>
                          <option value="not_taken">Not taken</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E8DFCF] rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1B2838]">Recent Activity</h2>
            <Link to="/family/activity" className="text-xs font-semibold text-[#0F766E] hover:underline">
              View all →
            </Link>
          </div>

          {data?.recentActivity?.length === 0 ? (
            <p className="text-sm text-[#5A6B82] py-6 text-center">
              No recent parent voice responses yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1B2838]">{act.parentName}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        act.detectedIntent === 'REPORT_SYMPTOM' ? 'text-[#991B1B]' : 'text-[#0F766E]'
                      }`}
                    >
                      {act.confirmationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-[#1B2838]">“{act.recognizedText}”</p>
                  <div className="flex items-center justify-between text-[11px] text-[#5A6B82]">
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
