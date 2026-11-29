import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Edit2, Trash2, ShieldCheck, X, FileText } from 'lucide-react';
import { apiRequest } from '../../lib/api';

const EMPTY_MED = {
  parentId: '',
  name: '',
  category: 'Diabetes',
  strength: '',
  dosage: '1 tablet',
  color: '',
  foodInstruction: 'After food',
  verifiedAgainstPrescription: true
};

export default function MedicinesPage() {
  const [parents, setParents] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parentFilter, setParentFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MED);
  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [pRes, mRes] = await Promise.all([
        apiRequest('/api/parents'),
        apiRequest('/api/medicines')
      ]);
      setParents(pRes.parents || []);
      setMedicines(mRes.medicines || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_MED,
      parentId: parentFilter || parents[0]?.id || ''
    });
    setPrescriptionFile(null);
    setShowModal(true);
  };

  const openEdit = (med) => {
    setEditingId(med.id);
    setForm({
      parentId: med.parentId || '',
      name: med.name || '',
      category: med.category || 'General',
      strength: med.strength || '',
      dosage: med.dosage || '1 tablet',
      color: med.color || '',
      foodInstruction: med.foodInstruction || 'After food',
      verifiedAgainstPrescription: med.verifiedAgainstPrescription ?? true
    });
    setPrescriptionFile(null);
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (prescriptionFile) {
        fd.append('prescriptionFile', prescriptionFile);
      }

      if (editingId) {
        await apiRequest(`/api/medicines/${editingId}`, { method: 'PUT', body: fd });
      } else {
        await apiRequest('/api/medicines', { method: 'POST', body: fd });
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDiscontinue = async (medId) => {
    await apiRequest(`/api/medicines/${medId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'discontinued' })
    });
    loadAll();
  };

  const handleDelete = async (medId) => {
    await apiRequest(`/api/medicines/${medId}`, { method: 'DELETE' });
    loadAll();
  };

  const filtered = medicines.filter((m) => {
    if (parentFilter && m.parentId !== parentFilter) return false;
    if (!showInactive && m.status !== 'active') return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Medicines</h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage active medicines for each registered parent. Dosage must be verified against the doctor&apos;s prescription.
          </p>
        </div>
        <button
          onClick={openAdd}
          disabled={parents.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Add Medicine
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Filter by Parent & Active Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#181818] border border-[#2B2B2B] text-sm text-white"
          >
            <option value="">All Parents</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.relationship})
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-[#0F9B83]"
            />
            Show discontinued
          </label>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
          <ShieldCheck className="w-4 h-4 text-[#0F9B83]" />
          Prescription-verified dosages only
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-[#A1A1AA]">Loading medicines...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#181818] border border-dashed border-[#2B2B2B] rounded-2xl p-8 text-center text-sm text-[#A1A1AA]">
          No medicines found. Click “Add Medicine” to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((med) => {
            const parent = parents.find((p) => p.id === med.parentId);
            return (
              <div
                key={med.id}
                className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-white">{med.name}</h3>
                      {med.strength && (
                        <span className="text-xs px-2 py-0.5 rounded bg-[#101010] border border-[#2B2B2B] text-[#0F9B83]">
                          {med.strength}
                        </span>
                      )}
                      {med.status !== 'active' && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444] capitalize">
                          {med.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      {parent?.fullName || 'Parent'} · {med.category}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-[#101010] border border-[#2B2B2B] rounded-xl p-3">
                  <div>
                    <span className="text-[#A1A1AA]">Dosage:</span>{' '}
                    <strong className="text-white">{med.dosage}</strong>
                  </div>
                  <div>
                    <span className="text-[#A1A1AA]">Food:</span>{' '}
                    <strong className="text-[#0F9B83]">{med.foodInstruction}</strong>
                  </div>
                  <div>
                    <span className="text-[#A1A1AA]">Colour:</span>{' '}
                    <strong className="text-white">{med.color || '—'}</strong>
                  </div>
                </div>

                {med.prescriptionFileUrl && (
                  <a
                    href={med.prescriptionFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#0F9B83] hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" /> {med.prescriptionFileName || 'View Prescription'}
                  </a>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#2B2B2B]">
                  <button
                    onClick={() => openEdit(med)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] hover:border-[#0F9B83] text-xs text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {med.status === 'active' && (
                    <button
                      onClick={() => handleDiscontinue(med.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#101010] border border-[#2B2B2B] text-xs text-[#F59E0B]"
                    >
                      Discontinue
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(med.id)}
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

      {/* Add / Edit Medicine Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl w-full max-w-lg p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Medicine' : 'Add Medicine'}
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
                    value={form.parentId}
                    onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  >
                    <option value="">Choose parent</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Metformin"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Diabetes, BP, Cardiac"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Strength</label>
                  <input
                    type="text"
                    value={form.strength}
                    onChange={(e) => setForm({ ...form, strength: e.target.value })}
                    placeholder="e.g. 500mg"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Dosage</label>
                  <input
                    type="text"
                    value={form.dosage}
                    onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                    placeholder="e.g. 1 tablet"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Medicine Colour (Optional)</label>
                  <input
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="e.g. White"
                    className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Food Instruction</label>
                <select
                  value={form.foodInstruction}
                  onChange={(e) => setForm({ ...form, foodInstruction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#090909] border border-[#2B2B2B] text-sm text-white"
                >
                  <option value="Before food">Before food</option>
                  <option value="After food">After food</option>
                  <option value="With food">With food</option>
                  <option value="As prescribed">As prescribed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">Prescription Image / PDF (Optional)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setPrescriptionFile(e.target.files?.[0] || null)}
                  className="text-xs text-[#A1A1AA]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#E4E4E7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.verifiedAgainstPrescription}
                  onChange={(e) => setForm({ ...form, verifiedAgainstPrescription: e.target.checked })}
                  className="accent-[#0F9B83]"
                  required
                />
                I confirm this dosage matches the doctor&apos;s prescription.
              </label>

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
                  {editingId ? 'Save Changes' : 'Add Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
