const {
  withGradleProperties,
  withAppBuildGradle,
  withAndroidManifest,
  AndroidConfig,
} = require('@expo/config-plugins');

/**
 * VETLY Android APK packaging and security hardening plugin:
 * 1. Restricts native ABIs to ARM (arm64-v8a, armeabi-v7a) for smaller APKs (~50% reduction).
 * 2. Enables legacy jniLibs packaging (expo.useLegacyPackaging=true) for OEM installer support.
 * 3. Enforces APK Signature Scheme v2 + v3 only and disables v1 JAR signing to eliminate
 *    Janus (CVE-2017-13156); Android minSdkVersion 24+ natively verifies v2/v3 signatures.
 * 4. Hardens AndroidManifest <application> with android:allowBackup="false" and
 *    android:usesCleartextTraffic="false".
 */
module.exports = function withAndroidApkFix(config) {
  config = withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const setProp = (key, value) => {
      const idx = props.findIndex((p) => p.type === 'property' && p.key === key);
      if (idx >= 0) props[idx].value = value;
      else props.push({ type: 'property', key, value });
    };
    setProp('reactNativeArchitectures', 'arm64-v8a,armeabi-v7a');
    setProp('expo.useLegacyPackaging', 'true');
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('vetly-apk-signing-schemes')) {
      contents += `\n// vetly-apk-signing-schemes\nandroid.signingConfigs.all { sc ->\n    sc.enableV1Signing = false\n    sc.enableV2Signing = true\n    sc.enableV3Signing = true\n}\n`;
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  config = withAndroidManifest(config, (cfg) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    mainApplication.$['android:allowBackup'] = 'false';
    mainApplication.$['android:fullBackupContent'] = 'false';
    mainApplication.$['android:usesCleartextTraffic'] = 'false';
    return cfg;
  });

  return config;
};
