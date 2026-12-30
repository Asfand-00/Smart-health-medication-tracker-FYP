import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  DEFAULT_SERVER_ORIGIN,
  getServerOrigin,
  normaliseOrigin,
  setServerOriginOverride,
  validateServerOrigin,
} from '../config/env';
import { useTheme } from '../context/AccessibilityContext';
import { useToast } from '../context/ToastContext';
import { AppText } from './ui/AppText';
import { Button } from './ui/Button';
import { TextField } from './ui/Form';
import { screenStyles } from './ui/Screen';
import { Sheet } from './ui/Sheet';

interface ServerUrlSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function ServerUrlSheet({ visible, onClose }: ServerUrlSheetProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [url, setUrl] = useState(getServerOrigin);
  const [error, setError] = useState<string>();
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (visible) {
      setUrl(getServerOrigin());
      setError(undefined);
      setTestResult(null);
    }
  }, [visible]);

  const testConnection = async () => {
    const cleaned = normaliseOrigin(url);
    const validationErr = validateServerOrigin(cleaned);
    if (validationErr) {
      setError(validationErr);
      setTestResult(null);
      return;
    }
    setError(undefined);
    setTesting(true);
    setTestResult(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(`${cleaned}/api/health`, { signal: controller.signal });
      if (res.ok) {
        setTestResult({ ok: true, message: 'Connected! Backend is reachable.' });
      } else {
        setTestResult({ ok: false, message: `Server responded with HTTP ${res.status}.` });
      }
    } catch (e) {
      const msg = e instanceof Error && e.name === 'AbortError' ? 'Connection timed out (check IP, Wi-Fi & Firewall port 5000).' : 'Cannot reach server. Make sure phone & PC are on the same Wi-Fi and backend is running.';
      setTestResult({ ok: false, message: msg });
    } finally {
      clearTimeout(timer);
      setTesting(false);
    }
  };

  const save = async () => {
    const cleaned = normaliseOrigin(url);
    const validationErr = validateServerOrigin(cleaned);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setSaving(true);
    try {
      await setServerOriginOverride(cleaned);
      queryClient.invalidateQueries();
      toast.success(`Server updated to ${cleaned}`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save URL.');
    } finally {
      setSaving(false);
    }
  };

  const resetDefault = async () => {
    setSaving(true);
    try {
      const next = await setServerOriginOverride(null);
      setUrl(next);
      queryClient.invalidateQueries();
      toast.success(`Reset to default (${next})`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Backend server URL"
      subtitle="Change this whenever your PC IP or Wi-Fi changes"
      footer={
        <>
          <Button title="Cancel" variant="secondary" onPress={onClose} style={screenStyles.flex} />
          <Button title="Save URL" icon="checkmark" onPress={save} loading={saving} style={screenStyles.flex} />
        </>
      }
    >
      <View style={screenStyles.gap}>
        <TextField
          label="Server address"
          icon="server-outline"
          value={url}
          onChangeText={(v) => {
            setUrl(v);
            if (error) setError(undefined);
            if (testResult) setTestResult(null);
          }}
          placeholder={DEFAULT_SERVER_ORIGIN}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={error}
          hint={`Default: ${DEFAULT_SERVER_ORIGIN} (without /api)`}
        />
        <View style={[screenStyles.row, { gap: 8 }]}>
          <Button title="Test connection" icon="wifi-outline" variant="secondary" onPress={testConnection} loading={testing} style={screenStyles.flex} />
          <Button title="Reset" icon="refresh-outline" variant="ghost" onPress={resetDefault} disabled={saving} />
        </View>
        {testResult ? (
          <AppText variant="caption" color={testResult.ok ? colors.success : colors.danger} weight="600">
            {testResult.ok ? '✓ ' : '✗ '}
            {testResult.message}
          </AppText>
        ) : null}
        <AppText variant="caption" tone="faint">
          Tip: On your PC run `ipconfig` to find the IPv4 Address (port 5000), and keep both devices on the same Wi-Fi or hotspot.
        </AppText>
      </View>
    </Sheet>
  );
}
