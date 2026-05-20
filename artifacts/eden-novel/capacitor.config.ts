import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.company.eden",
  appName: "Eden Novel",
  webDir: "dist",
  server: {
    androidScheme: "https",
    cleartext: false,
    allowNavigation: [
      "router.huggingface.co",
      "api.x.ai",
      "generativelanguage.googleapis.com",
      "api.openai.com",
      "api.anthropic.com",
      "api.deepseek.com",
      "accounts.google.com",
      "*.firebase.com",
      "*.firebaseapp.com",
    ],
  },
  android: {
    allowMixedContent: true,
    backgroundColor: "#080810",
    buildOptions: {
      keystorePath: undefined,
      keystoreAlias: undefined,
    },
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#080810",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "dark",
      backgroundColor: "#080810",
    },
    Keyboard: {
      resize: "body",
      style: "dark",
    },
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
