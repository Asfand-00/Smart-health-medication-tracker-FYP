import React, { useState, useEffect } from 'react';
import { FiTrash2, FiCheck, FiFilter, FiBell, FiSettings, FiClock, FiSend } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useNotifications } from '../context/NotificationContext';
import AccessibilityToggle from '../components/ui/AccessibilityToggle';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { notificationService } from '../api/notification.service';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function NotificationCenterPage() {
  const { user } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    fetchNotifications,
    loading,
  } = useNotifications();

  const [tab, setTab] = useState('inbox'); // inbox | history | settings
  const [filterType, setFilterType] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (tab === 'inbox') {
      fetchNotifications({
        type: filterType || undefined,
        priority: filterPriority || undefined,
      });
    } else if (tab === 'history') {
      notificationService.getHistory({ limit: 50 })
        .then((res) => setHistory(res.data?.notifications || res.data || []))
        .catch(() => {});
    } else if (tab === 'settings') {
      notificationService.getSettings()
        .then((res) => setSettings(res.data))
        .catch(() => toast.error('Failed to load notification settings'));
    }
  }, [tab, filterType, filterPriority]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await notificationService.updateSettings(settings);
      toast.success('Notification preferences saved!');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendTest = async () => {
    try {
      await notificationService.sendTest();
      toast.success('Test notification sent!');
      fetchNotifications();
    } catch {
      toast.error('Failed to send test alert');
    }
  };

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Notification Center">
      <div className="flex flex-col gap-6 max-w-5xl mx-auto">
        {user?.role === 'patient' && <AccessibilityToggle />}

        {/* Header */}
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiBell className="text-rose-500" /> Notification System
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification(s) and alerts.`
                : 'All caught up! No unread notifications.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleSendTest} className="py-2 px-4 text-xs">
              <FiSend /> Send Test Alert
            </Button>
            {notifications.length > 0 && (
              <Button onClick={markAllAsRead} className="py-2 px-4 text-xs">
                <FiCheck /> Mark All Read
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'inbox', label: 'Inbox', icon: FiBell },
            { id: 'history', label: 'Delivery History', icon: FiClock },
            { id: 'settings', label: 'Preferences', icon: FiSettings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border flex items-center gap-2 transition ${
                  tab === t.id
                    ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                    : 'bg-white text-ink-soft border-rose-100 hover:bg-rose-50'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'inbox' && (
          <>
            <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
              <span className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1">
                <FiFilter /> Filter:
              </span>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="input-field w-auto py-2 text-xs">
                <option value="">All Event Types</option>
                <option value="reminder">Reminders</option>
                <option value="missed_dose">Missed Doses</option>
                <option value="escalation">Escalations</option>
                <option value="ai_alert">AI Alerts</option>
                <option value="prescription">Prescriptions</option>
                <option value="plan_request">Plan Approvals</option>
                <option value="cognitive_alert">Cognitive Decline</option>
                <option value="behavioral_alert">Behavioral Concerns</option>
                <option value="system">System Broadcasts</option>
              </select>
              <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="input-field w-auto py-2 text-xs">
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="glass-card p-16 text-center text-ink-muted text-sm">
                No notifications match your current selection.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`glass-card p-5 border-l-4 flex flex-col gap-2 ${
                      n.priority === 'critical' ? 'border-l-rose-600' :
                      n.priority === 'high' ? 'border-l-orange-500' :
                      n.isRead ? 'border-l-rose-100' : 'border-l-pink-500'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className={`text-base font-bold ${n.isRead ? 'text-ink-muted' : 'text-ink'}`}>{n.title}</h4>
                        <span className="text-[11px] text-ink-muted">{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {!n.isRead && (
                          <button onClick={() => markAsRead(n._id)} className="p-2 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100" title="Mark Read">
                            <FiCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => deleteNotification(n._id)} className="p-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100" title="Delete">
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-ink-soft">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'history' && (
          <div className="glass-card p-6 space-y-3">
            <h3 className="font-bold text-ink">Delivery History ({history.length})</h3>
            {history.length === 0 ? (
              <p className="text-sm text-ink-muted py-6 text-center">No delivery records yet.</p>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => (
                  <div key={item._id} className="bg-blush-50 border border-rose-100 rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-ink">{item.title}</div>
                      <div className="text-ink-muted">{item.message}</div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      {(item.deliveries || []).map((d, idx) => (
                        <span key={idx} className="px-2.5 py-0.5 rounded-full bg-white border border-rose-100 text-rose-600 font-semibold capitalize">
                          {d.channel}: {d.status}
                        </span>
                      ))}
                      <span className="text-ink-muted self-center">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="glass-card p-6 space-y-5 max-w-2xl">
            <h3 className="font-bold text-ink">Alert Channels & Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { label: 'In-App Alerts', path: ['channels', 'inApp'] },
                { label: 'Email Notifications', path: ['channels', 'email'] },
                { label: 'Push Notifications', path: ['channels', 'push'] },
                { label: 'SMS Alerts', path: ['channels', 'sms'] },
                { label: 'Voice Prompts (TTS)', path: ['voiceAlerts'] },
              ].map((opt) => {
                const checked = opt.path.length === 1
                  ? Boolean(settings[opt.path[0]])
                  : Boolean(settings[opt.path[0]]?.[opt.path[1]]);
                return (
                  <label key={opt.label} className="flex items-center gap-3 p-3.5 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (opt.path.length === 1) {
                          setSettings({ ...settings, [opt.path[0]]: e.target.checked });
                        } else {
                          setSettings({
                            ...settings,
                            [opt.path[0]]: { ...settings[opt.path[0]], [opt.path[1]]: e.target.checked },
                          });
                        }
                      }}
                      className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                    />
                    <span className="font-medium text-ink">{opt.label}</span>
                  </label>
                );
              })}
            </div>
            <Button type="submit" isLoading={savingSettings}>Save Preferences</Button>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
