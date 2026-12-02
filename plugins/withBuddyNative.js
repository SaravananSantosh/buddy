const { withAndroidManifest } = require("@expo/config-plugins");

const PERMISSIONS = [
  "android.permission.RECORD_AUDIO",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MICROPHONE",
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.READ_MEDIA_AUDIO",
  "android.permission.READ_EXTERNAL_STORAGE",
];

module.exports = function withBuddyNative(config) {
  return withAndroidManifest(config, (configWithManifest) => {
    const manifest = configWithManifest.modResults.manifest;
    const existingPermissions = new Set(
      (manifest["uses-permission"] ?? []).map((permission) => permission.$?.["android:name"]),
    );

    manifest["uses-permission"] = [
      ...(manifest["uses-permission"] ?? []),
      ...PERMISSIONS.filter((permission) => !existingPermissions.has(permission)).map((permission) => ({
        $: { "android:name": permission },
      })),
    ];

    const application = manifest.application?.[0];
    if (!application) return configWithManifest;

    const services = application.service ?? [];
    const serviceName = "expo.modules.buddynative.BuddyForegroundService";
    if (!services.some((service) => service.$?.["android:name"] === serviceName)) {
      services.push({
        $: {
          "android:name": serviceName,
          "android:exported": "false",
          "android:foregroundServiceType": "microphone",
        },
      });
    }
    application.service = services;
    return configWithManifest;
  });
};
