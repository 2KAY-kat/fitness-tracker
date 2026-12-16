import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from "react-native-maps";
import * as Location from "expo-location";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { activityTypes, colors, radius, spacing, type ActivityTypeId } from "@/theme/tokens";

type Point = { latitude: number; longitude: number };

const fallback: Region = {
  latitude: -15.7861, longitude: 35.0058, latitudeDelta: 0.02, longitudeDelta: 0.02,
};

function distanceBetween(a: Point, b: Point) {
  const rad = (n: number) => n * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, "0")).join(":");
}

export default function ActivityTrackingScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const activity = activityTypes.find((item) => item.id === type) ?? activityTypes[0];
  const [points, setPoints] = useState<Point[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [distance, setDistance] = useState(0);
  const [status, setStatus] = useState<"starting" | "running" | "paused" | "finished">("starting");
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPoint = useRef<Point | null>(null);

  async function beginWatching() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Location permission needed", "Allow location while using WeightLess to record this route.");
      setStatus("paused");
      return;
    }

    const first = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const initial = { latitude: first.coords.latitude, longitude: first.coords.longitude };
    lastPoint.current = initial;
    setPoints((current) => current.length ? current : [initial]);

    subscription.current?.remove();
    subscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 3000,
        distanceInterval: 5,
      },
      (position) => {
        const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        const accuracy = position.coords.accuracy ?? 999;
        if (accuracy > 35) return;

        const previous = lastPoint.current;
        if (previous) {
          const segment = distanceBetween(previous, next);
          if (segment > 0 && segment < 150) setDistance((value) => value + segment);
        }
        lastPoint.current = next;
        setPoints((current) => [...current, next]);
      },
    );
    setStatus("running");
  }

  useEffect(() => {
    void beginWatching().catch((error: unknown) => {
      setStatus("paused");
      Alert.alert("Could not start tracking", error instanceof Error ? error.message : "Location is unavailable.");
    });
    return () => {
      subscription.current?.remove();
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  useEffect(() => {
    if (status === "running") {
      timer.current = setInterval(() => setElapsed((value) => value + 1), 1000);
    } else if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [status]);

  async function resume() {
    try {
      await beginWatching();
    } catch (error) {
      Alert.alert("Could not resume", error instanceof Error ? error.message : "Location is unavailable.");
    }
  }

  function finish() {
    subscription.current?.remove();
    setStatus("finished");
    Alert.alert(
      "Activity ended",
      `${activity.label} · ${(distance / 1000).toFixed(2)} km · ${formatTime(elapsed)}\n\nActivity history and SQLite saving are the next implementation step.`,
      [{ text: "Done", onPress: () => router.replace("/(tabs)/activities") }],
    );
  }

  const current = points[points.length - 1];
  const region: Region = current
    ? { ...current, latitudeDelta: 0.012, longitudeDelta: 0.012 }
    : fallback;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{activity.label}</Text>
          <Text style={styles.subtitle}>{status === "running" ? "RECORDING YOUR SESSION" : status.toUpperCase()}</Text>
        </View>
        <View style={styles.liveDot} />
      </View>

      <View style={styles.map}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFill}
          region={region}
          showsUserLocation
          followsUserLocation
          customMapStyle={darkMapStyle}
        >
          {points.length > 1 && <Polyline coordinates={points} strokeColor={colors.primary} strokeWidth={5} />}
          {points.length > 0 && <Marker coordinate={points[0]} title="Start" pinColor="#A56CFF" />}
          {current && <Marker coordinate={current} title="Current position" />}
        </MapView>
        <View style={styles.mapLabel}>
          <Ionicons name="navigate" color={colors.primary} size={13} />
          <Text style={styles.mapLabelText}>{points.length} GPS points</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.timer}>{formatTime(elapsed)}</Text>
        <Text style={styles.timerLabel}>ELAPSED TIME</Text>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{(distance / 1000).toFixed(2)}</Text>
            <Text style={styles.metricLabel}>KM DISTANCE</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{distance > 0 ? formatTime(Math.round(elapsed / (distance / 1000))).slice(3) : "—:—"}</Text>
            <Text style={styles.metricLabel}>MIN / KM</Text>
          </View>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{points.length}</Text>
            <Text style={styles.metricLabel}>GPS SAMPLES</Text>
          </View>
        </View>
        <View style={styles.controls}>
          {status === "running" ? (
            <TouchableOpacity style={styles.pauseButton} onPress={() => { subscription.current?.remove(); setStatus("paused"); }}>
              <Ionicons name="pause" size={19} color={colors.text} />
              <Text style={styles.pauseText}>Pause</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.pauseButton} onPress={resume}>
              <Ionicons name="play" size={19} color={colors.text} />
              <Text style={styles.pauseText}>Resume</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.finishButton} onPress={finish}>
            <Ionicons name="stop" size={18} color={colors.white} />
            <Text style={styles.finishText}>Finish</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.privacy}>Foreground tracking only. Keep WeightLess open during this prototype session.</Text>
      </View>
    </SafeAreaView>
  );
}

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#171421" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9B91AB" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#171421" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#342B46" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0B1422" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
];

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 13, paddingHorizontal: spacing.xl, paddingVertical: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  title: { color: colors.text, fontSize: 17, fontWeight: "700" },
  subtitle: { color: colors.primary, fontSize: 9, letterSpacing: 1.2, marginTop: 4 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.success },
  map: { flex: 1, overflow: "hidden", marginHorizontal: 12, borderRadius: radius.lg },
  mapLabel: { position: "absolute", top: 12, left: 12, flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#100D19E8", paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.pill },
  mapLabelText: { color: colors.text, fontSize: 10 },
  panel: { backgroundColor: colors.surfaceRaised, margin: 12, padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  timer: { color: colors.text, fontSize: 43, fontWeight: "700", textAlign: "center", fontVariant: ["tabular-nums"] },
  timerLabel: { color: colors.textSubtle, fontSize: 9, fontWeight: "700", letterSpacing: 1.5, textAlign: "center", marginTop: 4 },
  metrics: { flexDirection: "row", justifyContent: "space-around", marginTop: 22, marginBottom: 20 },
  metric: { alignItems: "center", flex: 1 },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: "700" },
  metricLabel: { color: colors.textSubtle, fontSize: 8, letterSpacing: 0.8, marginTop: 5 },
  controls: { flexDirection: "row", gap: 10 },
  pauseButton: { flex: 1, height: 50, borderRadius: radius.pill, backgroundColor: colors.surfaceSoft, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  pauseText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  finishButton: { flex: 1, height: 50, borderRadius: radius.pill, backgroundColor: colors.danger, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  finishText: { color: colors.white, fontSize: 13, fontWeight: "700" },
  privacy: { color: colors.textSubtle, fontSize: 9, textAlign: "center", marginTop: 13 },
});
