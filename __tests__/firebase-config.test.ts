import {readFileSync} from 'fs';
import {join} from 'path';
import {describe, expect, it} from '@jest/globals';

/**
 * What a phone starts with, before any JavaScript runs: every Firebase
 * collection off. Two files say it (the manifest to the Firebase
 * libraries, firebase.json to React Native Firebase) and both are
 * checked here, because a missing line means "on".
 */
const read = (path: string) =>
  readFileSync(join(__dirname, '..', path), 'utf8');

const manifest = read('android/app/src/main/AndroidManifest.xml');
const firebaseJson = JSON.parse(read('firebase.json'))['react-native'];

const metaData = (name: string) =>
  new RegExp(`<meta-data android:name="${name}" android:value="([^"]*)"`).exec(
    manifest,
  )?.[1];

describe('Firebase defaults', () => {
  it.each([
    'firebase_data_collection_default_enabled',
    'firebase_analytics_collection_enabled',
    'firebase_crashlytics_collection_enabled',
    'rnfirebase_crashlytics_auto_collection_enabled',
    'firebase_messaging_auto_init_enabled',
    'google_analytics_adid_collection_enabled',
    'google_analytics_ssaid_collection_enabled',
    'google_analytics_automatic_screen_reporting_enabled',
    'google_analytics_default_allow_analytics_storage',
    'google_analytics_default_allow_ad_storage',
    'google_analytics_default_allow_ad_user_data',
    'google_analytics_default_allow_ad_personalization_signals',
    'delivery_metrics_exported_to_big_query_enabled',
  ])('the manifest turns %s off', name => {
    expect(metaData(name)).toBe('false');
  });

  it.each([
    'app_data_collection_default_enabled',
    'analytics_auto_collection_enabled',
    'google_analytics_adid_collection_enabled',
    'google_analytics_ssaid_collection_enabled',
    'google_analytics_automatic_screen_reporting_enabled',
    'analytics_default_allow_analytics_storage',
    'analytics_default_allow_ad_storage',
    'analytics_default_allow_ad_user_data',
    'analytics_default_allow_ad_personalization_signals',
    'crashlytics_auto_collection_enabled',
    // Its own handler would send error messages as they are.
    'crashlytics_is_error_generation_on_js_crash_enabled',
    'messaging_auto_init_enabled',
    'messaging_android_notification_delivery_metrics_export_enabled',
  ])('firebase.json turns %s off', name => {
    expect(firebaseJson[name]).toBe(false);
  });

  it.each([
    'com.google.android.gms.permission.AD_ID',
    'android.permission.ACCESS_ADSERVICES_AD_ID',
    'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
    'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
  ])('the manifest removes the permission %s', name => {
    expect(manifest).toContain(
      `<uses-permission android:name="${name}" tools:node="remove" />`,
    );
  });

  it('notices use the quiet channel in both files', () => {
    expect(
      metaData('com.google.firebase.messaging.default_notification_channel_id'),
    ).toBe('codex_news');
    expect(firebaseJson.messaging_android_notification_channel_id).toBe(
      'codex_news',
    );
    const application = read(
      'android/app/src/main/java/com/codex/MainApplication.kt',
    );
    expect(application).toContain('"codex_news"');
    expect(application).toContain('NotificationManager.IMPORTANCE_LOW');
    expect(application).toContain('setSound(null, null)');
    expect(application).toContain('enableVibration(false)');
  });

  it('the Firebase Gradle plugins need google-services.json, which is not in git', () => {
    const app = read('android/app/build.gradle');
    const start = app.indexOf('if (file("google-services.json").exists()) {');
    const guarded = app.slice(start, app.indexOf('\n}', start));
    [
      'com.google.gms.google-services',
      'com.google.firebase.crashlytics',
    ].forEach(plugin => {
      expect(guarded).toContain(`apply plugin: "${plugin}"`);
      expect(app.split(`apply plugin: "${plugin}"`)).toHaveLength(2);
    });
    expect(read('.gitignore')).toContain('android/app/google-services.json');
  });

  it('Performance Monitoring is not in the app', () => {
    expect(read('package.json')).not.toContain('@react-native-firebase/perf');
    expect(read('android/app/build.gradle')).not.toContain('firebase-perf');
    expect(read('android/build.gradle')).not.toContain('perf-plugin');
  });

  it('the app starts the monitoring layer, once, when it loads', () => {
    const app = read('App.tsx');
    expect(app).toContain(
      "import {startMonitoring} from './src/services/monitoring';",
    );
    expect(app.match(/^startMonitoring\(\);$/gm)).toHaveLength(1);
  });

  it.each([
    ['ci.yml', 'com\\.river\\.codex\\.staging'],
    ['beta.yml', 'com\\.river\\.codex\\.beta'],
    ['release.yml', 'com\\.river\\.codex'],
  ])('%s stops when the Firebase file lacks its app', (workflow, app) => {
    const steps = read(`.github/workflows/${workflow}`);
    const check = steps.indexOf(`'"package_name" *: *"${app}"'`);
    expect(check).toBeGreaterThan(steps.indexOf('base64 -d >'));
    expect(steps.indexOf('gradlew')).toBeGreaterThan(check);
  });
});
