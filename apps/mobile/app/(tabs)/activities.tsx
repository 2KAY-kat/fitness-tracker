import { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { activityTypes, colors, radius, spacing, type ActivityTypeId } from "@/theme/tokens";
import { getClosestDistrictCentroid } from "@/features/location/districts";
import { requestCurrentLocation, type Coordinates } from "@/features/location/location";

const initialRegion = {
  latitude: -15.7861,
  longitude: 35.0058,
  latitudeDelta: 0.18,
  longitudeDelta: 0.18,
};

export default function ActivitiesScreen() {
  const [selected, setSelected] = useState<ActivityTypeId>("walking");
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  const districtSuggestion = useMemo(
    () => location
      ? getClosestDistrictCentroid(location.latitude, location.longitude)
      : undefined,
    [location],
  );

  async function locateMe() {
    setLoadingLocation(true);
    try {
      setLocation(await requestCurrentLocation());
    } catch (error) {
      Alert.alert(
        "Location unavailable",
        error instanceof Error ? error.message : "Could not access your location.",
      );
    } finally {
      setLoadingLocation(false);
    }
  }

  const region = location
    ? { ...initialRegion, latitude: location.latitude, longitude: location.longitude }
    : initialRegion;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.eyebrow}>GET OUT THERE</Text>
          <Text style={styles.title}>Move your way.</Text>
          <Text style={styles.subtitle}>Choose an activity. We'll take care of the details.</Text>
        </View>

        <View style={styles.grid}>
          {activityTypes.map((activity) => {
            const active = selected === activity.id;
            return (
              <TouchableOpacity
                key={activity.id}
                onPress={() => setSelected(activity.id)}
                style={[styles.activity, active && styles.activityActive]}
              >
                <View style={[styles.activityIcon, active && styles.activityIconActive]}>
                  <Ionicons name={activity.icon as keyof typeof Ionicons.glyphMap} size={21} color={active ? colors.white : colors.primary} />
                </View>
                <Text style={[styles.activityLabel, active && styles.activityLabelActive]}>{activity.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Your area</Text>
          <TouchableOpacity onPress={locateMe} disabled={loadingLocation}>
            <Text style={styles.action}>{loadingLocation ? "Locating…" : "Use my location"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mapWrap}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFill}
            initialRegion={initialRegion}
            region={region}
            showsUserLocation={Boolean(location)}
            showsMyLocationButton={false}
            customMapStyle={darkMapStyle}
          >
            {districtSuggestion && (
              <Marker
                coordinate={{
                  latitude: districtSuggestion.district.lat,
                  longitude: districtSuggestion.district.lng,
                }}
                title={districtSuggestion.district.name}
                description="Closest district centroid from malawi-districts"
                pinColor="#A56CFF"
              />
            )}
          </MapView>
          <View style={styles.mapBadge}>
            <Ionicons name="location" size={13} color={colors.primary} />
            <Text style={styles.mapBadgeText}>
              {districtSuggestion?.district.name ?? "Blantyre, Malawi"}
            </Text>
          </View>
        </View>

        <View style={styles.locationInfo}>
          <Ionicons name="information-circle-outline" size={17} color={colors.textSubtle} />
          <Text style={styles.locationInfoText}>
            {districtSuggestion
              ? `Closest district centre: ${districtSuggestion.district.name}, ${districtSuggestion.district.region}. Approx. ${Math.round(districtSuggestion.distanceKm)} km away. This is a centroid estimate, not a boundary match.`
              : "District data comes from malawi-districts. Allow location access to show your position and a nearby district-centre suggestion."}
          </Text>
        </View>

        <TouchableOpacity style={styles.startButton} onPress={() => Alert.alert("Tracking setup", "The activity screen is ready for the next milestone: live GPS session capture and local SQLite persistence.")}>
          <Ionicons name="play" size={17} color={colors.white} />
          <Text style={styles.startText}>Start {activityTypes.find((item) => item.id === selected)?.label}</Text>
        </TouchableOpacity>
        <Text style={styles.disclaimer}>Location is requested only when you tap “Use my location”.</Text>
      </ScrollView>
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
  content: { padding: spacing.xl, paddingBottom: 36, gap: 20 },
  eyebrow: { color: colors.textSubtle, fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  title: { color: colors.text, fontSize: 27, fontWeight: "700", marginTop: 5 },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 7 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  activity: { width: "23%", minWidth: 72, flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 9, paddingVertical: 14, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  activityActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  activityIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: "#241B34", alignItems: "center", justifyContent: "center" },
  activityIconActive: { backgroundColor: colors.primaryStrong },
  activityLabel: { color: colors.textMuted, fontSize: 10, fontWeight: "600" },
  activityLabelActive: { color: colors.text },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  action: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  mapWrap: { height: 220, overflow: "hidden", borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  mapBadge: { position: "absolute", top: 12, left: 12, flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#100D19E8", paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.pill },
  mapBadgeText: { color: colors.text, fontSize: 10, fontWeight: "600" },
  locationInfo: { flexDirection: "row", gap: 9, alignItems: "flex-start" },
  locationInfoText: { color: colors.textSubtle, fontSize: 10, lineHeight: 16, flex: 1 },
  startButton: { height: 52, borderRadius: radius.pill, backgroundColor: colors.primaryStrong, flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "center" },
  startText: { color: colors.white, fontSize: 13, fontWeight: "700" },
  disclaimer: { color: colors.textSubtle, fontSize: 10, textAlign: "center", marginTop: -8 },
});
