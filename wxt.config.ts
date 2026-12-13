import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "wxt";

const devProfile = resolve(".wxt/chrome-data");
mkdirSync(devProfile, { recursive: true });

export default defineConfig({
  webExt: {
    chromiumProfile: devProfile,
    keepProfileChanges: true,
  },
  manifest: {
    name: "Tabs Outliner",
    description:
      "The Next Generation Session Manager; A Really Working Too Many Open Tabs Solution; And Your Browsing Notebook.",
    minimum_chrome_version: "91.0.0.0",
    default_locale: "en",
    key: "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDTFjLkWlVbRsd0qJrg1Wgk/T+XtMulOxKQDm4FVwjTCWbD8qpfnA8xVvGuWhQqzWHmqlRfY3IAqeVJd4/hEQr5ZpXNBa25+GAzjFT/pykj7oVPXArswhJWx/WuTUMqmIIFuoehFBNQ8bbGj6X1DZ5KwbJf7MD4JQYEr6AuK49T5wIDAQAB",
    offline_enabled: true,
    permissions: [
      "storage",
      "tabs",
      "unlimitedStorage",
      "favicon",
      "identity",
      "system.display",
    ],
    optional_permissions: ["clipboardRead", "clipboardWrite"],
    oauth2: {
      client_id:
        "264571147925-gl2i51b5j91lkd21gojr9jh06kp2gos3.apps.googleusercontent.com",
      scopes: ["https://www.googleapis.com/auth/drive.appdata"],
    },
    commands: {
      save_close_all_windows: {
        description: "Save and Close all open windows",
      },
      save_close_current_tab: {
        description: "Save and Close current tab",
      },
      save_close_current_window: {
        description: "Save and Close current window",
      },
    },
    action: {
      default_title: "Tabs Outliner v3",
      default_icon: {
        "16": "img/favicon.png",
        "48": "img/icon48.png",
        "128": "img/icon128.png",
      },
    },
    options_page: "options.html",
    web_accessible_resources: [
      {
        resources: ["_favicon/*"],
        matches: ["<all_urls>"],
        extension_ids: ["*"],
      },
    ],
  },
});
