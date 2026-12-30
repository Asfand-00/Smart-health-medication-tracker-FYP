import { useState, useEffect, useCallback } from 'react';
import {
  FiBell, FiBellOff, FiWatch, FiSmartphone, FiSend,
  FiCheck, FiTrash2, FiAlertCircle, FiCheckCircle, FiZap
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getNavItemsByRole } from '../config/navItems';
import { notificationService } from '../api/notification.service';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';
import {
  isWebPushSupported,
  isSecureOrigin,
  getPermissionState,
  getCurrentSubscription,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  showLocalOsNotification,
} from '../utils/webPush';

const EVENT_SAMPLES = [
  { id: 'reminder', label: 'Dose Reminder', med: 'Donepezil', dose: '5mg', slot: 'Morning', priority: 'normal' },
  { id: 'missed_dose', label: 'Missed Dose', med: 'Vitamin B12', dose: '500mcg', slot: 'Evening', priority: 'high' },
  { id: 'escalation', label: 'Urgent Escalation', med: 'Amlodipine', dose: '5mg', slot: 'Morning', priority: 'critical' },
  { id: 'ai_alert', label: 'AI Risk Alert', med: 'Vitamin B12', dose: '500mcg', slot: 'Evening', priority: 'high' },
  { id: 'prescription', label: 'Rx Verified', med: '', dose: '', slot: '', priority: 'normal' },
];

