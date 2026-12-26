/**
 * ADMIN DASHBOARD — AdminDashboard.jsx
 * =====================================
 * Full Sprint 12 Admin Panel wired to /api/admin/* endpoints.
 * Supports sections: overview | users | roles | analytics | alerts | system
 */

import { useState, useEffect, useCallback } from 'react';
import {
  FiUsers, FiShield, FiBarChart2, FiSettings, FiActivity,
  FiEdit2, FiTrash2, FiSearch, FiX, FiPlus, FiRadio,
  FiDownload, FiPlay, FiUnlock, FiRefreshCw, FiCheckCircle
} from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { ADMIN_NAV } from '../../config/navItems';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../api/admin.service';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';

const SECTION_TITLE = {
  overview: 'Admin Overview',
  users: 'User Management',
  roles: 'Roles & Access Control',
  analytics: 'Platform Analytics',
  alerts: 'Broadcast & Alerts',
  system: 'System Settings',
};

const JOBS = [
  { id: 'generate-reminders', label: 'Generate Daily Reminders' },
  { id: 'escalate-reminders', label: 'Run Escalation Check' },
  { id: 'ai-alerts', label: 'Run AI Preventive Alerts' },
  { id: 'recalculate-risk', label: 'Recalculate Risk Scores' },
  { id: 'expire-prescriptions', label: 'Expire Old Prescriptions' },
];

