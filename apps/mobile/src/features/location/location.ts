import * as Location from "expo-location";

export type Coordinates = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  capturedAt: number;
};

export async function requestCurrentLocation(): Promise<Coordinates> {
  const permission = await Location.requestForegroundPermissionsAsync();

  if (!permission.granted) {
    throw new Error("Location permission was not granted.");
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    capturedAt: position.timestamp,
  };
}
