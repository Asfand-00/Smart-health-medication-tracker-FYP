import { useState, useEffect, useCallback } from 'react';
import { FiCpu, FiAlertTriangle, FiPlay, FiTrendingUp, FiCheckCircle, FiActivity } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { aiService } from '../api/ai.service';
import { caregiverService } from '../api/caregiver.service';
import { doctorService } from '../api/doctor.service';
import RiskBadge from '../components/ui/RiskBadge';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

const SEV_STYLE = {
  critical: 'bg-rose-50 border-rose-200 text-rose-800',
  high: 'bg-orange-50 border-orange-200 text-orange-800',
  moderate: 'bg-amber-50 border-amber-200 text-amber-800',
  medium: 'bg-amber-50 border-amber-200 text-amber-800',
  low: 'bg-emerald-50 border-emerald-200 text-emerald-800',
};

export default function AiInsightsPage() {
  const { user } = useAuth();
  const isPatient = user?.role === 'patient';
  const isDoctor = user?.role === 'doctor';
  const isCaregiver = user?.role === 'caregiver';

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [insights, setInsights] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [accuracy, setAccuracy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const loadPatients = async () => {
      try {
        if (isPatient) {
          setSelectedPatientId(user._id || user.id);
        } else if (isDoctor) {
          const res = await doctorService.getPatients();
          const pts = (res.data || []).map((p) => ({ id: p.patientId, name: `${p.firstName} ${p.lastName}` }));
          setPatients(pts);
          if (pts[0]) setSelectedPatientId(pts[0].id);
        } else if (isCaregiver) {
          const res = await caregiverService.getCaregiverPatients();
          const pts = (res.data || [])
            .filter((p) => p?.userId?._id)
            .map((p) => ({ id: p.userId._id, name: `${p.userId.firstName} ${p.userId.lastName}` }));
          setPatients(pts);
          if (pts[0]) setSelectedPatientId(pts[0].id);
        }
      } catch {
        setLoading(false);
      }
    };
    loadPatients();
  }, [isPatient, isDoctor, isCaregiver, user]);

  const loadData = useCallback(async () => {
    if (!selectedPatientId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const pid = isPatient ? undefined : selectedPatientId;
      const [insRes, alertRes, accRes] = await Promise.all([
        aiService.getInsights(pid),
        aiService.getAlerts(pid),
        aiService.getAccuracy(pid),
      ]);
      setInsights(insRes.data);
      setAlerts(alertRes.data || []);
      setAccuracy(accRes.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load AI insights');
    } finally {
      setLoading(false);
    }
  }, [selectedPatientId, isPatient]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunCheck = async () => {
    setRunning(true);
    try {
      const res = await aiService.runCheck(isPatient ? undefined : selectedPatientId);
      toast.success(`AI check complete! ${res.data?.created || 0} preventive alert(s) generated.`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to run AI check');
    } finally {
      setRunning(false);
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="AI Risk & Insights">
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiCpu className="text-rose-500" /> AI-Based Prediction & Risk Detection
            </h2>
            <p className="text-ink-muted text-sm mt-1">
              Rule-based & statistical missed-dose prediction, behavioural pattern analysis, drug interaction checks, and preventive alerts.
            </p>
          </div>
          <Button onClick={handleRunCheck} isLoading={running} disabled={!selectedPatientId}>
            <FiPlay className="w-4 h-4" /> Run AI Check Now
          </Button>
        </div>

        {/* Patient selector */}
        {!isPatient && patients.length > 0 && (
          <div className="glass-card p-4 flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">Patient:</span>
            {patients.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPatientId(p.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  selectedPatientId === p.id
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-white text-ink-soft border-rose-100 hover:bg-rose-50'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : !insights ? (
          <div className="glass-card p-12 text-center text-ink-muted text-sm">
            No assigned patient data available yet.
          </div>
        ) : (
          <>
            {/* Summary Banner */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="stat-card">
                <div className="text-xs text-ink-muted uppercase font-semibold">Risk Level</div>
                <div className="mt-2"><RiskBadge level={insights.summary.riskLevel} score={insights.summary.riskScore} /></div>
              </div>
              <div className="stat-card">
                <div className="text-xs text-ink-muted uppercase font-semibold">Adherence Rate</div>
                <div className="text-3xl font-bold text-rose-600 mt-1">{insights.summary.adherenceRate ?? 0}%</div>
                <div className="text-xs text-ink-muted mt-0.5 capitalize">Trend: {insights.summary.trend}</div>
              </div>
              <div className="stat-card">
                <div className="text-xs text-ink-muted uppercase font-semibold">Highest Miss Prob</div>
                <div className="text-3xl font-bold text-pink-600 mt-1">
                  {Math.round((insights.summary.highestMissProbability || 0) * 100)}%
                </div>
                <div className="text-xs text-ink-muted mt-0.5">Next upcoming dose</div>
              </div>
              <div className="stat-card">
                <div className="text-xs text-ink-muted uppercase font-semibold">Current Streak</div>
                <div className="text-3xl font-bold text-emerald-600 mt-1">{insights.behavior.currentStreak}d</div>
                <div className="text-xs text-ink-muted mt-0.5">Best: {insights.behavior.longestStreak} days</div>
              </div>
            </div>

            <div className="glass-card p-5 bg-blush-50 border-rose-200 flex items-center gap-3">
              <FiActivity className="w-5 h-5 text-rose-500 flex-shrink-0" />
              <p className="text-sm font-semibold text-ink">{insights.summary.headline}</p>
              {accuracy && accuracy.predictions > 0 && (
                <span className="ml-auto text-xs font-semibold text-rose-600 bg-white px-3 py-1 rounded-full border border-rose-200">
                  Precision: {Math.round((accuracy.precision || 0) * 100)}% ({accuracy.confirmedMisses}/{accuracy.predictions})
                </span>
              )}
            </div>

            {/* Upcoming Dose Predictions + Risk Flags */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink flex items-center gap-2">
                  <FiTrendingUp className="text-rose-500" /> Missed-Dose Probability Predictions
                </h3>
                {insights.predictions.predictions.length === 0 ? (
                  <p className="text-sm text-ink-muted">No active medications to score.</p>
                ) : (
                  <div className="space-y-3">
                    {insights.predictions.predictions.map((p, i) => {
                      const pct = Math.round(p.probability * 100);
                      return (
                        <div key={i} className="bg-blush-50 border border-rose-100 rounded-2xl p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-ink text-sm">{p.medicineName}</span>{' '}
                              <span className="text-xs text-ink-muted">({p.dosage} · {p.timeOfDay})</span>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${SEV_STYLE[p.riskLevel]}`}>
                              {pct}% miss risk
                            </span>
                          </div>
                          <div className="h-2 bg-white rounded-full overflow-hidden border border-rose-100">
                            <div
                              className={`h-full rounded-full ${pct >= 55 ? 'bg-rose-500' : pct >= 35 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {p.reasons?.[0] && <p className="text-xs text-ink-muted">{p.reasons[0]}</p>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink flex items-center gap-2">
                  <FiAlertTriangle className="text-rose-500" /> Detected Risk Flags ({insights.risks.flags.length})
                </h3>
                {insights.risks.flags.length === 0 ? (
                  <div className="p-6 text-center bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 text-sm font-medium">
                    ✅ No active risk flags detected. Adherence habits look healthy!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {insights.risks.flags.map((f, i) => (
                      <div key={i} className={`rounded-2xl p-4 border ${SEV_STYLE[f.severity] || SEV_STYLE.moderate}`}>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-sm">{f.title}</h4>
                          <span className="text-[10px] font-bold uppercase tracking-wider">{f.severity}</span>
                        </div>
                        <p className="text-xs mt-1 opacity-90">{f.detail}</p>
                        <p className="text-xs mt-2 font-semibold">💡 {f.recommendation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Behavioral Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink">Miss Rate by Time Slot</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {insights.behavior.bySlot.map((s) => {
                    const pct = s.missRate === null ? 0 : Math.round(s.missRate * 100);
                    return (
                      <div key={s.slot} className="bg-blush-50 border border-rose-100 rounded-2xl p-4 text-center">
                        <div className="text-xs font-semibold text-ink-muted">{s.slot}</div>
                        <div className={`text-2xl font-bold mt-1 ${pct >= 40 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {s.missRate === null ? '—' : `${pct}%`}
                        </div>
                        <div className="text-[11px] text-ink-muted">{s.missed}/{s.total} missed</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-500" /> Personalized Recommendations
                </h3>
                <div className="space-y-2.5">
                  {insights.recommendations.map((rec, i) => (
                    <div key={i} className={`rounded-2xl p-3.5 border text-xs ${SEV_STYLE[rec.priority] || SEV_STYLE.low}`}>
                      <div className="font-bold">{rec.title}</div>
                      <p className="mt-0.5 opacity-90">{rec.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Alert History */}
            <div className="glass-card p-6 space-y-3">
              <h3 className="font-bold text-ink">Preventive AI Alert History ({alerts.length})</h3>
              {alerts.length === 0 ? (
                <p className="text-sm text-ink-muted">No preventive alerts recorded yet. Click "Run AI Check Now" to evaluate upcoming doses.</p>
              ) : (
                <div className="space-y-2">
                  {alerts.slice(0, 10).map((a) => (
                    <div key={a._id} className="bg-blush-50 border border-rose-100 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-ink">{a.title}</span>
                        <p className="text-ink-muted mt-0.5">{a.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2.5 py-0.5 rounded-full font-semibold border capitalize ${SEV_STYLE[a.severity] || SEV_STYLE.moderate}`}>
                          {a.severity}
                        </span>
                        <span className="text-ink-muted">{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
