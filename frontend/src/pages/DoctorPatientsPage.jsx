import { useState, useEffect, useCallback } from 'react';
import { FiUsers, FiCheck, FiX, FiPlus, FiTrash2, FiFileText, FiActivity } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { DOCTOR_NAV } from '../config/navItems';
import { doctorService } from '../api/doctor.service';
import RiskBadge from '../components/ui/RiskBadge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

const TIMES = ['Morning', 'Afternoon', 'Evening', 'Night'];

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Add note form
  const [noteForm, setNoteForm] = useState({ title: '', content: '', noteType: 'observation', diagnosis: '' });
  // Add med form
  const [showMedModal, setShowMedModal] = useState(false);
  const [medForm, setMedForm] = useState({ medicineName: '', dosage: '', frequency: 'daily', timeOfDay: ['Morning'], notes: '' });

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, rRes] = await Promise.all([doctorService.getPatients(), doctorService.getRequests()]);
      const pts = pRes.data || [];
      setPatients(pts);
      setRequests(rRes.data || []);
      if (pts[0] && !selectedId) setSelectedId(pts[0].patientId);
    } catch {
      toast.error('Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const loadOverview = useCallback(async (id) => {
    if (!id) return;
    setLoadingOverview(true);
    try {
      const res = await doctorService.getPatientOverview(id);
      setOverview(res.data);
    } catch {
      toast.error('Failed to load patient overview');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadOverview(selectedId);
  }, [selectedId, loadOverview]);

  const handleRequest = async (id, status) => {
    try {
      await doctorService.handleRequest(id, status);
      toast.success(`Patient request ${status}`);
      loadList();
    } catch {
      toast.error('Failed to update request');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    try {
      await doctorService.addNote({ patientUserId: selectedId, ...noteForm });
      toast.success('Clinical note added!');
      setNoteForm({ title: '', content: '', noteType: 'observation', diagnosis: '' });
      loadOverview(selectedId);
    } catch {
      toast.error('Failed to save note');
    }
  };

  const handleAddMed = async (e) => {
    e.preventDefault();
    try {
      await doctorService.addPatientMedication(selectedId, medForm);
      toast.success('Medication prescribed!');
      setShowMedModal(false);
      setMedForm({ medicineName: '', dosage: '', frequency: 'daily', timeOfDay: ['Morning'], notes: '' });
      loadOverview(selectedId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add medication');
    }
  };

  const handleDeleteMed = async (medId) => {
    if (!window.confirm('Remove this medication?')) return;
    try {
      await doctorService.deletePatientMedication(selectedId, medId);
      toast.success('Medication removed');
      loadOverview(selectedId);
    } catch {
      toast.error('Failed to remove medication');
    }
  };

  return (
    <DashboardLayout navItems={DOCTOR_NAV} title="My Patients">
      <div className="space-y-6">
        {/* Pending Requests */}
        {requests.length > 0 && (
          <div className="glass-card p-5 bg-rose-50/70 border-rose-200 space-y-3">
            <h3 className="font-bold text-ink text-sm">Pending Patient Requests ({requests.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {requests.map((req) => (
                <div key={req._id} className="bg-white border border-rose-100 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-ink text-sm">
                      {req.patientUserId?.firstName} {req.patientUserId?.lastName}
                    </div>
                    <div className="text-xs text-ink-muted">{req.patientUserId?.email}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleRequest(req._id, 'declined')} className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"><FiX /></button>
                    <button onClick={() => handleRequest(req._id, 'accepted')} className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100"><FiCheck /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Patient list */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="font-bold text-ink text-sm flex items-center gap-2">
              <FiUsers className="text-rose-500" /> Assigned Patients ({patients.length})
            </h3>
            {loading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500" /></div>
            ) : patients.length === 0 ? (
              <p className="text-xs text-ink-muted">No patients assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {patients.map((p) => (
                  <button
                    key={p.patientId}
                    onClick={() => setSelectedId(p.patientId)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition ${
                      selectedId === p.patientId
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                        : 'bg-blush-50 text-ink border-rose-100 hover:bg-rose-50'
                    }`}
                  >
                    <div className="font-bold text-sm">{p.firstName} {p.lastName}</div>
                    <div className={`text-xs mt-1 flex justify-between ${selectedId === p.patientId ? 'text-rose-100' : 'text-ink-muted'}`}>
                      <span>Weekly: {p.weeklyAdherence}%</span>
                      <span className="capitalize">{p.riskLevel}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Overview Panel */}
          <div className="lg:col-span-3 space-y-6">
            {loadingOverview ? (
              <div className="glass-card p-16 flex justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
              </div>
            ) : !overview ? (
              <div className="glass-card p-16 text-center text-ink-muted text-sm">Select a patient to view clinical records.</div>
            ) : (
              <>
                <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-2xl font-bold text-ink">{overview.user?.firstName} {overview.user?.lastName}</h2>
                      <RiskBadge level={overview.risk?.overallRisk || 'low'} score={overview.risk?.score || 0} />
                    </div>
                    <p className="text-xs text-ink-muted mt-1">
                      {overview.user?.email} · Blood Group: {overview.profile?.bloodGroup || 'Unknown'} · Weekly Adherence: {overview.weekly?.summary?.weeklyAdherencePercent ?? 0}%
                    </p>
                  </div>
                  <Button onClick={() => setShowMedModal(true)}>
                    <FiPlus /> Prescribe Medication
                  </Button>
                </div>

                {/* Medications */}
                <div className="glass-card p-6 space-y-3">
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <FiActivity className="text-rose-500" /> Active Medications ({overview.medications?.length || 0})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(overview.medications || []).map((m) => (
                      <div key={m._id} className="bg-blush-50 border border-rose-100 rounded-2xl p-4 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-ink text-sm">{m.medicineName} <span className="text-rose-600 font-medium">{m.dosage}</span></div>
                          <div className="text-xs text-ink-muted">{m.frequency} · {m.timeOfDay?.join(', ')}</div>
                        </div>
                        <button onClick={() => handleDeleteMed(m._id)} className="p-2 text-rose-500 hover:bg-rose-100 rounded-xl">
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Clinical Notes */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form onSubmit={handleAddNote} className="glass-card p-6 space-y-3">
                    <h3 className="font-bold text-ink flex items-center gap-2">
                      <FiFileText className="text-rose-500" /> Add Clinical Note
                    </h3>
                    <Input label="Title *" required value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} placeholder="e.g. Monthly checkup" />
                    <div className="grid grid-cols-2 gap-3">
                      <select className="input-field" value={noteForm.noteType} onChange={(e) => setNoteForm({ ...noteForm, noteType: e.target.value })}>
                        <option value="observation">Observation</option>
                        <option value="assessment">Assessment</option>
                        <option value="recommendation">Recommendation</option>
                        <option value="follow_up">Follow-up</option>
                      </select>
                      <Input placeholder="Diagnosis" value={noteForm.diagnosis} onChange={(e) => setNoteForm({ ...noteForm, diagnosis: e.target.value })} />
                    </div>
                    <textarea required rows={3} className="input-field" placeholder="Write clinical observations..." value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} />
                    <Button type="submit" fullWidth>Save Clinical Note</Button>
                  </form>

                  <div className="glass-card p-6 space-y-3">
                    <h3 className="font-bold text-ink">Recent Notes ({overview.notes?.length || 0})</h3>
                    <div className="space-y-2.5 max-h-80 overflow-y-auto">
                      {(overview.notes || []).length === 0 ? (
                        <p className="text-xs text-ink-muted">No clinical notes yet.</p>
                      ) : (
                        overview.notes.map((n) => (
                          <div key={n._id} className="bg-blush-50 border border-rose-100 rounded-2xl p-3.5 text-xs space-y-1">
                            <div className="flex justify-between font-bold text-ink">
                              <span>{n.title}</span>
                              <span className="text-rose-600 capitalize">{n.noteType.replace('_', ' ')}</span>
                            </div>
                            <p className="text-ink-soft">{n.content}</p>
                            <p className="text-ink-muted">{new Date(n.createdAt).toLocaleString()}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add Med Modal */}
      {showMedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">Prescribe Medication</h3>
              <button onClick={() => setShowMedModal(false)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            <form onSubmit={handleAddMed} className="space-y-3">
              <Input label="Medicine Name *" required value={medForm.medicineName} onChange={(e) => setMedForm({ ...medForm, medicineName: e.target.value })} />
              <Input label="Dosage *" required value={medForm.dosage} onChange={(e) => setMedForm({ ...medForm, dosage: e.target.value })} />
              <div>
                <label className="input-label">Times of Day</label>
                <div className="flex flex-wrap gap-2">
                  {TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        const next = medForm.timeOfDay.includes(t) ? medForm.timeOfDay.filter((x) => x !== t) : [...medForm.timeOfDay, t];
                        if (next.length) setMedForm({ ...medForm, timeOfDay: next });
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                        medForm.timeOfDay.includes(t) ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <Input label="Instructions" value={medForm.notes} onChange={(e) => setMedForm({ ...medForm, notes: e.target.value })} />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setShowMedModal(false)}>Cancel</Button>
                <Button type="submit">Add Medication</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
