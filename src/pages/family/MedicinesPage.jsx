import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Edit2, Trash2, ShieldCheck, X, FileText, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { broadcastSync, subscribeSync } from '../../lib/sync';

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
  const [searchParams] = useSearchParams();
  const initialParent = searchParams.get('parentId') || '';

  const [parents, setParents] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parentFilter, setParentFilter] = useState(initialParent);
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
    return subscribeSync(() => loadAll());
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
      broadcastSync('medicine_updated', form.parentId);
      setShowModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSetStatus = async (med, status) => {
    await apiRequest(`/api/medicines/${med.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    broadcastSync('medicine_updated', med.parentId);
    loadAll();
  };

  const handleDelete = async (med) => {
    await apiRequest(`/api/medicines/${med.id}`, { method: 'DELETE' });
    broadcastSync('medicine_updated', med.parentId);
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
          <h1 className="text-2xl font-bold text-[#1B2838]">Medicines</h1>
          <p className="text-sm text-[#5A6B82]">
            Manage active medicines for each registered parent. Dosage must be verified against the doctor&apos;s prescription.
          </p>
        </div>
        <button
          onClick={openAdd}
          disabled={parents.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Medicine
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E8DFCF] text-sm font-medium text-[#1B2838]"
          >
            <option value="">All Parents</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.relationship})
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5A6B82] cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-[#0F766E]"
            />
            Show discontinued
          </label>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6B82]">
          <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
          Prescription-verified dosages only
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-[#5A6B82]">Loading medicines...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-[#D8CFC0] rounded-2xl p-8 text-center text-sm text-[#5A6B82]">
          No medicines found. Click “Add Medicine” to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((med) => {
            const parent = parents.find((p) => p.id === med.parentId);
            return (
              <div
                key={med.id}
                className="bg-white border border-[#E8DFCF] rounded-2xl p-5 space-y-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[#1B2838]">{med.name}</h3>
                      {med.strength && (
                        <span className="text-xs px-2 py-0.5 rounded bg-[#E6F3F0] text-[#0F766E] font-semibold">
                          {med.strength}
                        </span>
                      )}
                      {med.status !== 'active' && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#FDF2F2] text-[#991B1B] font-semibold capitalize">
                          {med.status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A6B82] mt-0.5">
                      {parent?.fullName || 'Parent'} · {med.category}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-[#FAF6EE] border border-[#E8DFCF] rounded-xl p-3">
                  <div>
                    <span className="text-[#5A6B82]">Dosage:</span>{' '}
                    <strong className="text-[#1B2838]">{med.dosage}</strong>
                  </div>
                  <div>
                    <span className="text-[#5A6B82]">Food:</span>{' '}
                    <strong className="text-[#0F766E]">{med.foodInstruction}</strong>
                  </div>
                  <div>
                    <span className="text-[#5A6B82]">Colour:</span>{' '}
                    <strong className="text-[#1B2838]">{med.color || '—'}</strong>
                  </div>
                </div>

                {med.prescriptionFileUrl && (
                  <a
                    href={med.prescriptionFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" /> {med.prescriptionFileName || 'View Prescription'}
                  </a>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F0E9DC]">
                  <button
                    onClick={() => openEdit(med)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] hover:border-[#0F766E] text-xs font-semibold text-[#1B2838] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {med.status === 'active' ? (
                    <button
                      onClick={() => handleSetStatus(med, 'discontinued')}
                      className="px-3 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs font-semibold text-[#B45309] cursor-pointer"
                    >
                      Discontinue
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSetStatus(med, 'active')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E8F5EE] border border-[#BBE5CB] text-xs font-semibold text-[#167A44] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reactivate
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(med)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B] ml-auto cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#1B2838]/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E8DFCF] rounded-2xl w-full max-w-lg p-6 space-y-4 my-8 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1B2838]">
                {editingId ? 'Edit Medicine' : 'Add Medicine'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-[#5A6B82] hover:text-[#1B2838]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Select Parent *</label>
                  <select
                    required
                    value={form.parentId}
                    onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  >
                    <option value="">Choose parent</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Medicine Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Metformin"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Diabetes, BP, Cardiac"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Strength</label>
                  <input
                    type="text"
                    value={form.strength}
                    onChange={(e) => setForm({ ...form, strength: e.target.value })}
                    placeholder="e.g. 500mg"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Dosage</label>
                  <input
                    type="text"
                    value={form.dosage}
                    onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                    placeholder="e.g. 1 tablet"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Medicine Colour (Optional)</label>
                  <input
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="e.g. White"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Food Instruction</label>
                <select
                  value={form.foodInstruction}
                  onChange={(e) => setForm({ ...form, foodInstruction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-sm text-[#1B2838]"
                >
                  <option value="Before food">Before food</option>
                  <option value="After food">After food</option>
                  <option value="With food">With food</option>
                  <option value="As prescribed">As prescribed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5A6B82] mb-1">Prescription Image / PDF (Optional)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setPrescriptionFile(e.target.files?.[0] || null)}
                  className="text-xs text-[#5A6B82]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#1B2838] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.verifiedAgainstPrescription}
                  onChange={(e) => setForm({ ...form, verifiedAgainstPrescription: e.target.checked })}
                  className="accent-[#0F766E]"
                  required
                />
                I confirm this dosage matches the doctor&apos;s prescription.
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] text-sm font-semibold text-[#5A6B82]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-sm font-semibold text-white cursor-pointer"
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
