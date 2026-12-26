import { useState, useEffect, useCallback } from 'react';
import { FiLayers, FiPlus, FiCheck, FiX, FiTrash2, FiPlay, FiClipboard } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { medicationPlanService } from '../api/medicationPlan.service';
import { caregiverService } from '../api/caregiver.service';
import { doctorService } from '../api/doctor.service';
import { medicationService } from '../api/medication.service';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

const TIMES = ['Morning', 'Afternoon', 'Evening', 'Night'];
const REQ_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function MedicationPlansPage() {
  const { user } = useAuth();
  const isPatient = user?.role === 'patient';
  const isCaregiver = user?.role === 'caregiver';
  const isDoctor = user?.role === 'doctor';

  const [tab, setTab] = useState(isDoctor ? 'approvals' : 'templates');
  const [templates, setTemplates] = useState([]);
  const [requests, setRequests] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [myMeds, setMyMeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatientForApply, setSelectedPatientForApply] = useState('');
  const [loading, setLoading] = useState(true);

  // Request modal
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({
    type: 'add',
    reviewerId: '',
    medicationId: '',
    medicineName: '',
    dosage: '',
    frequency: 'daily',
    timeOfDay: ['Morning'],
    reason: '',
  });

  // Template modal
  const [showTplModal, setShowTplModal] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: '',
    description: '',
    category: "Alzheimer's",
    medicineName: '',
    dosage: '',
    frequency: 'daily',
    timeOfDay: ['Morning'],
    notes: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const calls = [
        medicationPlanService.listTemplates(),
        medicationPlanService.listRequests(),
      ];
      if (isCaregiver || isDoctor) calls.push(medicationPlanService.listPending('all'));
      if (isPatient) {
        calls.push(caregiverService.getMyTeam());
        calls.push(doctorService.getMyDoctors());
        calls.push(medicationService.getAll());
      } else if (isCaregiver) {
        calls.push(caregiverService.getCaregiverPatients());
      } else if (isDoctor) {
        calls.push(doctorService.getPatients());
      }

      const results = await Promise.allSettled(calls);
      if (results[0].status === 'fulfilled') setTemplates(results[0].value.data || []);
      if (results[1].status === 'fulfilled') setRequests(results[1].value.data || []);

      let idx = 2;
      if (isCaregiver || isDoctor) {
        if (results[idx].status === 'fulfilled') setPendingApprovals(results[idx].value.data || []);
        idx++;
      }
      if (isPatient) {
        const cgList = results[idx]?.status === 'fulfilled' ? results[idx].value.data || [] : [];
        const docList = results[idx + 1]?.status === 'fulfilled' ? results[idx + 1].value.data || [] : [];
        const medsList = results[idx + 2]?.status === 'fulfilled' ? results[idx + 2].value.data || [] : [];
        setReviewers([
          ...docList.map((d) => ({ id: d._id, label: `Dr. ${d.firstName} ${d.lastName} (Doctor)` })),
          ...cgList.map((c) => ({ id: c._id, label: `${c.firstName} ${c.lastName} (Caregiver)` })),
        ]);
        setMyMeds(medsList);
      } else if (isCaregiver && results[idx]?.status === 'fulfilled') {
        const pts = (results[idx].value.data || [])
          .filter((p) => p?.userId?._id)
          .map((p) => ({ id: p.userId._id, name: `${p.userId.firstName} ${p.userId.lastName}` }));
        setPatients(pts);
        if (pts[0] && !selectedPatientForApply) setSelectedPatientForApply(pts[0].id);
      } else if (isDoctor && results[idx]?.status === 'fulfilled') {
        const pts = (results[idx].value.data || []).map((p) => ({ id: p.patientId, name: `${p.firstName} ${p.lastName}` }));
        setPatients(pts);
        if (pts[0] && !selectedPatientForApply) setSelectedPatientForApply(pts[0].id);
      }
    } catch {
      toast.error('Failed to load medication plans');
    } finally {
      setLoading(false);
    }
  }, [isPatient, isCaregiver, isDoctor, selectedPatientForApply]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApplyTemplate = async (tplId) => {
    try {
      const payload = isPatient ? {} : { patientUserId: selectedPatientForApply };
      if (!isPatient && !selectedPatientForApply) return toast.error('Select a patient first');
      const res = await medicationPlanService.applyTemplate(tplId, payload);
      toast.success(res.message || 'Template applied!');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply template');
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    try {
      await medicationPlanService.createTemplate({
        name: tplForm.name,
        description: tplForm.description,
        category: tplForm.category,
        items: [{
          medicineName: tplForm.medicineName,
          dosage: tplForm.dosage,
          frequency: tplForm.frequency,
          timeOfDay: tplForm.timeOfDay,
          notes: tplForm.notes,
        }],
      });
      toast.success('Template saved!');
      setShowTplModal(false);
      setTplForm({ name: '', description: '', category: "Alzheimer's", medicineName: '', dosage: '', frequency: 'daily', timeOfDay: ['Morning'], notes: '' });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create template');
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    try {
      await medicationPlanService.createRequest({
        type: reqForm.type,
        reviewerId: reqForm.reviewerId,
        medicationId: reqForm.type !== 'add' ? reqForm.medicationId : undefined,
        proposed: reqForm.type !== 'stop' ? {
          medicineName: reqForm.medicineName,
          dosage: reqForm.dosage,
          frequency: reqForm.frequency,
          timeOfDay: reqForm.timeOfDay,
        } : undefined,
        reason: reqForm.reason,
      });
      toast.success('Plan change request sent for approval!');
      setShowReqModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    }
  };

  const handleReview = async (id, status) => {
    try {
      await medicationPlanService.reviewRequest(id, status, `${status} by ${user.firstName}`);
      toast.success(`Request ${status}!`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review request');
    }
  };

  const handleCancel = async (id) => {
    try {
      await medicationPlanService.cancelRequest(id);
      toast.success('Request cancelled');
      loadAll();
    } catch {
      toast.error('Failed to cancel');
    }
  };

  const toggleTime = (setter, current, t) => {
    const next = current.includes(t) ? current.filter((x) => x !== t) : [...current, t];
    if (next.length) setter(next);
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Plans & Templates">
      <div className="space-y-6">
        <div className="glass-card p-6 bg-gradient-to-r from-pink-50 via-white to-rose-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiLayers className="text-rose-500" /> Medication Plans & Templates
            </h2>
            <p className="text-ink-muted text-sm mt-1">
              Apply reusable treatment templates, propose medication changes, and manage supervisor approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isPatient && (
              <Button onClick={() => setShowReqModal(true)}>
                <FiClipboard className="w-4 h-4" /> Request Plan Change
              </Button>
            )}
            <Button variant="secondary" onClick={() => setShowTplModal(true)}>
              <FiPlus className="w-4 h-4" /> New Template
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'templates', label: `Templates (${templates.length})` },
            { id: 'requests', label: `My Requests (${requests.length})` },
            ...(isCaregiver || isDoctor ? [{ id: 'approvals', label: `Approval Queue (${pendingApprovals.filter((r) => r.status === 'pending').length})` }] : []),
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition ${
                tab === t.id
                  ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                  : 'bg-white text-ink-soft border-rose-100 hover:bg-rose-50'
              }`}
            >
              {t.label}
            </button>
          ))}

          {!isPatient && tab === 'templates' && patients.length > 0 && (
            <select
              value={selectedPatientForApply}
              onChange={(e) => setSelectedPatientForApply(e.target.value)}
              className="ml-auto input-field max-w-xs py-2"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>Apply to: {p.name}</option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : tab === 'templates' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {templates.map((tpl) => (
              <div key={tpl._id} className="glass-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100">
                      {tpl.category}
                    </span>
                    <h3 className="font-bold text-ink mt-2">{tpl.name}</h3>
                  </div>
                  {tpl.isGlobal && (
                    <span className="text-[10px] font-semibold text-pink-700 bg-pink-50 border border-pink-200 px-2 py-0.5 rounded-full">
                      Standard
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted">{tpl.description || 'Reusable treatment schedule.'}</p>
                <div className="space-y-1.5">
                  {tpl.items?.map((item, i) => (
                    <div key={i} className="text-xs bg-blush-50 border border-rose-100 rounded-xl px-3 py-2 flex justify-between">
                      <span className="font-semibold text-ink">{item.medicineName} ({item.dosage})</span>
                      <span className="text-ink-muted">{item.timeOfDay?.join(', ')}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-auto pt-2 border-t border-rose-100">
                  <button
                    onClick={() => handleApplyTemplate(tpl._id)}
                    className="flex-1 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <FiPlay className="w-3.5 h-3.5" /> Apply Plan
                  </button>
                  {!tpl.isGlobal && (
                    <button
                      onClick={async () => {
                        await medicationPlanService.deleteTemplate(tpl._id);
                        toast.success('Template deleted');
                        loadAll();
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'requests' ? (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="glass-card p-12 text-center text-ink-muted text-sm">No plan change requests submitted yet.</div>
            ) : (
              requests.map((r) => (
                <div key={r._id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold uppercase text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                        {r.type}
                      </span>
                      <span className="font-bold text-ink">
                        {r.proposed?.medicineName || r.medicationSnapshot?.medicineName}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${REQ_BADGE[r.status]}`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Reviewer: {r.reviewerId ? `${r.reviewerId.firstName} ${r.reviewerId.lastName} (${r.reviewerId.role})` : 'Assigned supervisor'}
                      {r.proposed?.timeOfDay?.length ? ` · Times: ${r.proposed.timeOfDay.join(', ')}` : ''}
                    </p>
                    {r.reason && <p className="text-xs text-ink-soft italic">"{r.reason}"</p>}
                  </div>
                  {r.status === 'pending' && isPatient && (
                    <Button variant="danger" onClick={() => handleCancel(r._id)}>Cancel</Button>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {pendingApprovals.length === 0 ? (
              <div className="glass-card p-12 text-center text-ink-muted text-sm">No plan approval requests in your queue.</div>
            ) : (
              pendingApprovals.map((r) => (
                <div key={r._id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold uppercase text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                        {r.type}
                      </span>
                      <span className="font-bold text-ink">
                        {r.proposed?.medicineName || r.medicationSnapshot?.medicineName} ({r.proposed?.dosage || r.medicationSnapshot?.dosage})
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${REQ_BADGE[r.status]}`}>
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Patient: <strong className="text-ink-soft">{r.patientUserId?.firstName} {r.patientUserId?.lastName}</strong>
                      {r.proposed?.timeOfDay?.length ? ` · Proposed times: ${r.proposed.timeOfDay.join(', ')}` : ''}
                    </p>
                    {r.reason && <p className="text-xs text-ink-soft italic">Reason: "{r.reason}"</p>}
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button variant="danger" onClick={() => handleReview(r._id, 'rejected')}>
                        <FiX /> Reject
                      </Button>
                      <Button onClick={() => handleReview(r._id, 'approved')}>
                        <FiCheck /> Approve
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Request Change Modal */}
      {showReqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">Propose Medication Plan Change</h3>
              <button onClick={() => setShowReqModal(false)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="input-label">Change Type *</label>
                <select className="input-field" value={reqForm.type} onChange={(e) => setReqForm({ ...reqForm, type: e.target.value })}>
                  <option value="add">Add New Medication</option>
                  <option value="update">Update Existing Medication</option>
                  <option value="stop">Stop Medication</option>
                </select>
              </div>
              <div>
                <label className="input-label">Send To (Doctor / Caregiver) *</label>
                <select required className="input-field" value={reqForm.reviewerId} onChange={(e) => setReqForm({ ...reqForm, reviewerId: e.target.value })}>
                  <option value="">Select reviewer...</option>
                  {reviewers.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </div>
              {reqForm.type !== 'add' && (
                <div>
                  <label className="input-label">Medication *</label>
                  <select required className="input-field" value={reqForm.medicationId} onChange={(e) => {
                    const med = myMeds.find((m) => m._id === e.target.value);
                    setReqForm({
                      ...reqForm,
                      medicationId: e.target.value,
                      medicineName: med?.medicineName || '',
                      dosage: med?.dosage || '',
                      timeOfDay: med?.timeOfDay || ['Morning'],
                    });
                  }}>
                    <option value="">Select medication...</option>
                    {myMeds.map((m) => <option key={m._id} value={m._id}>{m.medicineName} ({m.dosage})</option>)}
                  </select>
                </div>
              )}
              {reqForm.type !== 'stop' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Medicine Name *" required value={reqForm.medicineName} onChange={(e) => setReqForm({ ...reqForm, medicineName: e.target.value })} />
                    <Input label="Dosage *" required value={reqForm.dosage} onChange={(e) => setReqForm({ ...reqForm, dosage: e.target.value })} />
                  </div>
                  <div>
                    <label className="input-label">Times of Day</label>
                    <div className="flex flex-wrap gap-2">
                      {TIMES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleTime((next) => setReqForm({ ...reqForm, timeOfDay: next }), reqForm.timeOfDay, t)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                            reqForm.timeOfDay.includes(t) ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <Input label="Reason" placeholder="Explain why you're requesting this change" value={reqForm.reason} onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })} />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setShowReqModal(false)}>Cancel</Button>
                <Button type="submit">Submit Request</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Template Modal */}
      {showTplModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">Create Medication Template</h3>
              <button onClick={() => setShowTplModal(false)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            <form onSubmit={handleCreateTemplate} className="space-y-3">
              <Input label="Template Name *" required placeholder="e.g. Morning Senior Wellness" value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} />
              <Input label="Category" value={tplForm.category} onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })} />
              <Input label="Description" value={tplForm.description} onChange={(e) => setTplForm({ ...tplForm, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Medicine Name *" required value={tplForm.medicineName} onChange={(e) => setTplForm({ ...tplForm, medicineName: e.target.value })} />
                <Input label="Dosage *" required value={tplForm.dosage} onChange={(e) => setTplForm({ ...tplForm, dosage: e.target.value })} />
              </div>
              <div>
                <label className="input-label">Times of Day</label>
                <div className="flex flex-wrap gap-2">
                  {TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleTime((next) => setTplForm({ ...tplForm, timeOfDay: next }), tplForm.timeOfDay, t)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                        tplForm.timeOfDay.includes(t) ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <Button variant="secondary" onClick={() => setShowTplModal(false)}>Cancel</Button>
                <Button type="submit">Save Template</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
