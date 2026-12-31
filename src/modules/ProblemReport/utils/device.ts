import {NativeModules, Platform} from 'react-native';

/** What the phone says of itself, for a report. Only what it knows. */
export interface DeviceDetails {
  appVersion?: string;
  androidVersion?: string;
  deviceModel?: string;
}

// As the API takes them: one short line of letters, digits and a few marks.
// Latin letters only: the phone's JavaScript engine is not asked for more.
const NOT_PLAIN = /[^A-Za-z0-9\u00C0-\u024F ._()+/-]/g;

const clean = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined;
  }
  const text = String(value)
    .replace(NOT_PLAIN, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
  return text || undefined;
};

/**
 * The app's version, the Android version and the phone's model, read
 * from what React Native already has: no library, no permission, and
 * nothing that tells one phone from another of the same model. The app's
 * version comes from the small native module AppInfo; without it (iOS,
 * an older build) it is left out.
 */
export const deviceDetails = (): DeviceDetails => {
  const appVersion = clean(NativeModules.AppInfo?.versionName, 32);
  if (Platform.OS !== 'android') {
    return {appVersion};
  }
  const {Release, Manufacturer, Model} = (Platform.constants ?? {}) as {
    Release?: string;
    Manufacturer?: string;
    Model?: string;
  };
  // "samsung SM-A155M"; a model that already starts with the maker's
  // name is not said twice.
  const maker = clean(Manufacturer, 32);
  const model = clean(Model, 64);
  const named =
    maker && model && !model.toLowerCase().startsWith(maker.toLowerCase())
      ? `${maker} ${model}`
      : model;
  return {
    appVersion,
    androidVersion: clean(Release, 32),
    deviceModel: clean(named, 64),
  };
};
