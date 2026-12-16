import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

  return {
    ...config,
    android: {
      ...config.android,
      config: {
        ...config.android?.config,
        ...(googleMapsApiKey
          ? { googleMaps: { apiKey: googleMapsApiKey } }
          : {}),
      },
    },
    plugins: [
      ...(config.plugins ?? []),
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "Allow WeightLess to use your location while you track an activity.",
        },
      ],
      ...(googleMapsApiKey
        ? [["react-native-maps", { androidGoogleMapsApiKey: googleMapsApiKey }]]
        : ["react-native-maps"]),
    ],
  };
};
