import * as Keychain from 'react-native-keychain';

const SERVICE = 'codex.social-login';

/**
 * The secret of the sign-in that is under way, in the Keystore: Android may
 * close the app while the student is in the browser.
 */
export const saveTripSecret = async (secret: string): Promise<void> => {
  await Keychain.setGenericPassword('trip', secret, {service: SERVICE});
};

export const loadTripSecret = async (): Promise<string | null> => {
  try {
    const stored = await Keychain.getGenericPassword({service: SERVICE});
    return stored ? stored.password : null;
  } catch {
    return null;
  }
};

export const forgetTripSecret = async (): Promise<void> => {
  await Keychain.resetGenericPassword({service: SERVICE}).catch(
    () => undefined,
  );
};
