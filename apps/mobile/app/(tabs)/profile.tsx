import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme/tokens";
import { malawiDistricts } from "@/features/location/districts";

export default function ProfileScreen() {
  const [district, setDistrict] = useState("Blantyre City");
  const selectedDistrict = malawiDistricts.find((item) => item.name === district);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
          <Text style={styles.title}>Profile.</Text>
        </View>
        <View style={styles.profileCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>K</Text></View>
          <Text style={styles.name}>Your profile</Text>
          <Text style={styles.caption}>A healthier, happier you.</Text>
          <View style={styles.stats}>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Days active</Text></View>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Activities</Text></View>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Goal progress</Text></View>
          </View>
        </View>
        <Text style={styles.sectionTitle}>Location</Text>
        <View style={styles.locationCard}>
          <View style={styles.locationIcon}><Ionicons name="location-outline" size={20} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>{district}</Text>
            <Text style={styles.rowSubtitle}>{selectedDistrict?.region ?? "Malawi"} region</Text>
          </View>
          <Text style={styles.change}>EDIT</Text>
        </View>
        <Text style={styles.sectionTitle}>Preferences</Text>
        {[
          ["moon-outline", "Appearance", "Dark"],
          ["notifications-outline", "Notifications", "Manage"],
          ["shield-checkmark-outline", "Privacy & location", "Review"],
          ["cloud-upload-outline", "Sync & backup", "Local only"],
        ].map(([icon, title, value]) => (
          <TouchableOpacity key={title} style={styles.row}>
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={19} color={colors.textMuted} />
            <Text style={styles.rowTitle}>{title}</Text>
            <Text style={styles.rowValue}>{value}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
          </TouchableOpacity>
        ))}
        <Text style={styles.footnote}>District options are sourced from malawi-districts. Precise GPS access remains opt-in.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: 36, gap: 17 },
  header: { gap: 5 },
  eyebrow: { color: colors.textSubtle, fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  title: { color: colors.text, fontSize: 27, fontWeight: "700" },
  profileCard: { alignItems: "center", padding: 20, borderRadius: radius.lg, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontSize: 25, fontWeight: "700" },
  name: { color: colors.text, fontSize: 17, fontWeight: "700", marginTop: 12 },
  caption: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  stats: { flexDirection: "row", justifyContent: "space-around", width: "100%", marginTop: 20, paddingTop: 17, borderTopWidth: 1, borderTopColor: colors.border },
  statValue: { color: colors.text, textAlign: "center", fontSize: 18, fontWeight: "700" },
  statLabel: { color: colors.textSubtle, fontSize: 9, marginTop: 4 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "700", marginTop: 5 },
  locationCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  locationIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: colors.text, fontSize: 12, fontWeight: "600", flex: 1 },
  rowSubtitle: { color: colors.textSubtle, fontSize: 10, marginTop: 4 },
  change: { color: colors.primary, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowValue: { color: colors.textSubtle, fontSize: 10 },
  footnote: { color: colors.textSubtle, fontSize: 10, lineHeight: 16, marginTop: 4 },
});
