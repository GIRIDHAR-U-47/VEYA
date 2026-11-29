import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, BellRing, Clock, X, Edit2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EMPTY_REMINDER = {
  parentId: '',
  medicineId: '',
  reminderTime: '08:00 AM',
  frequency: 'Daily',
  daysOfWeek: [...DAYS],
  preferredLanguage: 'ta-IN',
  status: 'active'
};

export default function RemindersPage() {
  const [parents, setParents] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [triggeredParentId, setTriggeredParentId] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REMINDER);

  const loadAll = useCallback(async () => {
    try {
      const [pRes, mRes, rRes] = await Promise.all([
        apiRequest('/api/parents'),
        apiRequest('/api/medicines'),
        apiRequest('/api/reminders')
      ]);
      setParents(pRes.parents || []);
      setMedicines(mRes.medicines || []);
      setReminders(rRes.reminders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    const firstParent = parents[0];
    const firstMed = medicines.find((m) => m.parentId === firstParent?.id && m.status === 'active');
    setEditingId(null);
    setForm({
      ...EMPTY_REMINDER,
      parentId: firstParent?.id || '',
      medicineId: firstMed?.id || '',
      preferredLanguage: firstParent?.preferredLanguage || 'ta-IN'
    });
    setShowModal(true);
  };

  const openEdit = (rem) => {
    setEditingId(rem.id);
    setForm({
      parentId: rem.parentId,
      medicineId: rem.medicineId,
      reminderTime: rem.reminderTime,
      frequency: rem.frequency === 'Selected weekdays' ? 'Selected weekdays' : 'Daily',
      daysOfWeek: rem.daysOfWeek || [...DAYS],
      preferredLanguage: rem.preferredLanguage || 'ta-IN',
      status: rem.status || 'active'
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      daysOfWeek: form.frequency === 'Daily' ? [...DAYS] : form.daysOfWeek
    };

    if (editingId) {
      await apiRequest(`/api/reminders/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } else {
      await apiRequest('/api/reminders', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
    setShowModal(false);
    loadAll();
  };

  const handleToggleEnabled = async (rem) => {
    await apiRequest(`/api/reminders/${rem.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: rem.status === 'active' ? 'paused' : 'active' })
    });
    loadAll();
  };

  const handleDelete = async (remId) => {
    await apiRequest(`/api/reminders/${remId}`, { method: 'DELETE' });
    loadAll();
  };

  const handleTestReminder = async (rem) => {
    await apiRequest(`/api/reminders/${rem.id}/trigger`, { method: 'POST' });
    setTriggeredParentId(rem.parentId);
    loadAll();
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day]
    }));
  };

  const parentMedicines = medicines.filter((m) => m.parentId === form.parentId && m.status === 'active');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Reminders</h1>
          <p className="text-sm text-[#A1A1AA]">
            Create medicine schedules retrieved by the Parent Voice Interface.
          </p>
        </div>
        <button
          onClick={openAdd}
          disabled={parents.length === 0 || medicines.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Add Reminder
        </button>
      </div>

      {triggeredParentId && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0F9B83]/15 border border-[#0F9B83]/40 text-sm text-[#0F9B83]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Test reminder queued! Open the Parent Voice Screen to speak and confirm.</span>
          </div>
          <Link
            to={`/?parentId=${triggeredParentId}`}
            className="px-3 py-1 rounded-lg bg-[#0F9B83] text-white text-xs font-medium"
          >
            Open Voice Screen →
          </Link>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#A1A1AA]">Loading reminders...</div>
      ) : reminders.length === 0 ? (
        <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-8 text-center text-sm text-[#A1A1AA]">
          No reminders configured yet. Click “Add Reminder” to schedule one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reminders.map((r) => {
            const parent = parents.find((p) => p.id === r.parentId);
            const med = medicines.find((m) => m.id === r.medicineId);
            const enabled = r.status === 'active';

            return (
              <div
                key={r.id}
                className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#0F9B83]" />
                      <span className="text-lg font-semibold text-white">{r.reminderTime}</span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          enabled ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#101010] text-[#A1A1AA]'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white mt-1">{med?.name || 'Medicine'}</p>
                    <p className="text-xs text-[#A1A1AA]">
                      {parent?.fullName || 'Parent'} · {r.frequency} · {r.preferredLanguage}
                    </p>
                  </div>

                  <button
                    onClick={() => handleToggleEnabled(r)}
                    className={`px-2.5 py-1 rounded-lg text-xs border ${
                      enabled
                        ? 'bg-[#101010] border-[#2B2B2B] text-[#F59E0B]'
                        : 'bg-[#0F9B83]/15 border-[#0F9B83]/40 text-[#0F9B83]'
                    }`}
                  >
                    {enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>

                {r.frequency === 'Selected weekdays' && (
                  <div className="flex flex-wrap gap-1">
                    {(r.daysOfWeek || []).map((d) => (
                      <span key={d} className="text-[10px] px-2 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#A1A1AA]">
                        {d}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#2B2B2B]">
                  <button
                    onClick={() => handleTestReminder(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F9B83]/15 border border-[#0F9B83]/40 text-xs font-medium text-[#0F9B83]"
                  >
                    <BellRing className="w-3.5 h-3.5" /> Test Reminder
                  </button>
                  <button
                    onClick={() => openEdit(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] text-xs text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] text-xs text-[#EF4444] ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Reminder Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl w-full max-w-lg p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Reminder' : 'Add Reminder'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-[#A1A1AA] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Select Parent *</label>
                  <select
                    required
                    disabled={Boolean(editingId)}
                    value={form.parentId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const p = parents.find((x) => x.id === pid);
                      const firstMed = medicines.find((m) => m.parentId === pid && m.status === 'active');
                      setForm({
                        ...form,
                        parentId: pid,
                        medicineId: firstMed?.id || '',
                        preferredLanguage: p?.preferredLanguage || form.preferredLanguage
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="">Choose parent</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Select Medicine *</label>
                  <select
                    required
                    disabled={Boolean(editingId)}
                    value={form.medicineId}
                    onChange={(e) => setForm({ ...form, medicineId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="">Choose medicine</option>
                    {parentMedicines.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Reminder Time *</label>
                  <input
                    type="text"
                    required
                    value={form.reminderTime}
                    onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
                    placeholder="08:00 AM"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Frequency</label>
                  <select
                    value={form.frequency}
                    onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Selected weekdays">Selected weekdays</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Preferred Language</label>
                  <select
                    value={form.preferredLanguage}
                    onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="ta-IN">Tamil (ta-IN)</option>
                    <option value="hi-IN">Hindi (hi-IN)</option>
                    <option value="en-IN">English (en-IN)</option>
                    <option value="te-IN">Telugu (te-IN)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="active">Enabled</option>
                    <option value="paused">Disabled</option>
                  </select>
                </div>
              </div>

              {form.frequency === 'Selected weekdays' && (
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1.5">Select Weekdays</label>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS.map((d) => {
                      const active = form.daysOfWeek.includes(d);
                      return (
                        <button
                          type="button"
                          key={d}
                          onClick={() => toggleDay(d)}
                          className={`px-2.5 py-1 rounded-lg text-xs border ${
                            active
                              ? 'bg-[#0F9B83]/20 border-[#0F9B83] text-[#0F9B83]'
                              : 'bg-[#090909] border-[#2B2B2B] text-[#A1A1AA]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#101010] border border-[#2B2B2B] text-sm text-[#A1A1AA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
