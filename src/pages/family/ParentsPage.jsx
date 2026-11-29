import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserPlus, Edit2, Eye, Power, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';

const EMPTY_FORM = {
  fullName: '',
  relationship: 'Mother',
  age: 68,
  gender: '',
  mobileNumber: '',
  preferredLanguage: 'ta-IN',
  medicalConditions: '',
  address: ''
};

export default function ParentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [profileDetail, setProfileDetail] = useState(null);

  const loadParents = useCallback(async () => {
    try {
      const res = await apiRequest('/api/parents');
      setParents(res.parents || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParents();
  }, [loadParents]);

  useEffect(() => {
    const viewId = searchParams.get('view');
    const editId = searchParams.get('edit');
    const addFlag = searchParams.get('add');

    if (addFlag) {
      openAddModal();
      setSearchParams({});
    } else if (viewId) {
      openProfile(viewId);
      setSearchParams({});
    } else if (editId && parents.length > 0) {
      const target = parents.find((p) => p.id === editId);
      if (target) openEditModal(target);
      setSearchParams({});
    }
  }, [searchParams, parents]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      fullName: p.fullName || '',
      relationship: p.relationship || 'Mother',
      age: p.age || 68,
      gender: p.gender || '',
      mobileNumber: p.mobileNumber || '',
      preferredLanguage: p.preferredLanguage || 'ta-IN',
      medicalConditions: (p.medicalConditions || []).join(', '),
      address: p.address || ''
    });
    setShowModal(true);
  };

  const openProfile = async (id) => {
    try {
      const data = await apiRequest(`/api/parents/${id}`);
      setProfileDetail(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    setSaving(true);
    setError('');

    const payload = {
      ...form,
      age: Number(form.age) || 65,
      medicalConditions: form.medicalConditions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    };

    try {
      if (editingId) {
        await apiRequest(`/api/parents/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/api/parents', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setShowModal(false);
      await loadParents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p) => {
    await apiRequest(`/api/parents/${p.id}/deactivate`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !p.isActive })
    });
    loadParents();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">My Parents</h1>
          <p className="text-sm text-[#A1A1AA]">
            Add and manage your elderly parents under one caregiver account.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white transition"
        >
          <UserPlus className="w-4 h-4" /> Add Parent
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-sm text-[#EF4444]">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#A1A1AA]">Loading parents...</div>
      ) : parents.length === 0 ? (
        <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-10 text-center space-y-2">
          <p className="text-white font-medium">No parents registered yet</p>
          <p className="text-xs text-[#A1A1AA]">Click “Add Parent” to register your mother or father.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {parents.map((p) => (
            <div
              key={p.id}
              className={`bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-4 ${
                p.isActive ? '' : 'opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-white">{p.fullName}</h2>
                    {p.isDemo && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#F59E0B]">
                        Demo
                      </span>
                    )}
                    {!p.isActive && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444]">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    {p.relationship} · Age {p.age} {p.gender ? `· ${p.gender}` : ''} · {p.preferredLanguage}
                  </p>
                </div>
              </div>

              <div className="text-xs text-[#A1A1AA] space-y-1">
                <div>Mobile: <span className="text-white">{p.mobileNumber || '—'}</span></div>
                {p.address && <div>Address: <span className="text-white">{p.address}</span></div>}
              </div>

              {(p.medicalConditions || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {p.medicalConditions.map((c) => (
                    <span
                      key={c}
                      className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#101010] border border-[#2B2B2B] text-[#E4E4E7]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#2B2B2B]">
                <button
                  onClick={() => openProfile(p.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs font-medium text-white transition"
                >
                  <Eye className="w-3.5 h-3.5" /> View
                </button>
                <button
                  onClick={() => openEditModal(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs font-medium text-white transition"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleToggleActive(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] text-xs font-medium text-[#F59E0B] ml-auto transition"
                >
                  <Power className="w-3.5 h-3.5" /> {p.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Short & Simple Add/Edit Parent Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl w-full max-w-lg p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Parent' : 'Add Parent'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-[#A1A1AA] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Parvathi Amma"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Relationship</label>
                  <select
                    value={form.relationship}
                    onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Age</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Gender (Optional)</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="">Optional</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    placeholder="+91 98401 11122"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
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
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Medical Conditions (comma-separated)</label>
                <input
                  type="text"
                  value={form.medicalConditions}
                  onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })}
                  placeholder="Diabetes, Hypertension"
                  className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Address (Optional)</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="City or home address"
                  className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                />
              </div>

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
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Parent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Parent Modal */}
      {profileDetail && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl w-full max-w-xl p-6 space-y-4 my-8">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">{profileDetail.parent.fullName}</h2>
                <p className="text-xs text-[#A1A1AA]">
                  {profileDetail.parent.relationship} · Age {profileDetail.parent.age} · {profileDetail.parent.preferredLanguage}
                </p>
              </div>
              <button onClick={() => setProfileDetail(null)} className="text-[#A1A1AA] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-[#A1A1AA] space-y-1 bg-[#101010] border border-[#2B2B2B] rounded-xl p-3.5">
              <div>Mobile: <span className="text-white">{profileDetail.parent.mobileNumber || '—'}</span></div>
              <div>Address: <span className="text-white">{profileDetail.parent.address || '—'}</span></div>
              <div>
                Conditions:{' '}
                <span className="text-white">
                  {(profileDetail.parent.medicalConditions || []).join(', ') || 'None listed'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#A1A1AA]">Active Medicines ({profileDetail.medicines.length})</div>
              {profileDetail.medicines.length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">No medicines added yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {profileDetail.medicines.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-xl bg-[#101010] border border-[#2B2B2B] text-xs flex justify-between">
                      <span className="text-white font-medium">{m.name} {m.strength}</span>
                      <span className="text-[#A1A1AA]">{m.dosage} · {m.foodInstruction}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
