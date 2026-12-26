import { useState, useEffect, useCallback } from 'react';
import {
  FiFileText, FiPlus, FiCheck, FiX, FiDownload, FiClock,
  FiArchive, FiZap, FiPlay, FiUpload, FiRefreshCw
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { prescriptionService } from '../api/prescription.service';
import { caregiverService } from '../api/caregiver.service';
import { doctorService } from '../api/doctor.service';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  pending:  'bg-amber-50 text-amber-700 border-amber-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  expired:  'bg-slate-100 text-slate-600 border-slate-200',
};

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const isPatient = user?.role === 'patient';
  const isDoctor = user?.role === 'doctor';
  const isCaregiver = user?.role === 'caregiver';

  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  // Create form modal
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [form, setForm] = useState({
    patientUserId: '',
    title: '',
    doctorName: '',
    diagnosis: '',
    notes: '',
    rawText: '',
    expiryDate: '',
  });
  const [file, setFile] = useState(null);
  const [parsedMeds, setParsedMeds] = useState([]);

  // History modal
  const [historyModal, setHistoryModal] = useState(null);
  const [verifyModal, setVerifyModal] = useState(null);
  const [verifyNote, setVerifyNote] = useState('');

  const loadPatients = useCallback(async () => {
    try {
      if (isDoctor) {
        const res = await doctorService.getPatients();
        setPatients((res.data || []).map((p) => ({ id: p.patientId, name: `${p.firstName} ${p.lastName}` })));
      } else if (isCaregiver) {
        const res = await caregiverService.getCaregiverPatients();
        setPatients(
          (res.data || [])
            .filter((p) => p?.userId?._id)
            .map((p) => ({ id: p.userId._id, name: `${p.userId.firstName} ${p.userId.lastName}` }))
        );
      }
    } catch {
      // silent
    }
  }, [isDoctor, isCaregiver]);

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);
    try {
      const params = { archived: showArchived ? 'true' : 'false' };
      if (filterStatus) params.status = filterStatus;
      const res = await prescriptionService.list(params);
      setPrescriptions(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, showArchived]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    loadPrescriptions();
  }, [loadPrescriptions]);

  const handleParseText = async () => {
    if (!form.rawText.trim()) return toast.error('Paste prescription text first');
    setParsing(true);
    try {
      const res = await prescriptionService.parseText(form.rawText);
      const meds = res.data?.medications || [];
      setParsedMeds(meds);
      if (meds.length === 0) {
        toast.error('Could not parse medications. Try e.g. "Donepezil 5mg once daily at night for 30 days"');
      } else {
        toast.success(`Extracted ${meds.length} medication(s) from text!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Parsing failed');
    } finally {
      setParsing(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    if (!isPatient && !form.patientUserId) return toast.error('Please select a patient');

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      if (!isPatient) fd.append('patientUserId', form.patientUserId);
      if (form.doctorName) fd.append('doctorName', form.doctorName);
      if (form.diagnosis) fd.append('diagnosis', form.diagnosis);
      if (form.notes) fd.append('notes', form.notes);
      if (form.rawText) fd.append('rawText', form.rawText);
      if (form.expiryDate) fd.append('expiryDate', form.expiryDate);
      if (parsedMeds.length > 0) fd.append('medications', JSON.stringify(parsedMeds));
      if (file) fd.append('file', file);

      await prescriptionService.create(fd);
      toast.success('Prescription saved!');
      setShowCreate(false);
      setForm({ patientUserId: '', title: '', doctorName: '', diagnosis: '', notes: '', rawText: '', expiryDate: '' });
      setFile(null);
      setParsedMeds([]);
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save prescription');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (status) => {
    if (!verifyModal) return;
    try {
      await prescriptionService.verify(verifyModal._id, status, verifyNote);
      toast.success(`Prescription ${status}!`);
      setVerifyModal(null);
      setVerifyNote('');
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleApply = async (id) => {
    try {
      const res = await prescriptionService.apply(id);
      toast.success(res.message || 'Applied to medication schedule!');
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply prescription');
    }
  };

  const handleArchive = async (id, restore = false) => {
    try {
      await prescriptionService.archive(id, restore);
      toast.success(restore ? 'Prescription restored' : 'Prescription archived');
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleViewHistory = async (rx) => {
    try {
      const res = await prescriptionService.getHistory(rx._id);
      setHistoryModal({ title: rx.title, items: res.data || [] });
    } catch {
      toast.error('Failed to load prescription history');
    }
  };

  const handleDownload = async (rx) => {
    try {
      const blob = await prescriptionService.downloadFile(rx._id, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = rx.file?.originalName || `prescription_${rx._id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download encrypted document');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Prescriptions">
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiFileText className="text-rose-500" /> Prescription Management
            </h2>
            <p className="text-ink-muted text-sm mt-1">
              Upload encrypted prescriptions, auto-parse text into medication plans, verify, and apply directly to schedules.
            </p>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <FiPlus className="w-4 h-4" /> {isDoctor ? 'Issue Prescription' : 'Upload Prescription'}
          </Button>
        </div>

        {/* Filters */}
        <div className="glass-card p-4 flex flex-wrap items-center gap-3">
          {['', 'pending', 'verified', 'rejected'].map((st) => (
            <button
              key={st || 'all'}
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                filterStatus === st
                  ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                  : 'bg-white text-ink-soft border-rose-100 hover:bg-rose-50'
              }`}
            >
              {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All Statuses'}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs font-medium text-ink-soft cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
            />
            Show Archived
          </label>
          <button
            onClick={loadPrescriptions}
            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
            title="Refresh"
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="glass-card p-14 text-center">
            <div className="text-5xl mb-3">📄</div>
            <h3 className="text-lg font-semibold text-ink">No prescriptions found</h3>
            <p className="text-ink-muted text-sm mt-1">
              Click "{isDoctor ? 'Issue Prescription' : 'Upload Prescription'}" to add a prescription or auto-generate a plan from text.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {prescriptions.map((rx) => (
              <div key={rx._id} className="glass-card p-6 flex flex-col gap-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-ink text-lg truncate">{rx.title}</h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {!isPatient && rx.patientUserId && (
                        <>Patient: <strong className="text-ink-soft">{rx.patientUserId.firstName} {rx.patientUserId.lastName}</strong> · </>
                      )}
                      {rx.doctorName || 'External Doctor'} · {new Date(rx.issuedDate || rx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${STATUS_BADGE[rx.status] || STATUS_BADGE.pending}`}>
                    {rx.status}
                  </span>
                </div>

                {rx.diagnosis && (
                  <div className="text-xs bg-rose-50/70 border border-rose-100 rounded-xl px-3 py-2 text-ink-soft">
                    <span className="font-semibold text-rose-600">Diagnosis:</span> {rx.diagnosis}
                  </div>
                )}

                {rx.medications?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                      Extracted Medications ({rx.medications.length})
                    </p>
                    <div className="space-y-1.5">
                      {rx.medications.map((m, i) => (
                        <div key={m._id || i} className="flex items-center justify-between text-xs bg-blush-50 border border-rose-100 rounded-xl px-3 py-2">
                          <div>
                            <span className="font-semibold text-ink">{m.medicineName}</span>{' '}
                            <span className="text-rose-600 font-medium">{m.dosage}</span>
                          </div>
                          <span className="text-ink-muted">
                            {m.timeOfDay?.join(', ')} {m.durationDays ? `· ${m.durationDays}d` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {rx.verificationNote && (
                  <p className="text-xs italic text-ink-muted bg-white border border-rose-100 rounded-xl px-3 py-2">
                    Verification note: "{rx.verificationNote}"
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-rose-100 mt-auto">
                  {rx.status === 'verified' && rx.medications?.length > 0 && !rx.isArchived && (
                    <button
                      onClick={() => handleApply(rx._id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 flex items-center gap-1.5 transition"
                    >
                      <FiPlay className="w-3.5 h-3.5" /> Apply to Schedule
                    </button>
                  )}
                  {isDoctor && rx.status === 'pending' && !rx.isArchived && (
                    <button
                      onClick={() => { setVerifyModal(rx); setVerifyNote(''); }}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1.5 transition"
                    >
                      <FiCheck className="w-3.5 h-3.5" /> Verify / Reject
                    </button>
                  )}
                  {rx.file?.originalName && (
                    <button
                      onClick={() => handleDownload(rx)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-pink-50 text-pink-700 border border-pink-200 hover:bg-pink-100 flex items-center gap-1.5 transition"
                    >
                      <FiDownload className="w-3.5 h-3.5" /> File
                    </button>
                  )}
                  <button
                    onClick={() => handleViewHistory(rx)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-ink-soft border border-rose-100 hover:bg-rose-50 flex items-center gap-1.5 transition"
                  >
                    <FiClock className="w-3.5 h-3.5" /> History
                  </button>
                  <button
                    onClick={() => handleArchive(rx._id, rx.isArchived)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-ink-muted border border-rose-100 hover:text-rose-600 flex items-center gap-1.5 transition ml-auto"
                  >
                    <FiArchive className="w-3.5 h-3.5" /> {rx.isArchived ? 'Restore' : 'Archive'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Upload Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-2xl p-6 my-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-bold text-ink">{isDoctor ? 'Issue New Prescription' : 'Upload Prescription'}</h3>
              <button onClick={() => setShowCreate(false)} className="text-ink-muted hover:text-ink p-1">
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              {!isPatient && (
                <div>
                  <label className="input-label">Select Patient *</label>
                  <select
                    required
                    value={form.patientUserId}
                    onChange={(e) => setForm({ ...form, patientUserId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Choose a patient...</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="rx-title"
                  label="Prescription Title *"
                  placeholder="e.g. Neurology Follow-up Rx"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
                {!isDoctor && (
                  <Input
                    id="rx-doc"
                    label="Doctor Name"
                    placeholder="e.g. Dr. Hamza Tariq"
                    value={form.doctorName}
                    onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="rx-diag"
                  label="Diagnosis"
                  placeholder="e.g. Hypertension, Alzheimer's"
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                />
                <Input
                  id="rx-exp"
                  type="date"
                  label="Expiry Date (Optional)"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
              </div>

              {/* Text-to-Plan Parser */}
              <div className="bg-rose-50/70 border border-rose-200/70 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-ink flex items-center gap-1.5">
                    <FiZap className="text-rose-500" /> Prescription Text (Auto-Parse to Plan)
                  </label>
                  <button
                    type="button"
                    onClick={handleParseText}
                    disabled={parsing}
                    className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-semibold transition"
                  >
                    {parsing ? 'Parsing...' : '✨ Parse Text'}
                  </button>
                </div>
                <textarea
                  rows={3}
                  className="input-field bg-white"
                  placeholder={'One medication per line, e.g.\nTab. Donepezil 5mg once daily at night for 30 days\nMetformin 500mg BD after meals for 14 days'}
                  value={form.rawText}
                  onChange={(e) => setForm({ ...form, rawText: e.target.value })}
                />
                {parsedMeds.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-emerald-700">Preview ({parsedMeds.length} extracted):</p>
                    {parsedMeds.map((m, i) => (
                      <div key={i} className="text-xs bg-white border border-emerald-200 rounded-xl px-3 py-2 flex justify-between">
                        <span className="font-semibold text-ink">{m.medicineName} — {m.dosage}</span>
                        <span className="text-ink-muted">{m.timeOfDay?.join(', ')} {m.durationDays ? `· ${m.durationDays}d` : ''}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Encrypted file upload */}
              <div>
                <label className="input-label flex items-center gap-1.5">
                  <FiUpload className="text-rose-500" /> Attach Document (Optional — Encrypted AES-256)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="input-field file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-rose-100 file:text-rose-700 file:text-xs file:font-semibold"
                />
              </div>

              <Input
                id="rx-notes"
                label="Notes / Instructions"
                placeholder="Any extra advice for the patient or caregiver"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />

              <div className="flex justify-end gap-3 pt-3 border-t border-rose-100">
                <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" isLoading={saving}>Save Prescription</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Modal (Doctor) */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-ink">Review "{verifyModal.title}"</h3>
            <textarea
              rows={3}
              className="input-field"
              placeholder="Optional verification note or rejection reason..."
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
            />
            <div className="flex gap-3">
              <Button variant="danger" className="flex-1" onClick={() => handleVerify('rejected')}>
                <FiX /> Reject
              </Button>
              <Button className="flex-1" onClick={() => handleVerify('verified')}>
                <FiCheck /> Verify
              </Button>
            </div>
            <button onClick={() => setVerifyModal(null)} className="w-full text-xs text-ink-muted hover:text-ink py-1">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-ink">History — {historyModal.title}</h3>
              <button onClick={() => setHistoryModal(null)} className="text-ink-muted hover:text-ink">
                <FiX />
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {historyModal.items.map((h, i) => (
                <div key={i} className="bg-rose-50/70 border border-rose-100 rounded-xl p-3 text-xs">
                  <div className="flex justify-between font-semibold text-ink">
                    <span className="capitalize">{h.action.replace('_', ' ')}</span>
                    <span className="text-ink-muted">{new Date(h.at).toLocaleString()}</span>
                  </div>
                  <p className="text-ink-soft mt-1">
                    {h.by ? `${h.by.firstName} ${h.by.lastName} (${h.by.role})` : h.byRole || 'System'}
                    {h.note ? ` — ${h.note}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
