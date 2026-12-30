/**
 * Runtime configuration with optional user-editable server URL override
 * (persisted in AsyncStorage so standalone APKs work across Wi-Fi networks
 * without rebuilding).
 *
 * Resolution order:
 *   1. Saved override in AsyncStorage (set from Login or Settings)
 *   2. EXPO_PUBLIC_API_URL        explicit origin baked at build time
 *   3. Expo dev-server host       the machine running `npm start` (Expo Go / dev build)
 *   4. Web                        window.location.hostname:5000
 *   5. Platform default           10.0.2.2 on Android emulator, localhost elsewhere
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = process.env.EXPO_PUBLIC_API_PORT || '5000';
const STORAGE_KEY = 'medtracker_server_origin';

export function normaliseOrigin(url: string): string {
  // Accept "http://host:5000", "http://host:5000/", or "http://host:5000/api".
  return url.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}

export function validateServerOrigin(raw: string): string | null {
  const cleaned = normaliseOrigin(raw);
  if (!cleaned) return 'Enter a server URL (e.g. http://192.168.18.125:5000)';
  if (!/^https?:\/\/[^/\s]+/i.test(cleaned)) {
    return 'URL must start with http:// or https://';
  }
  try {
    const parsed = new URL(cleaned);
    if (!parsed.hostname) return 'Enter a valid host or IP address';
    return null;
  } catch {
    return 'Enter a valid URL (e.g. http://192.168.18.125:5000)';
  }
}

function resolveDefaultServerOrigin(): { origin: string; source: string } {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit && explicit.trim()) {
    return { origin: normaliseOrigin(explicit), source: 'EXPO_PUBLIC_API_URL' };
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return { origin: `http://${window.location.hostname}:${API_PORT}`, source: 'web host' };
  }

  // e.g. "192.168.1.20:8081" when running through Expo Go / a dev build
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return { origin: `http://${host}:${API_PORT}`, source: 'Expo dev-server host' };
  }

  if (Platform.OS === 'android') {
    return { origin: `http://10.0.2.2:${API_PORT}`, source: 'Android emulator default' };
  }
  return { origin: `http://localhost:${API_PORT}`, source: 'localhost default' };
}

const defaultResolved = resolveDefaultServerOrigin();

export const DEFAULT_SERVER_ORIGIN = defaultResolved.origin;
export const DEFAULT_SERVER_ORIGIN_SOURCE = defaultResolved.source;

let currentOrigin = defaultResolved.origin;
let currentSource = defaultResolved.source;
const listeners = new Set<(origin: string, source: string) => void>();

function notify() {
  listeners.forEach((fn) => fn(currentOrigin, currentSource));
}

export function getServerOrigin(): string {
  return currentOrigin;
}

export function getApiBaseUrl(): string {
  return `${currentOrigin}/api`;
}

export function getServerOriginSource(): string {
  return currentSource;
}

export function subscribeServerOrigin(listener: (origin: string, source: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function loadSavedServerOrigin(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved && !validateServerOrigin(saved)) {
      currentOrigin = normaliseOrigin(saved);
      currentSource = 'Custom URL (saved in app)';
      notify();
    }
  } catch {
    // Non-fatal: keep default origin if storage cannot be read.
  }
}

export async function setServerOriginOverride(raw: string | null): Promise<string> {
  if (!raw || !raw.trim()) {
    await AsyncStorage.removeItem(STORAGE_KEY);
    currentOrigin = defaultResolved.origin;
    currentSource = defaultResolved.source;
    notify();
    return currentOrigin;
  }

  const cleaned = normaliseOrigin(raw);
  const error = validateServerOrigin(cleaned);
  if (error) throw new Error(error);

  await AsyncStorage.setItem(STORAGE_KEY, cleaned);
  currentOrigin = cleaned;
  currentSource = 'Custom URL (saved in app)';
  notify();
  return currentOrigin;
}

/** Backend origin snapshot at module load (prefer getServerOrigin() for live reads). */
export const SERVER_ORIGIN = defaultResolved.origin;
/** REST base URL snapshot at module load (prefer getApiBaseUrl() for live reads). */
export const API_BASE_URL = `${defaultResolved.origin}/api`;
export const SERVER_ORIGIN_SOURCE = defaultResolved.source;

/** Request timeout; the web app uses 10s, mobile networks get a little more room. */
export const REQUEST_TIMEOUT_MS = 15000;

if (__DEV__) {
  // eslint-disable-next-line no-console
  console.log(`[config] API ${API_BASE_URL} (from ${SERVER_ORIGIN_SOURCE})`);
}