const AdminDashboard = ({ section = 'overview' }) => {
  const { user } = useAuth();
  const [dash, setDash] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [runningJob, setRunningJob] = useState('');

  // Edit / Create modals
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '', role: 'patient', isActive: true });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'patient', phone: '' });
  const [saving, setSaving] = useState(false);

  // Broadcast form
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '', roles: ['patient', 'caregiver', 'doctor'], priority: 'normal' });
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, uRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.listUsers({ limit: 100 }),
      ]);
      setDash(dRes.data);
      setUsers(uRes.data?.users || []);

      if (section === 'analytics' || section === 'overview') {
        const rRes = await adminService.getReportsOverview(6);
        setReports(rRes.data);
      }
      if (section === 'alerts') {
        const aRes = await adminService.getAlerts();
        setAlerts(aRes.data);
      }
      if (section === 'system') {
        const cRes = await adminService.getConfig();
        setConfig(cRes.data);
      }
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRunJob = async (jobId) => {
    setRunningJob(jobId);
    try {
      const res = await adminService.runJob(jobId);
      toast.success(res.message || `Job ${jobId} finished`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Job failed');
    } finally {
      setRunningJob('');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createUser(createForm);
      toast.success('User created!');
      setShowCreate(false);
      setCreateForm({ firstName: '', lastName: '', email: '', password: '', role: 'patient', phone: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editForm.role !== editingUser.role) {
        await adminService.setUserRole(editingUser._id, editForm.role);
      }
      if (editForm.isActive !== editingUser.isActive) {
        await adminService.setUserStatus(editingUser._id, editForm.isActive);
      }
      await adminService.updateUser(editingUser._id, {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        email: editForm.email,
      });
      toast.success('User updated successfully');
      setEditingUser(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRole = async (u, nextRole) => {
    if (u.role === nextRole) return;
    try {
      await adminService.setUserRole(u._id, nextRole);
      toast.success(`Role changed to ${nextRole}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change role');
    }
  };

  const handleUnlock = async (id) => {
    try {
      await adminService.unlockUser(id);
      toast.success('Account unlocked');
    } catch {
      toast.error('Failed to unlock user');
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Delete this user account permanently?')) return;
    try {
      await adminService.deleteUser(userId);
      toast.success('User deleted');
      loadData();
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const handleExport = async (type) => {
    try {
      const blob = await adminService.exportCsv(type);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${type} CSV`);
    } catch {
      toast.error('Export failed');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setSendingBroadcast(true);
    try {
      const res = await adminService.broadcast(broadcastForm);
      toast.success(res.message || 'Broadcast sent!');
      setBroadcastForm({ title: '', message: '', roles: ['patient', 'caregiver', 'doctor'], priority: 'normal' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Broadcast failed');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateConfig(config);
      toast.success('Platform configuration saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = !roleFilter || u.role === roleFilter;
    const q = searchQuery.toLowerCase();
    const matchQ =
      !q ||
      u.firstName?.toLowerCase().includes(q) ||
      u.lastName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const renderUserTable = (showRoleDropdown = false) => (
    <div className="glass-card p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-3">
        <h3 className="text-ink font-bold flex items-center gap-2">
          <FiUsers className="w-5 h-5 text-rose-500" />
          {showRoleDropdown ? 'Assign Roles & Permissions' : `Registered Users (${filteredUsers.length})`}
        </h3>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-56">
            <Input icon={FiSearch} placeholder="Search users..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <select className="input-field w-auto py-2.5" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            <option value="patient">Patient</option>
            <option value="caregiver">Caregiver</option>
            <option value="doctor">Doctor</option>
            <option value="admin">Admin</option>
          </select>
          <Button onClick={() => setShowCreate(true)} className="py-2.5 px-4 text-sm">
            <FiPlus /> Add User
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-rose-100 text-ink-muted text-xs uppercase">
              <th className="py-3 px-3">Name</th>
              <th className="py-3 px-3">Email</th>
              <th className="py-3 px-3">Role</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u._id} className="border-b border-rose-50 hover:bg-rose-50/40 transition">
                <td className="py-3 px-3 font-semibold text-ink">
                  {u.firstName} {u.lastName}
                </td>
                <td className="py-3 px-3 text-ink-muted text-xs">{u.email}</td>
                <td className="py-3 px-3">
                  {showRoleDropdown ? (
                    <select
                      className="input-field py-1 px-2 text-xs w-auto"
                      value={u.role}
                      disabled={u._id === (user?._id || user?.id)}
                      onChange={(e) => handleQuickRole(u, e.target.value)}
                    >
                      <option value="patient">patient</option>
                      <option value="caregiver">caregiver</option>
                      <option value="doctor">doctor</option>
                      <option value="admin">admin</option>
                    </select>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-rose-50 text-rose-700 border border-rose-100">
                      {u.role}
                    </span>
                  )}
                </td>
                <td className="py-3 px-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    u.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-3 text-right">
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => {
                        setEditingUser(u);
                        setEditForm({ firstName: u.firstName, lastName: u.lastName, email: u.email, role: u.role, isActive: u.isActive });
                      }}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                      title="Edit"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleUnlock(u._id)} className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100" title="Unlock">
                      <FiUnlock className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(u._id)}
                      disabled={u._id === (user?._id || user?.id)}
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-40"
                      title="Delete"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <DashboardLayout navItems={ADMIN_NAV} title={SECTION_TITLE[section] || 'Admin Panel'}>
      <div className="space-y-6">
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">{SECTION_TITLE[section] || 'System Overview'}</h2>
            <p className="text-ink-muted text-sm mt-1">
              Super Admin: <span className="text-rose-600 font-semibold">{user?.email}</span> · Database:{' '}
              <span className="text-emerald-600 font-semibold capitalize">{dash?.system?.database?.state || 'connected'}</span>
            </p>
          </div>
          <button onClick={loadData} className="btn-secondary py-2 px-4 text-sm flex items-center gap-2 self-start">
            <FiRefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : section === 'overview' ? (
          <>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: dash?.users?.total ?? users.length, sub: `${dash?.users?.newThisWeek ?? 0} new this week`, icon: FiUsers, color: 'from-rose-500 to-pink-500' },
                { label: 'Active Medications', value: dash?.activity?.medications ?? 0, sub: `${dash?.activity?.dosesToday ?? 0} doses today`, icon: FiActivity, color: 'from-pink-500 to-fuchsia-400' },
                { label: 'Pending Rx / Alerts', value: `${dash?.activity?.prescriptionsPending ?? 0} / ${dash?.activity?.aiAlerts24h ?? 0}`, sub: `${dash?.activity?.highRiskPatients ?? 0} high-risk patients`, icon: FiShield, color: 'from-rose-400 to-orange-400' },
                { label: 'System Status', value: dash?.system?.status === 'healthy' ? 'Healthy' : 'Degraded', sub: `Memory ${dash?.system?.memory?.rssMb ?? 0} MB`, icon: FiCheckCircle, color: 'from-emerald-500 to-teal-400' },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
                    <s.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-2xl font-bold text-ink">{s.value}</div>
                  <div className="text-sm font-medium text-ink-soft">{s.label}</div>
                  <div className="text-xs text-ink-muted mt-0.5">{s.sub}</div>
                </div>
              ))}
            </div>

            {/* Background Jobs */}
            <div className="glass-card p-6">
              <h3 className="font-bold text-ink mb-3 flex items-center gap-2">
                <FiPlay className="text-rose-500" /> Background Jobs Control
              </h3>
              <div className="flex flex-wrap gap-2">
                {JOBS.map((j) => (
                  <Button
                    key={j.id}
                    variant="secondary"
                    isLoading={runningJob === j.id}
                    onClick={() => handleRunJob(j.id)}
                    className="py-2 px-4 text-xs"
                  >
                    {j.label}
                  </Button>
                ))}
              </div>
            </div>

            {renderUserTable(false)}
          </>
        ) : section === 'users' ? (
          renderUserTable(false)
        ) : section === 'roles' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { role: 'Patient', count: dash?.users?.byRole?.patient ?? 0, perms: 'Medications, Reminders, Vitals, Mood, Rx Upload, Reports' },
                { role: 'Caregiver', count: dash?.users?.byRole?.caregiver ?? 0, perms: 'Monitoring, Notes, Cognitive, Alerts, Rx & Plan Approvals' },
                { role: 'Doctor', count: dash?.users?.byRole?.doctor ?? 0, perms: 'Patients, Clinical Notes, Rx Verification, AI Risk, Analytics' },
                { role: 'Admin', count: dash?.users?.byRole?.admin ?? 0, perms: 'Users, Roles, Config, Broadcasts, Audit Logs, Jobs' },
              ].map((r) => (
                <div key={r.role} className="stat-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink">{r.role}</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100">{r.count} users</span>
                  </div>
                  <p className="text-xs text-ink-muted">{r.perms}</p>
                </div>
              ))}
            </div>
            {renderUserTable(true)}
          </>
        ) : section === 'analytics' ? (
          <>
            <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-ink flex items-center gap-2"><FiBarChart2 className="text-rose-500" /> Export Platform Reports (CSV)</h3>
                <p className="text-xs text-ink-muted mt-0.5">Overall platform adherence: <strong className="text-rose-600">{reports?.platformAdherencePercent ?? 0}%</strong> across {reports?.totalDosesLogged ?? 0} logged doses.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['users', 'adherence', 'audit'].map((type) => (
                  <Button key={type} variant="secondary" onClick={() => handleExport(type)} className="py-2 px-4 text-xs capitalize">
                    <FiDownload className="w-3.5 h-3.5" /> {type} CSV
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-3">
                <h3 className="font-bold text-ink">Top Prescribed Medications</h3>
                {(reports?.topMedications || []).length === 0 ? (
                  <p className="text-sm text-ink-muted">No medication data yet.</p>
                ) : (
                  reports.topMedications.map((m) => (
                    <div key={m.name} className="flex items-center justify-between text-sm bg-blush-50 border border-rose-100 rounded-xl px-4 py-2.5">
                      <span className="capitalize font-semibold text-ink">{m.name}</span>
                      <span className="text-xs font-bold text-rose-600">{m.count} prescription(s)</span>
                    </div>
                  ))
                )}
              </div>

              <div className="glass-card p-6 space-y-3">
                <h3 className="font-bold text-ink">Risk & Prescription Distribution</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {Object.entries(reports?.riskDistribution || {}).map(([k, v]) => (
                    <div key={k} className="bg-blush-50 border border-rose-100 rounded-xl p-3 flex justify-between">
                      <span className="capitalize text-ink-soft font-medium">{k} Risk</span>
                      <span className="font-bold text-ink">{v}</span>
                    </div>
                  ))}
                  {Object.entries(reports?.prescriptionsByStatus || {}).map(([k, v]) => (
                    <div key={k} className="bg-pink-50 border border-pink-100 rounded-xl p-3 flex justify-between">
                      <span className="capitalize text-pink-800 font-medium">Rx: {k}</span>
                      <span className="font-bold text-ink">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : section === 'alerts' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleBroadcast} className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <FiRadio className="text-rose-500" /> Send System Broadcast
              </h3>
              <Input label="Title *" required value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} placeholder="e.g. Scheduled Maintenance Notice" />
              <div>
                <label className="input-label">Message *</label>
                <textarea required rows={3} className="input-field" value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} placeholder="Write announcement..." />
              </div>
              <div>
                <label className="input-label">Target Roles</label>
                <div className="flex flex-wrap gap-2">
                  {['patient', 'caregiver', 'doctor'].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        const next = broadcastForm.roles.includes(role) ? broadcastForm.roles.filter((r) => r !== role) : [...broadcastForm.roles, role];
                        if (next.length) setBroadcastForm({ ...broadcastForm, roles: next });
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border capitalize ${
                        broadcastForm.roles.includes(role) ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <select className="input-field" value={broadcastForm.priority} onChange={(e) => setBroadcastForm({ ...broadcastForm, priority: e.target.value })}>
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical Priority</option>
              </select>
              <Button type="submit" fullWidth isLoading={sendingBroadcast}>Send Broadcast</Button>
            </form>

            <div className="glass-card p-6 space-y-3">
              <h3 className="font-bold text-ink">Platform Alerts (Last 7 Days)</h3>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-blush-50 border border-rose-100 rounded-2xl p-4">
                  <div className="text-2xl font-bold text-rose-600">{alerts?.escalationsThisWeek ?? 0}</div>
                  <div className="text-xs text-ink-muted">Escalations</div>
                </div>
                <div className="bg-blush-50 border border-rose-100 rounded-2xl p-4">
                  <div className="text-2xl font-bold text-pink-600">{alerts?.aiAlerts?.length ?? 0}</div>
                  <div className="text-xs text-ink-muted">AI Alerts</div>
                </div>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(alerts?.aiAlerts || []).slice(0, 8).map((a) => (
                  <div key={a._id} className="bg-blush-50 border border-rose-100 rounded-xl p-3 text-xs">
                    <div className="font-bold text-ink">{a.title}</div>
                    <p className="text-ink-muted mt-0.5">{a.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* System Settings */
          config && (
            <form onSubmit={handleSaveConfig} className="glass-card p-6 space-y-5 max-w-3xl">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <FiSettings className="text-rose-500" /> Platform Configuration
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Application Name" value={config.appName || ''} onChange={(e) => setConfig({ ...config, appName: e.target.value })} />
                <Input label="Grace Period (Minutes)" type="number" value={config.gracePeriodMinutes ?? 15} onChange={(e) => setConfig({ ...config, gracePeriodMinutes: Number(e.target.value) })} />
                <Input label="AI Alert Threshold (0-1)" type="number" step="0.05" value={config.ai?.alertThreshold ?? 0.5} onChange={(e) => setConfig({ ...config, ai: { ...config.ai, alertThreshold: Number(e.target.value) } })} />
                <Input label="Password Min Length" type="number" value={config.security?.passwordMinLength ?? 6} onChange={(e) => setConfig({ ...config, security: { ...config.security, passwordMinLength: Number(e.target.value) } })} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {[
                  { key: 'allowRegistration', label: 'Allow Public Registration' },
                  { key: 'maintenanceMode', label: 'Maintenance Mode' },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-3 p-3.5 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config[opt.key])}
                      onChange={(e) => setConfig({ ...config, [opt.key]: e.target.checked })}
                      className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                    />
                    <span className="font-medium text-ink">{opt.label}</span>
                  </label>
                ))}
                <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.prescriptions?.requireDoctorVerification)}
                    onChange={(e) => setConfig({ ...config, prescriptions: { ...config.prescriptions, requireDoctorVerification: e.target.checked } })}
                    className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                  />
                  <span className="font-medium text-ink">Require Doctor Rx Verification</span>
                </label>
                <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.ai?.enabled)}
                    onChange={(e) => setConfig({ ...config, ai: { ...config.ai, enabled: e.target.checked } })}
                    className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                  />
                  <span className="font-medium text-ink">Enable AI Risk Predictions</span>
                </label>
              </div>
              <Button type="submit" isLoading={saving}>Save Configuration</Button>
            </form>
          )
        )}
      </div>

      {/* Create User Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-ink">Create New Account</h3>
              <button onClick={() => setShowCreate(false)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input label="First Name *" required value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })} />
                <Input label="Last Name *" required value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })} />
              </div>
              <Input label="Email *" type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              <Input label="Password *" type="password" required value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
              <select className="input-field" value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}>
                <option value="patient">Patient</option>
                <option value="caregiver">Caregiver</option>
                <option value="doctor">Doctor</option>
                <option value="admin">Admin</option>
              </select>
              <div className="flex gap-2 pt-2">
                <Button variant="secondary" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" className="flex-1" isLoading={saving}>Create User</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-ink">Edit User</h3>
              <button onClick={() => setEditingUser(null)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input label="First Name" value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} required />
                <Input label="Last Name" value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} required />
              </div>
              <Input label="Email" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              <select className="input-field" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                <option value="patient">Patient</option>
                <option value="caregiver">Caregiver</option>
                <option value="doctor">Doctor</option>
                <option value="admin">Admin</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} className="rounded border-rose-300 text-rose-500" />
                Account is Active
              </label>
              <div className="flex gap-2 pt-2">
                <Button variant="secondary" className="flex-1" onClick={() => setEditingUser(null)}>Cancel</Button>
                <Button type="submit" className="flex-1" isLoading={saving}>Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminDashboard;