export default function PushWatchPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState(null);
  const [devices, setDevices] = useState([]);
  const [sampleType, setSampleType] = useState('reminder');
  const [customMessage, setCustomMessage] = useState('');
  const [permission, setPermission] = useState(getPermissionState());
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [workingPush, setWorkingPush] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  const loadAll = useCallback(async (sample = sampleType) => {
    setLoading(true);
    try {
      const [tplRes, setRes, devRes, sub] = await Promise.all([
        notificationService.getTemplates(sample),
        notificationService.getSettings(),
        notificationService.listPushTokens(),
        getCurrentSubscription().catch(() => null),
      ]);
      setTemplates(tplRes.data || []);
      setSettings(setRes.data);
      setDevices(devRes.data || []);
      setIsSubscribed(Boolean(sub));
      setPermission(getPermissionState());
    } catch {
      toast.error('Failed to load push notification settings');
    } finally {
      setLoading(false);
    }
  }, [sampleType]);

  useEffect(() => {
    loadAll(sampleType);
  }, [sampleType, loadAll]);

  const handleEnablePush = async () => {
    setWorkingPush(true);
    try {
      await subscribeToWebPush();
      setIsSubscribed(true);
      setPermission(getPermissionState());
      toast.success('Push notifications enabled for this phone/browser!');
      loadAll(sampleType);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Could not enable push notifications');
    } finally {
      setWorkingPush(false);
    }
  };

  const handleDisablePush = async () => {
    setWorkingPush(true);
    try {
      await unsubscribeFromWebPush();
      setIsSubscribed(false);
      toast.success('Push notifications turned off on this device.');
      loadAll(sampleType);
    } catch {
      toast.error('Failed to unsubscribe device');
    } finally {
      setWorkingPush(false);
    }
  };

  const updatePref = async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      await notificationService.updateSettings(patch);
      toast.success('Watch & push preference saved!');
    } catch {
      toast.error('Failed to save preference');
    }
  };

  const handleSendTest = async () => {
    setSendingTest(true);
    try {
      const sample = EVENT_SAMPLES.find((s) => s.id === sampleType) || EVENT_SAMPLES[0];
      const payload = {
        type: sample.id,
        templateId: settings?.pushTemplate || 'watch_compact',
        priority: sample.priority,
        ...(customMessage.trim() ? { message: customMessage.trim() } : {}),
        ...(sample.med ? { metadata: { medicineName: sample.med, dosage: sample.dose, timeOfDay: sample.slot } } : {}),
      };
      const res = await notificationService.sendTest(payload);
      const formatted = res.data?.formatted;

      // Also display immediately in OS tray if permission granted & no active remote push delivered
      if (formatted && permission === 'granted') {
        const pushDelivery = res.data?.notification?.deliveries?.find((d) => d.channel === 'push');
        if (!pushDelivery || pushDelivery.status !== 'sent') {
          await showLocalOsNotification(formatted);
        }
      }

      toast.success('Test alert sent! Check your phone & Mibro Lite watch.');
      loadAll(sampleType);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send test alert');
    } finally {
      setSendingTest(false);
    }
  };

  const handleRemoveDevice = async (token) => {
    try {
      await notificationService.removePushToken(token);
      toast.success('Device removed');
      loadAll(sampleType);
    } catch {
      toast.error('Failed to remove device');
    }
  };

  const activeTemplate =
    templates.find((t) => t.id === (settings?.pushTemplate || 'watch_compact')) || templates[0];
  const previewTitle = activeTemplate?.preview?.title || '💊 Dose Due • Morning';
  const previewBody =
    customMessage.trim() ||
    activeTemplate?.preview?.body ||
    'Donepezil 5mg — Take now & confirm.';
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const pushSupported = isWebPushSupported();
  const secureOrigin = isSecureOrigin();

  return (
    <DashboardLayout navItems={getNavItemsByRole(user?.role)} title="Push & Watch Alerts">
      <div className="space-y-6">
        {/* Hero Status Banner */}
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <FiWatch className="w-6 h-6 text-rose-500" />
              <h2 className="text-2xl font-bold text-ink">Phone & Mibro Lite Watch Push Alerts</h2>
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${
                isSubscribed && permission === 'granted'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {isSubscribed && permission === 'granted' ? 'Connected & Ready' : 'Not Enabled Yet'}
              </span>
            </div>
            <p className="text-sm text-ink-muted">
              Sends real OS push notifications to your phone (Chrome PWA / Mobile App). Mibro Fit mirrors them instantly to your Mibro Lite watch.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isSubscribed && permission === 'granted' ? (
              <Button variant="secondary" onClick={handleDisablePush} isLoading={workingPush}>
                <FiBellOff /> Disable Push
              </Button>
            ) : (
              <Button onClick={handleEnablePush} isLoading={workingPush} disabled={!pushSupported}>
                <FiBell /> Enable Push Notifications
              </Button>
            )}
            <Button onClick={handleSendTest} isLoading={sendingTest}>
              <FiSend /> Test on Phone & Watch
            </Button>
          </div>
        </div>

        {/* HTTPS / Support Notice */}
        {(!secureOrigin || !pushSupported) && (
          <div className="glass-card p-4 bg-amber-50 border-amber-200 flex items-start gap-3 text-xs text-amber-900">
            <FiAlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Important for Android Phone Testing:</p>
              <p className="mt-0.5">
                Web Push requires <strong>HTTPS</strong> or <strong>localhost</strong>. If opening on your phone over Wi-Fi (`http://192.168.x.x`), either connect via USB & run <code>adb reverse tcp:5173 tcp:5173</code> (then open <code>http://localhost:5173</code> in Chrome), deploy on HTTPS (Vercel/Render/ngrok), or use the <code>mobile/</code> Expo app.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : (
          <>
            {/* Live Preview: Mibro Lite Watch + Phone Lock Screen */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Round Mibro Lite Watch Preview */}
              <div className="glass-card p-6 flex flex-col items-center justify-center gap-4">
                <div className="w-full flex items-center justify-between">
                  <h3 className="font-bold text-ink flex items-center gap-2 text-sm">
                    <FiWatch className="text-rose-500" /> Mibro Lite Live Watch Preview
                  </h3>
                  <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100">
                    1.3&quot; Round Display
                  </span>
                </div>

                {/* Realistic circular bezel mockup */}
                <div className="relative flex items-center justify-center py-2">
                  {/* Side button */}
                  <div className="w-2 h-8 bg-slate-700 rounded-r-md absolute -right-2 top-1/2 -translate-y-1/2" />
                  <div className="w-56 h-56 rounded-full bg-gradient-to-br from-slate-800 via-slate-900 to-black p-3 shadow-2xl border-4 border-slate-700 flex items-center justify-center">
                    <div className="w-full h-full rounded-full bg-black border border-slate-800 flex flex-col items-center justify-center px-5 text-center gap-2">
                      <span className="text-[10px] text-rose-300 font-semibold tracking-wider uppercase">{nowTime} • MedTracker</span>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center text-lg shadow-lg">
                        {sampleType === 'escalation' ? '🚨' : sampleType === 'missed_dose' ? '⚠️' : sampleType === 'ai_alert' ? '🔮' : sampleType === 'prescription' ? '📄' : '💊'}
                      </div>
                      <div className="text-white font-bold text-xs leading-tight max-w-[160px] break-words">
                        {previewTitle}
                      </div>
                      <div className="text-slate-300 text-[10px] leading-snug max-w-[160px] line-clamp-3">
                        {previewBody}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-ink-muted text-center">
                  Keep <strong>Watch Mode ON</strong> to automatically trim long messages so nothing gets cut off on Mibro Lite.
                </p>
              </div>

              {/* Phone Lock-Screen Notification Card + Controls */}
              <div className="glass-card p-6 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <h3 className="font-bold text-ink flex items-center gap-2 text-sm">
                    <FiSmartphone className="text-rose-500" /> Phone Notification Preview
                  </h3>

                  {/* Android/iOS Notification Banner */}
                  <div className="rounded-3xl bg-gradient-to-br from-rose-100/70 via-white to-pink-50 border border-rose-200 p-5 shadow-md space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-ink-muted font-semibold">
                      <span className="flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-md bg-rose-500 text-white inline-flex items-center justify-center text-[9px] font-bold">M</span>
                        MedTracker • now
                      </span>
                      <span className="uppercase text-rose-600">{settings?.vibrationEnabled !== false ? 'Vibrate ON' : 'Silent'}</span>
                    </div>
                    <div>
                      <div className="font-bold text-ink text-sm">{previewTitle}</div>
                      <p className="text-xs text-ink-soft mt-1 leading-relaxed">{previewBody}</p>
                    </div>
                    {(sampleType === 'reminder' || sampleType === 'missed_dose') && (
                      <div className="flex gap-2 pt-2 border-t border-rose-100">
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">✅ Taken</span>
                        <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">⏰ Snooze 15m</span>
                      </div>
                    )}
                  </div>

                  {/* Event Type Picker */}
                  <div>
                    <label className="input-label">Preview Event Type</label>
                    <div className="flex flex-wrap gap-2">
                      {EVENT_SAMPLES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setSampleType(s.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            sampleType === s.id
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-white text-ink-soft border-rose-100 hover:bg-rose-50'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Input
                    label="Custom Test Message (Optional)"
                    placeholder="e.g. Donepezil 5mg after dinner — please confirm!"
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                  />
                </div>

                {/* Watch Toggles */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-rose-100 text-xs">
                  <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings?.watchMode !== false}
                      onChange={(e) => updatePref({ watchMode: e.target.checked })}
                      className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                    />
                    <span className="font-semibold text-ink">Watch Compact Mode</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-blush-50 border border-rose-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings?.vibrationEnabled !== false}
                      onChange={(e) => updatePref({ vibrationEnabled: e.target.checked })}
                      className="rounded border-rose-300 text-rose-500 focus:ring-rose-400"
                    />
                    <span className="font-semibold text-ink">Distinct Vibration</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Template Selector Grid */}
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-bold text-ink flex items-center gap-2">
                  <FiZap className="text-rose-500" /> Choose Notification Template
                </h3>
                <span className="text-xs text-ink-muted">Click any card to activate it for all push & watch alerts.</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {templates.map((tpl) => {
                  const active = (settings?.pushTemplate || 'watch_compact') === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      onClick={() => updatePref({ pushTemplate: tpl.id })}
                      className={`text-left p-5 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                        active
                          ? 'bg-rose-50 border-rose-400 shadow-md ring-1 ring-rose-300'
                          : 'bg-blush-50/70 border-rose-100 hover:bg-rose-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink text-sm">{tpl.name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          active ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-rose-600 border-rose-200'
                        }`}>
                          {active ? '✓ Active' : tpl.badge}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">{tpl.description}</p>
                      <div className="bg-white border border-rose-100 rounded-xl p-3 text-[11px] mt-auto">
                        <div className="font-bold text-ink truncate">{tpl.preview?.title}</div>
                        <div className="text-ink-soft mt-0.5 line-clamp-2">{tpl.preview?.body}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mibro Lite + Mibro Fit Setup Guide & Connected Devices */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-500" /> Mibro Lite + Mibro Fit Setup (4 Steps)
                </h3>
                <ol className="space-y-3 text-sm text-ink-soft">
                  {[
                    { step: '1', text: 'Open this MedTracker web app in Chrome on your phone (or install the mobile app). Tap the Chrome menu → "Add to Home screen" for the best experience.' },
                    { step: '2', text: 'Tap "Enable Push Notifications" above and tap Allow when Chrome asks for notification permission.' },
                    { step: '3', text: 'Open the Mibro Fit app on your phone → Device → Message Notification → enable notifications and turn ON "Chrome" (and/or "MedTracker" / "Expo Go").' },
                    { step: '4', text: 'Tap "Test on Phone & Watch" above. Your phone shows the notification card and your Mibro Lite watch vibrates with the exact compact template!' },
                  ].map((s) => (
                    <li key={s.step} className="flex gap-3 items-start bg-blush-50 border border-rose-100 rounded-2xl p-3.5 text-xs">
                      <span className="w-6 h-6 rounded-full bg-rose-500 text-white font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                        {s.step}
                      </span>
                      <span className="leading-relaxed">{s.text}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="glass-card p-6 space-y-4">
                <h3 className="font-bold text-ink">Connected Devices ({devices.length})</h3>
                {devices.length === 0 ? (
                  <div className="p-8 text-center bg-blush-50 border border-dashed border-rose-200 rounded-2xl text-xs text-ink-muted">
                    No push devices registered yet. Click <strong>Enable Push Notifications</strong> above to connect this browser/phone.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {devices.map((d) => (
                      <div key={d._id} className="flex items-center justify-between gap-3 bg-blush-50 border border-rose-100 rounded-2xl p-3.5 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-ink flex items-center gap-2">
                            {d.deviceName || (d.kind === 'web_push' ? 'Web Browser' : 'Mobile Device')}
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold uppercase">
                              {d.kind || d.platform}
                            </span>
                          </div>
                          <div className="text-ink-muted mt-0.5 truncate">
                            Last active: {new Date(d.lastSeenAt || Date.now()).toLocaleString()}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveDevice(d.token)}
                          className="p-2 rounded-xl bg-white border border-rose-100 text-rose-500 hover:bg-rose-50 flex-shrink-0"
                          title="Remove Device"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <FiCheck className="w-4 h-4 flex-shrink-0" />
                  Browser permission: <strong className="capitalize">{permission}</strong>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
