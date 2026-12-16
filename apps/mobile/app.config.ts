import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  return {
    ...config,
    name: config.name ?? "WeightLess",
    slug: config.slug ?? "weightless",
    android: {
      ...config.android,
      ...(googleMapsApiKey
        ? {
            config: {
              ...config.android?.config,
              googleMaps: { apiKey: googleMapsApiKey },
            },
          }
        : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      "expo-font",
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "Allow WeightLess to use your location while you track an activity.",
        },
      ],
      "react-native-maps",
    ],
  };
};
