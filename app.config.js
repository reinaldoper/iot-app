

export default {
    expo: {
      name: "iot-app",
      slug: "iot-app",
      version: "1.0.0",
      orientation: "portrait",
      scheme: "iotapp",
      userInterfaceStyle: "automatic",
      newArchEnabled: true,

      icon: "./assets/images/icon.png",

      ios: {
        supportsTablet: true,
        bundleIdentifier: "com.rei200201.iotapp"
      },

      android: {
        package: "com.rei200201.iotapp",
        adaptiveIcon: {
          foregroundImage: "./assets/images/android-icon-foreground.png",
          backgroundColor: "#E6F4FE"
        },
        edgeToEdgeEnabled: true
      },

      web: {
        bundler: "metro",
        output: "static",
        favicon: "./assets/images/favicon.png"
      },

      plugins: [
        "expo-router",
        [
          "expo-splash-screen",
          {
            image: "./assets/images/splash-icon.png",
            resizeMode: "contain",
            backgroundColor: "#ffffff",
            dark: {
              backgroundColor: "#000000"
            }
          }
        ],
        "expo-secure-store"
      ],

      experiments: {
        typedRoutes: true
      },

      extra: {
        API_URL: process.env.EXPO_PUBLIC_API_URL,
        APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
        WS_URL: process.env.EXPO_PUBLIC_WS_URL
      }
    }
};