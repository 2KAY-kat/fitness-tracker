import { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";\nimport { router } from "expo-router";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme/tokens";
import { malawiDistricts, searchDistricts } from "@/features/location/districts";
import { useAuth } from "@/features/auth/AuthProvider";

export default function ProfileScreen() {\n  const { account, profile, updateProfile, logout } = useAuth();\n  const [displayName, setDisplayName] = useState("");\n  const [height, setHeight] = useState("");\n  const [unit, setUnit] = useState<"kg" | "lb">("kg");\n  const [saving, setSaving] = useState(false);
  const [district, setDistrict] = useState("Blantyre City");
  const [districtPickerVisible, setDistrictPickerVisible] = useState(false);
  const [query, setQuery] = useState("");
  const selectedDistrict = malawiDistricts.find((item) => item.name === district);
  useEffect(() => { if (profile) { setDisplayName(profile.display_name); setHeight(profile.height_cm == null ? "" : String(profile.height_cm)); setUnit(profile.preferred_unit); } }, [profile]);

  async function saveProfile() {
    const parsedHeight = height.trim() ? Number(height.replace(",", ".")) : null;
    if (parsedHeight !== null && (!Number.isFinite(parsedHeight) || parsedHeight < 50 || parsedHeight > 250)) {
      Alert.alert("Check height", "Height must be between 50 and 250 cm.");
      return;
    }
    setSaving(true);
    try { await updateProfile({ display_name: displayName.trim(), height_cm: parsedHeight, preferred_unit: unit }); Alert.alert("Profile saved", "Your account profile has been updated."); }
    catch (error) { Alert.alert("Could not save profile", error instanceof Error ? error.message : "Try again."); }
    finally { setSaving(false); }
  }
  const filteredDistricts = useMemo(() => searchDistricts(query), [query]);

  function chooseDistrict(name: string) {
    setDistrict(name);
    setDistrictPickerVisible(false);
    setQuery("");
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
          <Text style={styles.title}>Profile.</Text>
        </View>
        <View style={styles.profileCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>K</Text></View>
          <Text style={styles.name}>{profile?.display_name || "Your profile"}</Text>
          <Text style={styles.caption}>{account?.email || account?.phone || "A healthier, happier you."}</Text>
          <View style={styles.stats}>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Days active</Text></View>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Activities</Text></View>
            <View><Text style={styles.statValue}>—</Text><Text style={styles.statLabel}>Goal progress</Text></View>
          </View>
        </View>
        <Text style={styles.sectionTitle}>Account details</Text>
        <View style={styles.accountCard}>
          <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Your name" placeholderTextColor={colors.textSubtle} maxLength={80} style={styles.accountInput} />
          <Text style={styles.fieldLabel}>HEIGHT (CM)</Text>
          <TextInput value={height} onChangeText={setHeight} placeholder="e.g. 175" placeholderTextColor={colors.textSubtle} keyboardType="decimal-pad" style={styles.accountInput} />
          <Text style={styles.fieldLabel}>WEIGHT DISPLAY UNIT</Text>
          <View style={styles.unitRow}>
            {(["kg", "lb"] as const).map((value) => <TouchableOpacity key={value} onPress={() => setUnit(value)} style={[styles.unitButton, unit === value && styles.unitButtonActive]}><Text style={[styles.unitText, unit === value && styles.unitTextActive]}>{value.toUpperCase()}</Text></TouchableOpacity>)}
          </View>
          <TouchableOpacity onPress={saveProfile} disabled={saving} style={[styles.saveButton, saving && { opacity: 0.6 }]}><Text style={styles.saveButtonText}>{saving ? "Saving…" : "Save profile"}</Text></TouchableOpacity>
        </View>
        <Text style={styles.sectionTitle}>Location</Text>
        <TouchableOpacity style={styles.locationCard} onPress={() => setDistrictPickerVisible(true)}>
          <View style={styles.locationIcon}><Ionicons name="location-outline" size={20} color={colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>{district}</Text>
            <Text style={styles.rowSubtitle}>{selectedDistrict?.region ?? "Malawi"} region</Text>
          </View>
          <Text style={styles.change}>CHANGE</Text>
        </TouchableOpacity>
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
        <TouchableOpacity style={styles.signOutButton} onPress={() => Alert.alert("Sign out?", "Your synced account data will remain on your account.", [{ text: "Cancel", style: "cancel" }, { text: "Sign out", style: "destructive", onPress: async () => { try { await logout(); router.replace("/auth"); } catch { Alert.alert("Sign out failed", "Please try again."); } } }])}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={districtPickerVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDistrictPickerVisible(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.eyebrow}>MALAWI</Text>
              <Text style={styles.modalTitle}>Choose your district</Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={() => setDistrictPickerVisible(false)}>
              <Ionicons name="close" size={21} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textSubtle} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search district or region"
              placeholderTextColor={colors.textSubtle}
              style={styles.searchInput}
              autoCorrect={false}
            />
          </View>
          <FlatList
            data={filteredDistricts}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.districtList}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.districtRow} onPress={() => chooseDistrict(item.name)}>
                <View style={styles.districtIcon}>
                  <Ionicons name={item.type === "City" ? "business-outline" : "map-outline"} size={17} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{item.name}</Text>
                  <Text style={styles.rowSubtitle}>{item.region} Region · {item.class}</Text>
                </View>
                {district === item.name
                  ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  : <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />}
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={styles.emptySearch}>No matching districts.</Text>}
          />
        </SafeAreaView>
      </Modal>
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
  accountCard: { padding: 15, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 9 },
  fieldLabel: { color: colors.textSubtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.1, marginTop: 5 },
  accountInput: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, color: colors.text, fontSize: 12 },
  unitRow: { flexDirection: "row", gap: 9 },
  unitButton: { flex: 1, borderRadius: radius.md, padding: 12, alignItems: "center", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised },
  unitButtonActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  unitText: { color: colors.textMuted, fontSize: 11, fontWeight: "700" },
  unitTextActive: { color: colors.primary },
  saveButton: { backgroundColor: colors.primaryStrong, borderRadius: radius.pill, alignItems: "center", paddingVertical: 13, marginTop: 6 },
  saveButtonText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  signOutButton: { borderWidth: 1, borderColor: colors.danger, borderRadius: radius.pill, padding: 14, alignItems: "center", marginTop: 5 },
  signOutText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
  locationCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  locationIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: colors.text, fontSize: 12, fontWeight: "600", flex: 1 },
  rowSubtitle: { color: colors.textSubtle, fontSize: 10, marginTop: 4 },
  change: { color: colors.primary, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowValue: { color: colors.textSubtle, fontSize: 10 },
  footnote: { color: colors.textSubtle, fontSize: 10, lineHeight: 16, marginTop: 4 },
  modalSafe: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: colors.text, fontSize: 21, fontWeight: "700", marginTop: 5 },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surfaceRaised, alignItems: "center", justifyContent: "center" },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, height: 48, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, marginBottom: 14 },
  searchInput: { flex: 1, color: colors.text, fontSize: 13 },
  districtList: { paddingBottom: 30 },
  districtRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.border },
  districtIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  emptySearch: { color: colors.textMuted, textAlign: "center", padding: 24, fontSize: 12 },
});
