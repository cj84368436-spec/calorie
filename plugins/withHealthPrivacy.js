// 건강 기록을 기기 백업에서 빼고 Health Connect 권한 안내 화면을 앱에 연결한다.
const fs = require("node:fs");
const path = require("node:path");
const {
  AndroidConfig,
  withAndroidManifest,
  withAppDelegate,
  withDangerousMod,
} = require("expo/config-plugins");

const swiftMarker = "// 칼로리: 건강 기록을 iCloud 백업에서 제외한다.";

const backupRules = `<?xml version="1.0" encoding="utf-8"?>
<!-- 건강 기록과 접시 기록은 기기에만 두고 클라우드 백업에서 제외한다. -->
<full-backup-content>
  <exclude domain="root" path="." />
  <exclude domain="file" path="." />
  <exclude domain="database" path="." />
  <exclude domain="sharedpref" path="." />
  <exclude domain="external" path="." />
</full-backup-content>
`;

const extractionRules = `<?xml version="1.0" encoding="utf-8"?>
<!-- Android 12+ 클라우드 백업과 기기 간 이전 모두에서 건강 기록을 제외한다. -->
<data-extraction-rules>
  <cloud-backup>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </cloud-backup>
  <device-transfer>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </device-transfer>
</data-extraction-rules>
`;

const healthAliases = [
  {
    name: "HealthPermissionsRationaleActivity",
    action: "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE",
    permission: undefined,
    category: undefined,
  },
  {
    name: "HealthPermissionUsageActivity",
    action: "android.intent.action.VIEW_PERMISSION_USAGE",
    permission: "android.permission.START_VIEW_PERMISSION_USAGE",
    category: "android.intent.category.HEALTH_PERMISSIONS",
  },
];

function withIosBackupExclusion(config) {
  return withAppDelegate(config, (config) => {
    const { language, contents } = config.modResults;
    if (language !== "swift" || contents.includes(swiftMarker)) return config;
    const anchor =
      /func application\([\s\S]*?didFinishLaunchingWithOptions[\s\S]*?->\s*Bool\s*\{\n/;
    const match = contents.match(anchor);
    if (!match) {
      throw new Error(
        "withHealthPrivacy: AppDelegate.swift의 didFinishLaunchingWithOptions를 찾지 못했습니다.",
      );
    }
    const snippet = `${swiftMarker}
    // AsyncStorage 등 앱 데이터(iCloud 백업 제외)는 기기 안에만 남긴다.
    if let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first {
      var supportURL = support
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try? supportURL.setResourceValues(values)
    }
`;
    config.modResults.contents =
      contents.slice(0, match.index + match[0].length) +
      snippet +
      contents.slice(match.index + match[0].length);
    return config;
  });
}

function handlesAction(application, action) {
  const filters = [
    ...(application.activity ?? []),
    ...(application["activity-alias"] ?? []),
  ].flatMap((item) => item["intent-filter"] ?? []);
  return filters.some((filter) =>
    (filter.action ?? []).some(
      (entry) => entry.$?.["android:name"] === action,
    ),
  );
}

function withAndroidBackupRules(config) {
  config = withAndroidManifest(config, (config) => {
    const application =
      AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    // 자동 백업을 끄고, Android 12+ 기기 간 이전도 규칙으로 막는다.
    application.$["android:allowBackup"] = "false";
    application.$["android:fullBackupContent"] = "@xml/backup_rules";
    application.$["android:dataExtractionRules"] = "@xml/data_extraction_rules";

    const aliases = (application["activity-alias"] ??= []);
    for (const alias of healthAliases) {
      // Health Connect 라이브러리 플러그인이 이미 넣어 둔 인텐트는 건너뛴다.
      if (handlesAction(application, alias.action)) continue;
      if (aliases.some((item) => item.$?.["android:name"]?.endsWith(alias.name)))
        continue;
      aliases.push({
        $: {
          "android:name": `.${alias.name}`,
          "android:exported": "true",
          "android:targetActivity": ".MainActivity",
          ...(alias.permission
            ? { "android:permission": alias.permission }
            : {}),
        },
        "intent-filter": [
          {
            action: [{ $: { "android:name": alias.action } }],
            ...(alias.category
              ? { category: [{ $: { "android:name": alias.category } }] }
              : {}),
          },
        ],
      });
    }
    return config;
  });

  return withDangerousMod(config, [
    "android",
    async (config) => {
      const xmlDirectory = path.join(
        config.modRequest.platformProjectRoot,
        "app/src/main/res/xml",
      );
      fs.mkdirSync(xmlDirectory, { recursive: true });
      fs.writeFileSync(
        path.join(xmlDirectory, "backup_rules.xml"),
        backupRules,
      );
      fs.writeFileSync(
        path.join(xmlDirectory, "data_extraction_rules.xml"),
        extractionRules,
      );
      return config;
    },
  ]);
}

module.exports = (config) => withAndroidBackupRules(withIosBackupExclusion(config));
