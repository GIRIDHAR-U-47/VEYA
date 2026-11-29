import React, { useEffect, useState, useCallback } from 'react';
import { Mic, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../lib/api';

function formatResultLabel(intent, statusText) {
  if (intent === 'DOSE_TAKEN') return { label: 'Taken', cls: 'bg-[#22C55E]/15 text-[#22C55E]' };
  if (intent === 'DELAY_REQUESTED' || intent === 'FOOD_NOT_EATEN') {
    return { label: 'Delayed', cls: 'bg-[#F59E0B]/15 text-[#F59E0B]' };
  }
  if (intent === 'DOSE_NOT_TAKEN') return { label: 'Not Taken', cls: 'bg-[#EF4444]/15 text-[#EF4444]' };
  if (intent === 'REPORT_SYMPTOM') return { label: 'Symptom Reported', cls: 'bg-[#EF4444]/15 text-[#EF4444]' };
  return { label: statusText || 'Recorded', cls: 'bg-[#101010] text-[#A1A1AA]' };
}

export default function ActivityAlertsPage() {
  const [activeTab, setActiveTab] = useState('voice');
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (silent = false) => {
    try {
      const [hRes, aRes] = await Promise.all([
        apiRequest('/api/voice/history'),
        apiRequest('/api/alerts')
      ]);
      setHistory(hRes.history || []);
      setAlerts(aRes.alerts || []);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
    const timer = setInterval(() => loadAll(true), 3000);
    const onFocus = () => loadAll(true);
    const onStorage = (e) => {
      if (e.key === 'dawai_saathi_sync_ts') loadAll(true);
    };
    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('dawai_saathi_sync');
      channel.onmessage = () => loadAll(true);
    }
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, [loadAll]);

  const handleAcknowledge = async (alertId) => {
    await apiRequest(`/api/alerts/${alertId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'acknowledged' })
    });
    loadAll(true);
  };

  const openAlertsCount = alerts.filter((a) => a.status === 'open').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Activity &amp; Alerts</h1>
        <p className="text-sm text-[#A1A1AA]">
          Review parent voice responses and acknowledge reported health concerns.
        </p>
      </div>

      {/* Two Simple Tabs */}
      <div className="flex gap-2 border-b border-[#2B2B2B] pb-3">
        <button
          onClick={() => setActiveTab('voice')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === 'voice'
              ? 'bg-[#0F9B83] text-white'
              : 'bg-[#181818] border border-[#2B2B2B] text-[#A1A1AA] hover:text-white'
          }`}
        >
          <Mic className="w-4 h-4" />
          Voice Activity ({history.length})
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
            activeTab === 'alerts'
              ? 'bg-[#0F9B83] text-white'
              : 'bg-[#181818] border border-[#2B2B2B] text-[#A1A1AA] hover:text-white'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Health Alerts
          {openAlertsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[11px] font-semibold">
              {openAlertsCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-[#A1A1AA]">Loading activity...</div>
      ) : activeTab === 'voice' ? (
        /* TAB 1: Voice Activity */
        history.length === 0 ? (
          <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-8 text-center text-sm text-[#A1A1AA]">
            No parent voice interactions recorded yet.
          </div>
        ) : (
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#2B2B2B] bg-[#101010] text-xs text-[#A1A1AA]">
                    <th className="px-4 py-3 font-medium">Parent Name</th>
                    <th className="px-4 py-3 font-medium">Medicine</th>
                    <th className="px-4 py-3 font-medium">Recognized Spoken Response</th>
                    <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                    <th className="px-4 py-3 font-medium text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2B2B]">
                  {history.map((item) => {
                    const badge = formatResultLabel(item.detectedIntent, item.confirmationStatus);
                    return (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-white font-medium">
                          {item.parentName}
                          {item.isDemo && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#F59E0B]">
                              Demo
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#A1A1AA]">{item.medicineName}</td>
                        <td className="px-4 py-3 text-white">“{item.recognizedText}”</td>
                        <td className="px-4 py-3 text-xs text-[#A1A1AA] whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* TAB 2: Health Alerts */
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#181818] border border-[#2B2B2B] flex items-start gap-2.5 text-xs text-[#A1A1AA]">
            <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
            <span>
              This prototype records and displays reported symptoms (such as dizziness, chest pain, and breathing difficulty). It does not dispatch emergency services.
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-8 text-center text-sm text-[#A1A1AA]">
              No health alerts reported.
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => {
                const isSerious = alert.severity === 'critical' || alert.status === 'open';
                return (
                  <div
                    key={alert.id}
                    className={`bg-[#181818] border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 ${
                      alert.severity === 'critical' && alert.status === 'open'
                        ? 'border-[#EF4444]'
                        : isSerious
                          ? 'border-[#F59E0B]/60'
                          : 'border-[#2B2B2B]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <AlertTriangle
                          className={`w-4 h-4 ${
                            alert.severity === 'critical' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                          }`}
                        />
                        <span className="text-base font-semibold text-white">{alert.parentName}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-medium uppercase ${
                            alert.severity === 'critical'
                              ? 'bg-[#EF4444]/15 text-[#EF4444]'
                              : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-medium capitalize ${
                            alert.status === 'open'
                              ? 'bg-[#EF4444]/15 text-[#EF4444]'
                              : 'bg-[#22C55E]/15 text-[#22C55E]'
                          }`}
                        >
                          {alert.status}
                        </span>
                        {alert.isDemo && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#F59E0B]">
                            Demo
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-white">Reported symptom: “{alert.symptom}”</p>
                      <p className="text-xs text-[#A1A1AA]">
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {alert.status === 'open' ? (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="px-4 py-2 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-xs font-medium text-white transition"
                      >
                        Acknowledge
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#22C55E]">
                        <CheckCircle2 className="w-4 h-4" /> Acknowledged
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
