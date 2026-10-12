import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

/** What keeps a student signed in between launches. Never the password. */
export interface StoredSession {
  token: string;
  refreshToken: string;
}

const SERVICE = 'codex.session';

// Older builds kept the email and password (and some token keys) in
// AsyncStorage, under both spellings of the prefix.
const LEGACY_KEYS = [
  '@codeX:userEmail',
  '@codeX:userPassword',
  '@codeX:saveLogin',
  '@codex:userEmail',
  '@codex:userPassword',
  '@codex:saveLogin',
  '@codex:token',
  'ID_TOKEN',
  'REFRESH_TOKEN',
  'USERNAME',
];

/** Saves the session in the Android Keystore (iOS Keychain), encrypted. */
export const saveSession = async (session: StoredSession): Promise<void> => {
  await Keychain.setGenericPassword('session', JSON.stringify(session), {
    service: SERVICE,
  });
};

export const loadSession = async (): Promise<StoredSession | null> => {
  try {
    const stored = await Keychain.getGenericPassword({service: SERVICE});
    if (!stored) {
      return null;
    }
    const session = JSON.parse(stored.password);
    return session?.token && session?.refreshToken ? session : null;
  } catch {
    return null;
  }
};

export const clearSession = async (): Promise<void> => {
  await Keychain.resetGenericPassword({service: SERVICE});
};

export const removeLegacyCredentials = async (): Promise<void> => {
  await AsyncStorage.multiRemove(LEGACY_KEYS);
};
