import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme/tokens";
import { useEffect, useState } from "react";
import { apiRequest, type WeightList } from "@/api/client";
import { useAuth } from "@/features/auth/AuthProvider";

function Metric({ icon, label, value, accent }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; accent: string }) {
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: accent + "20" }]}>
        <Ionicons name={icon} size={17} color={accent} />
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { profile } = useAuth();
  const [latestWeight, setLatestWeight] = useState<number | null>(null);
  useEffect(() => { let active = true; apiRequest<WeightList>("/api/v1/weight-entries?limit=1&offset=0").then((result) => { if (active) setLatestWeight(result.items[0]?.weight_kg ?? null); }).catch(() => { if (active) setLatestWeight(null); }); return () => { active = false; }; }, []);
  const unit = profile?.preferred_unit ?? "kg";
  const shownWeight = latestWeight === null ? "—" : (latestWeight * (unit === "lb" ? 2.2046226218 : 1)).toFixed(1);
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.muted}>YOUR SPACE</Text>
            <Text style={styles.greeting}>Good afternoon.</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push("/(tabs)/profile")}>
            <Text style={styles.avatarText}>K</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.weightCard}>
          <View style={styles.cardTop}>
            <Text style={styles.cardLabel}>Current weight</Text>
            <View style={styles.period}><Text style={styles.periodText}>THIS WEEK</Text></View>
          </View>
          <View style={styles.weightRow}>
            <Text style={styles.weight}>{shownWeight}<Text style={styles.unit}> {unit}</Text></Text>
            <View style={styles.trendPill}>
              <Ionicons name="remove" size={14} color={colors.textMuted} />
              <Text style={styles.trendText}>{latestWeight === null ? "Add your first entry" : "Latest saved measurement"}</Text>
            </View>
          </View>
          <Text style={styles.cardHint}>Your progress starts with one honest measurement.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.push("/(tabs)/progress")}>
            <Ionicons name="add" size={19} color={colors.white} />
            <Text style={styles.primaryButtonText}>Log weight</Text>
          </TouchableOpacity>
          <View style={styles.glow} />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Your activity</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/activities")}>
            <Text style={styles.link}>Explore all</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.metricsRow}>
          <Metric icon="footsteps-outline" label="Steps" value="—" accent={colors.primary} />
          <Metric icon="flame-outline" label="Calories" value="—" accent={colors.warning} />
          <Metric icon="time-outline" label="Active time" value="—" accent="#6BCBDF" />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Move your way</Text>
          <Text style={styles.muted}>NO RULES. JUST YOU.</Text>
        </View>
        <TouchableOpacity style={styles.activityCard} onPress={() => router.push("/(tabs)/activities")}>
          <View style={styles.activityIcon}><Ionicons name="navigate" size={22} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.activityTitle}>Ready when you are</Text>
            <Text style={styles.activitySubtitle}>Walk, run, cycle, hike and more.</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>A little reminder</Text>
        </View>
        <View style={styles.noteCard}>
          <Ionicons name="sparkles-outline" size={20} color={colors.warning} />
          <Text style={styles.noteText}>Consistency beats intensity. Small steps count, even on the quiet days.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: 36, gap: 22 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  muted: { color: colors.textSubtle, fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  greeting: { color: colors.text, fontSize: 25, fontWeight: "700", marginTop: 5 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontSize: 17, fontWeight: "700" },
  weightCard: { backgroundColor: colors.surfaceRaised, borderRadius: radius.lg, borderWidth: 1, borderColor: "#44315F", padding: 20, overflow: "hidden" },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardLabel: { color: colors.textMuted, fontSize: 13, fontWeight: "600" },
  period: { backgroundColor: "#302443", paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  periodText: { color: "#C7A9FF", fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  weightRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  weight: { color: colors.text, fontSize: 43, fontWeight: "700", letterSpacing: -1.5 },
  unit: { fontSize: 17, color: colors.textMuted, fontWeight: "500" },
  trendPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#FFFFFF0D", paddingHorizontal: 9, paddingVertical: 6, borderRadius: radius.pill },
  trendText: { color: colors.textMuted, fontSize: 10 },
  cardHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  primaryButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.primaryStrong, borderRadius: radius.pill, paddingHorizontal: 17, paddingVertical: 11, marginTop: 18 },
  primaryButtonText: { color: colors.white, fontWeight: "700", fontSize: 12 },
  glow: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "#9A65F510", right: -50, top: 30 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: -10 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  link: { color: colors.primary, fontSize: 12, fontWeight: "600" },
  metricsRow: { flexDirection: "row", gap: 10 },
  metric: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 13 },
  metricIcon: { width: 32, height: 32, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 13 },
  metricValue: { color: colors.text, fontSize: 19, fontWeight: "700" },
  metricLabel: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  activityCard: { flexDirection: "row", alignItems: "center", gap: 13, padding: 15, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  activityIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  activityTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  activitySubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  noteCard: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: "#211C2B", padding: 15, borderRadius: radius.md },
  noteText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, flex: 1 },
});
