import React, { useEffect, useState, useCallback } from 'react';
import { Mic, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { broadcastSync, subscribeSync } from '../../lib/sync';

function formatResultLabel(intent, statusText) {
  if (intent === 'DOSE_TAKEN') return { label: 'Taken', cls: 'bg-[#E8F5EE] text-[#167A44] border-[#BBE5CB]' };
  if (intent === 'DELAY_REQUESTED' || intent === 'FOOD_NOT_EATEN') {
    return { label: 'Delayed', cls: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]' };
  }
  if (intent === 'DOSE_NOT_TAKEN') return { label: 'Not Taken', cls: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]' };
  if (intent === 'REPORT_SYMPTOM') return { label: 'Symptom Reported', cls: 'bg-[#FDF2F2] text-[#991B1B] border-[#FECACA]' };
  return { label: statusText || 'Recorded', cls: 'bg-[#FAF6EE] text-[#5A6B82] border-[#E8DFCF]' };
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
    const unsub = subscribeSync(() => loadAll(true));
    return () => {
      clearInterval(timer);
      unsub();
    };
  }, [loadAll]);

  const handleUpdateAlertStatus = async (alert, status) => {
    await apiRequest(`/api/alerts/${alert.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    broadcastSync('alert_updated', alert.parentId);
    loadAll(true);
  };

  const openAlertsCount = alerts.filter((a) => a.status === 'open').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1B2838]">Activity &amp; Alerts</h1>
        <p className="text-sm text-[#5A6B82]">
          Review parent voice responses and acknowledge reported health concerns.
        </p>
      </div>

      <div className="flex gap-2 border-b border-[#E8DFCF] pb-3">
        <button
          onClick={() => setActiveTab('voice')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === 'voice'
              ? 'bg-[#0F766E] text-white'
              : 'bg-white border border-[#E8DFCF] text-[#5A6B82] hover:text-[#1B2838]'
          }`}
        >
          <Mic className="w-4 h-4" />
          Voice Activity ({history.length})
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === 'alerts'
              ? 'bg-[#0F766E] text-white'
              : 'bg-white border border-[#E8DFCF] text-[#5A6B82] hover:text-[#1B2838]'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Health Alerts
          {openAlertsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#991B1B] text-white text-[11px] font-bold">
              {openAlertsCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-[#5A6B82]">Loading activity...</div>
      ) : activeTab === 'voice' ? (
        history.length === 0 ? (
          <div className="bg-white border border-dashed border-[#D8CFC0] rounded-2xl p-8 text-center text-sm text-[#5A6B82]">
            No parent voice interactions recorded yet.
          </div>
        ) : (
          <div className="bg-white border border-[#E8DFCF] rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8DFCF] bg-[#FAF6EE] text-xs text-[#5A6B82]">
                    <th className="px-4 py-3 font-semibold">Parent Name</th>
                    <th className="px-4 py-3 font-semibold">Medicine</th>
                    <th className="px-4 py-3 font-semibold">Recognized Spoken Response</th>
                    <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                    <th className="px-4 py-3 font-semibold text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9DC]">
                  {history.map((item) => {
                    const badge = formatResultLabel(item.detectedIntent, item.confirmationStatus);
                    return (
                      <tr key={item.id}>
                        <td className="px-4 py-3 text-[#1B2838] font-semibold">
                          {item.parentName}
                          {item.isDemo && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309]">
                              Demo
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#5A6B82]">{item.medicineName}</td>
                        <td className="px-4 py-3 text-[#1B2838]">“{item.recognizedText}”</td>
                        <td className="px-4 py-3 text-xs text-[#5A6B82] whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.cls}`}>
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
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-white border border-[#E8DFCF] flex items-start gap-2.5 text-xs text-[#5A6B82]">
            <ShieldAlert className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
            <span>
              This prototype records and displays reported symptoms (such as dizziness, chest pain, and breathing difficulty). It does not dispatch emergency services.
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="bg-white border border-dashed border-[#D8CFC0] rounded-2xl p-8 text-center text-sm text-[#5A6B82]">
              No health alerts reported.
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => {
                const isOpen = alert.status === 'open';
                const isResolved = alert.status === 'resolved';
                return (
                  <div
                    key={alert.id}
                    className={`rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border ${
                      alert.severity === 'critical' && isOpen
                        ? 'bg-[#FDF2F2] border-[#991B1B]'
                        : isOpen
                          ? 'bg-[#FDF2F2] border-[#FECACA]'
                          : 'bg-white border-[#E8DFCF]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <AlertTriangle
                          className={`w-4 h-4 ${
                            alert.severity === 'critical' ? 'text-[#991B1B]' : 'text-[#B45309]'
                          }`}
                        />
                        <span className="text-base font-bold text-[#1B2838]">{alert.parentName}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold uppercase ${
                            alert.severity === 'critical'
                              ? 'bg-[#991B1B] text-white'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold capitalize ${
                            isOpen
                              ? 'bg-white border border-[#FECACA] text-[#991B1B]'
                              : isResolved
                                ? 'bg-[#E8F5EE] text-[#167A44]'
                                : 'bg-[#E6F3F0] text-[#0F766E]'
                          }`}
                        >
                          {alert.status}
                        </span>
                        {alert.isDemo && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309]">
                            Demo
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium text-[#1B2838]">Reported symptom: “{alert.symptom}”</p>
                      <p className="text-xs text-[#5A6B82]">
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isOpen && (
                        <button
                          onClick={() => handleUpdateAlertStatus(alert, 'acknowledged')}
                          className="px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-xs font-semibold text-white transition cursor-pointer"
                        >
                          Acknowledge
                        </button>
                      )}
                      {alert.status === 'acknowledged' && (
                        <button
                          onClick={() => handleUpdateAlertStatus(alert, 'resolved')}
                          className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-xs font-semibold text-white transition cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      )}
                      {isResolved && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167A44]">
                          <CheckCircle2 className="w-4 h-4" /> Resolved
                        </span>
                      )}
                    </div>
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
