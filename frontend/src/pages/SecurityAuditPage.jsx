import { useState, useEffect, useCallback } from 'react';
import {
  FiLock, FiShield, FiDownload, FiLogOut, FiCheckCircle,
  FiSearch, FiRefreshCw, FiActivity
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { auditService } from '../api/audit.service';
import api from '../api/axios';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const STATUS_STYLE = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failure: 'bg-amber-50 text-amber-700 border-amber-200',
  denied: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function SecurityAuditPage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 40 };
      if (category) params.category = category;
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();

      const res = isAdmin
        ? await auditService.getAllLogs(params)
        : await auditService.getMyLogs(params);
      setLogs(res.data?.logs || []);

      if (isAdmin) {
        const sRes = await auditService.getStats(7);
        setStats(sRes.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, category, status, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleExportMyData = async () => {
    setExporting(true);
    try {
      const res = await api.get('/user/export');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my_health_data_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Personal data exported as JSON');
    } catch {
      toast.error('Failed to export personal data');
    } finally {
      setExporting(false);
    }
  };

  const handleRecordConsent = async () => {
    try {
      const { data } = await api.post('/user/consent');
      if (data.data?.user) updateUser(data.data.user);
      toast.success('Privacy consent timestamp recorded!');
    } catch {
      toast.error('Failed to record privacy consent');
    }
  };

  const handleLogoutEverywhere = async () => {
    if (!window.confirm('Sign out from all devices and invalidate all active tokens?')) return;
    try {
      await api.post('/auth/logout', { everywhere: true });
      logout();
      navigate('/login');
    } catch {
      toast.error('Failed to revoke sessions');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Security & Audit Logs">
      <div className="space-y-6">
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiLock className="text-rose-500" /> Security & Data Protection
            </h2>
            <p className="text-ink-muted text-sm mt-1">
              Encryption controls, Role-Based Access Control (RBAC), privacy consent, session revocation, and immutable audit trail.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleExportMyData} isLoading={exporting}>
              <FiDownload className="w-4 h-4" /> Export My Data
            </Button>
            <Button variant="danger" onClick={handleLogoutEverywhere}>
              <FiLogOut className="w-4 h-4" /> Sign Out All Devices
            </Button>
          </div>
        </div>

        {/* Security Controls Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Data Encryption', desc: 'AES-256-GCM encrypted files & bcrypt password hashes', badge: 'Active' },
            { title: 'Access Control', desc: `Enforced RBAC (${user?.role?.toUpperCase()} scope)`, badge: 'Protected' },
            { title: 'Session Security', desc: 'JWT token versioning & brute-force lockout', badge: 'Enabled' },
            {
              title: 'Privacy Consent',
              desc: user?.privacyConsentAt
                ? `Recorded ${new Date(user.privacyConsentAt).toLocaleDateString()}`
                : 'Consent not yet recorded',
              badge: user?.privacyConsentAt ? 'Verified' : 'Pending',
              action: !user?.privacyConsentAt,
            },
          ].map((c) => (
            <div key={c.title} className="stat-card flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <FiShield className="w-5 h-5 text-rose-500" />
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {c.badge}
                </span>
              </div>
              <div className="font-bold text-ink text-sm">{c.title}</div>
              <p className="text-xs text-ink-muted">{c.desc}</p>
              {c.action && (
                <button
                  onClick={handleRecordConsent}
                  className="mt-1 text-xs font-semibold text-rose-600 hover:underline text-left"
                >
                  Record Consent →
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Admin 7-day Stats */}
        {isAdmin && stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="stat-card">
              <div className="text-xs text-ink-muted font-semibold uppercase">Events (7d)</div>
              <div className="text-2xl font-bold text-ink mt-1">{stats.total}</div>
            </div>
            <div className="stat-card">
              <div className="text-xs text-ink-muted font-semibold uppercase">Successful</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.byStatus?.success || 0}</div>
            </div>
            <div className="stat-card">
              <div className="text-xs text-ink-muted font-semibold uppercase">Access Denied</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{stats.byStatus?.denied || 0}</div>
            </div>
            <div className="stat-card">
              <div className="text-xs text-ink-muted font-semibold uppercase">Failed Logins</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{stats.failedLogins || 0}</div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="glass-card p-4 flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-64">
            <Input
              icon={FiSearch}
              placeholder="Search actions or paths..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input-field w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories</option>
            <option value="auth">Auth</option>
            <option value="security">Security</option>
            <option value="medication">Medication</option>
            <option value="prescription">Prescription</option>
            <option value="adherence">Adherence</option>
            <option value="notification">Notification</option>
            <option value="admin">Admin</option>
          </select>
          <select className="input-field w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failure">Failure</option>
            <option value="denied">Denied</option>
          </select>
          <button
            onClick={loadLogs}
            className="ml-auto p-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
            title="Refresh"
          >
            <FiRefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Audit Table */}
        <div className="glass-card p-6">
          <h3 className="font-bold text-ink mb-4 flex items-center gap-2">
            <FiActivity className="text-rose-500" />
            {isAdmin ? 'Platform Audit Trail' : 'My Account Activity Log'}
          </h3>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-center py-10 text-sm text-ink-muted">No matching audit log entries yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-rose-100 text-ink-muted text-xs uppercase">
                    <th className="py-3 px-3">Timestamp</th>
                    {isAdmin && <th className="py-3 px-3">User</th>}
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id} className="border-b border-rose-50 hover:bg-rose-50/40 transition">
                      <td className="py-3 px-3 text-xs text-ink-muted whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-3 text-xs text-ink-soft">
                          {log.userId ? `${log.userId.email} (${log.userId.role})` : log.userRole || 'Anonymous'}
                        </td>
                      )}
                      <td className="py-3 px-3 text-xs font-mono font-semibold text-ink">{log.action}</td>
                      <td className="py-3 px-3 text-xs capitalize text-ink-soft">{log.category}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${STATUS_STYLE[log.status] || STATUS_STYLE.success}`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-ink-muted max-w-xs truncate">
                        {log.details || log.path || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-card p-4 flex items-center gap-3 text-xs text-ink-muted">
          <FiCheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          All state-changing requests, logins, password resets, prescription uploads, and role changes are recorded with immutable timestamps.
        </div>
      </div>
    </DashboardLayout>
  );
}
