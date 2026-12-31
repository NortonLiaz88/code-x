import {getApps} from '@react-native-firebase/app';

/**
 * True when this build has a Firebase project: android/app/
 * google-services.json was there when it was built. Without it the
 * phone has no Firebase app, and nothing else in this folder may call a
 * Firebase package: every function here checks this first.
 */
export const hasFirebase = (): boolean => {
  try {
    return getApps().length > 0;
  } catch {
    return false;
  }
};
