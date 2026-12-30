/**
 * SETTINGS PAGE — SettingsPage.jsx
 * ==================================
 * Real backend-wired settings: password change, recovery email,
 * data privacy export, consent, and sign out everywhere.
 */

import { useState } from 'react';
import { FiLock, FiMail, FiShield, FiDownload, FiLogOut } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import DashboardLayout from '../components/layout/DashboardLayout';
import AccessibilityToggle from '../components/ui/AccessibilityToggle';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [recoveryForm, setRecoveryForm] = useState({
    recoveryEmail: user?.recoveryEmail || '',
  });

  const handleSavePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      return toast.error('Please fill in all password fields.');
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New passwords do not match.');
    }

    setIsLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password updated! Other devices signed out.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveRecovery = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.put('/user/recovery', recoveryForm);
      if (data.data?.user) updateUser(data.data.user);
      toast.success('Recovery email updated.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update recovery options.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/user/export');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my_medtracker_data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Data export downloaded.');
    } catch {
      toast.error('Failed to export data.');
    }
  };

  const handleLogoutAll = async () => {
    if (!window.confirm('Sign out from all active devices?')) return;
    try {
      await api.post('/auth/logout', { everywhere: true });
      logout();
      navigate('/login');
    } catch {
      toast.error('Failed to sign out everywhere.');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Settings">
      <div className="max-w-3xl mx-auto space-y-6">
        <AccessibilityToggle />

        {/* Password Change */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6 border-b border-rose-100 pb-4">
            <div className="p-2.5 bg-rose-50 rounded-xl text-rose-500">
              <FiLock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Change Password</h3>
              <p className="text-ink-muted text-sm">Updating your password signs out other sessions automatically.</p>
            </div>
          </div>

          <div className="space-y-4 max-w-md">
            <Input
              id="currentPassword" name="currentPassword" type="password" label="Current Password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            />
            <Input
              id="newPassword" name="newPassword" type="password" label="New Password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            />
            <Input
              id="confirmPassword" name="confirmPassword" type="password" label="Confirm New Password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            />
            <Button onClick={handleSavePassword} isLoading={isLoading} fullWidth>
              Update Password
            </Button>
          </div>
        </div>

        {/* Recovery Options */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6 border-b border-rose-100 pb-4">
            <div className="p-2.5 bg-pink-50 rounded-xl text-pink-600">
              <FiMail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Account Recovery</h3>
              <p className="text-ink-muted text-sm">Set a backup email address for account recovery.</p>
            </div>
          </div>

          <div className="space-y-4 max-w-md">
            <Input
              id="recoveryEmail" name="recoveryEmail" type="email" label="Recovery Email Address"
              icon={FiMail} value={recoveryForm.recoveryEmail}
              onChange={(e) => setRecoveryForm({ recoveryEmail: e.target.value })}
              placeholder="backup@example.com"
            />
            <Button variant="secondary" onClick={handleSaveRecovery} isLoading={isLoading} fullWidth>
              Save Recovery Info
            </Button>
          </div>
        </div>

        {/* Privacy & Sessions */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-5 border-b border-rose-100 pb-4">
            <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
              <FiShield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Privacy & Active Sessions</h3>
              <p className="text-ink-muted text-sm">Download your stored health records or revoke all active logins.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleExport}>
              <FiDownload /> Export My Data (JSON)
            </Button>
            <Button variant="danger" onClick={handleLogoutAll}>
              <FiLogOut /> Sign Out All Devices
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
