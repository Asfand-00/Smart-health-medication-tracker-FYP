/**
 * DOCTOR DASHBOARD — DoctorDashboard.jsx
 * =========================================
 * Live doctor dashboard connected to /api/doctor/dashboard and /api/doctor/patients.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiClipboard, FiActivity, FiLayers, FiAlertTriangle, FiCpu } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { DOCTOR_NAV } from '../../config/navItems';
import { useAuth } from '../../context/AuthContext';
import { doctorService } from '../../api/doctor.service';
import RiskBadge from '../../components/ui/RiskBadge';
import toast from 'react-hot-toast';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dRes, pRes] = await Promise.all([
          doctorService.getDashboard(),
          doctorService.getPatients(),
        ]);
        setDashboard(dRes.data);
        setPatients(pRes.data || []);
      } catch {
        toast.error('Failed to load doctor dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = [
    { label: 'Active Patients', value: dashboard?.totalPatients ?? 0, sub: `${dashboard?.pendingRequests ?? 0} pending requests`, icon: FiUsers, color: 'from-rose-500 to-pink-500' },
    { label: 'Pending Prescriptions', value: dashboard?.pendingPrescriptions ?? 0, sub: 'Awaiting verification', icon: FiClipboard, color: 'from-pink-500 to-fuchsia-400' },
    { label: 'Plan Approvals', value: dashboard?.pendingPlanApprovals ?? 0, sub: 'Requests in queue', icon: FiLayers, color: 'from-rose-400 to-orange-400' },
    { label: 'Avg Weekly Adherence', value: `${dashboard?.averageWeeklyAdherence ?? 0}%`, sub: 'Across assigned patients', icon: FiActivity, color: 'from-emerald-500 to-teal-400' },
  ];

  return (
    <DashboardLayout navItems={DOCTOR_NAV} title="Doctor Dashboard">
      {/* Header */}
      <div className="glass-card p-6 mb-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Dr. {user?.firstName} {user?.lastName}</h2>
          <p className="text-ink-muted text-sm mt-1">
            {user?.speciality || 'Clinical Medication Supervision'} ·{' '}
            <span className="text-rose-600 font-semibold">{dashboard?.unreadAlerts ?? 0} unread alert(s)</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/prescriptions" className="btn-primary text-sm py-2.5 px-4">Verify Prescriptions</Link>
          <Link to="/medication-plans" className="btn-secondary text-sm py-2.5 px-4">Plan Approvals</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="stat-card">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-4 shadow-sm`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="text-2xl font-bold text-ink">{loading ? '…' : stat.value}</div>
              <div className="text-ink-soft text-sm font-medium">{stat.label}</div>
              <div className="text-ink-muted text-xs mt-1">{stat.sub}</div>
            </div>
          );
        })}
      </div>

      {/* High Risk Patients */}
      {dashboard?.highRiskPatients?.length > 0 && (
        <div className="glass-card p-5 mb-6 bg-rose-50/70 border-rose-200">
          <h3 className="font-bold text-rose-700 flex items-center gap-2 mb-3 text-sm">
            <FiAlertTriangle /> High-Risk Patients Requiring Attention
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dashboard.highRiskPatients.map((p) => (
              <div key={p.patientId} className="bg-white border border-rose-200 rounded-2xl p-3.5 flex items-center justify-between">
                <span className="font-semibold text-ink text-sm">{p.name}</span>
                <RiskBadge level={p.risk} score={p.score} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-ink font-bold flex items-center gap-2">
              <FiUsers className="w-4 h-4 text-rose-500" /> Assigned Patients
            </h3>
            <Link to="/doctor/patients" className="text-rose-600 text-xs font-semibold hover:underline">Manage All →</Link>
          </div>
          {loading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500" /></div>
          ) : patients.length === 0 ? (
            <p className="text-ink-muted text-sm py-6 text-center">No assigned patients yet.</p>
          ) : (
            <div className="space-y-3">
              {patients.map((patient) => (
                <Link
                  key={patient.patientId}
                  to="/doctor/patients"
                  className="flex items-center gap-4 p-3.5 rounded-2xl bg-blush-50 hover:bg-rose-50 border border-rose-100 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {patient.firstName?.[0]}{patient.lastName?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-ink text-sm font-semibold">{patient.firstName} {patient.lastName}</div>
                    <div className="text-ink-muted text-xs">{patient.medicationCount} meds · {patient.pendingPrescriptions} pending Rx</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className={`text-sm font-bold ${patient.weeklyAdherence >= 80 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {patient.weeklyAdherence}%
                    </div>
                    <div className="text-ink-muted text-[11px]">weekly</div>
                  </div>
                  <RiskBadge level={patient.riskLevel} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6 space-y-3">
          <h3 className="text-ink font-bold flex items-center gap-2">
            <FiCpu className="w-4 h-4 text-rose-500" /> Quick Clinical Actions
          </h3>
          {[
            { to: '/doctor/patients', title: 'Review Patient Records', desc: 'Overview, vitals, meds & notes' },
            { to: '/prescriptions', title: 'Verify / Issue Prescriptions', desc: 'Text-to-plan & encrypted files' },
            { to: '/medication-plans', title: 'Approve Plan Changes', desc: 'Patient proposals & templates' },
            { to: '/ai-insights', title: 'AI Risk Detection', desc: 'Predictions & interaction checks' },
            { to: '/reports', title: 'Clinical Reports & CSV', desc: 'Export adherence & PDF summaries' },
          ].map((a) => (
            <Link key={a.to} to={a.to} className="block p-3.5 rounded-2xl bg-blush-50 hover:bg-rose-50 border border-rose-100 transition">
              <div className="text-sm font-semibold text-ink">{a.title}</div>
              <div className="text-xs text-ink-muted">{a.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
