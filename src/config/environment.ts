import {NativeModules} from 'react-native';

/**
 * Which build this is: "staging" (development and tests), "beta" (testers)
 * or "prod" (Google Play). Undefined on iOS, which has one build.
 */
export const ENVIRONMENT: 'staging' | 'beta' | 'prod' | undefined =
  NativeModules.AppInfo?.environment;

/** Beta and prod talk to the real API, with real students' data. */
export const HAS_REAL_DATA = ENVIRONMENT === 'beta' || ENVIRONMENT === 'prod';
