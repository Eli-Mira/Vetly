const { withGradleProperties, withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Ensures maximum Android sideload compatibility across Android 7-16 OEMs:
 * 1. Restricts native ABIs to ARM (arm64-v8a, armeabi-v7a) -> ~50% smaller APK (~32 MB vs 71 MB)
 * 2. Enables v1 + v2 + v3 APK signing schemes on all signingConfigs (including EAS-injected release)
 * 3. Enables legacy jniLibs packaging (extractNativeLibs=true) for broad OEM installer support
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
      contents += `\n// vetly-apk-signing-schemes\nandroid.signingConfigs.all { sc ->\n    sc.enableV1Signing = true\n    sc.enableV2Signing = true\n    sc.enableV3Signing = true\n}\n`;
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
};
