import { useCallback, useEffect, useState } from "react";
import { Alert, ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme/tokens";
import { useAuth } from "@/features/auth/AuthProvider";
import { apiRequest, type WeightEntry, type WeightList } from "@/api/client";

export default function ProgressScreen() {\n  const { profile } = useAuth();\n  const unit = profile?.preferred_unit ?? "kg";\n  const factor = unit === "lb" ? 2.2046226218 : 1;\n  const displayWeight = (kg: number) => (kg * factor).toFixed(1);
  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [weight, setWeight] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await apiRequest<WeightList>("/api/v1/weight-entries?limit=50&offset=0");
      setEntries(result.items);
    } catch (error) {
      Alert.alert("Could not load weight history", error instanceof Error ? error.message : "Try again.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function save() {
    const entered = Number(weight.replace(",", "."));
    const value = entered / factor;
    if (!Number.isFinite(entered) || entered <= 0 || value > 500) {
      Alert.alert("Check your measurement", "Enter a valid weight greater than 0 and no more than 500 kg equivalent.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest<WeightEntry>("/api/v1/weight-entries", {
        method: "POST",
        body: JSON.stringify({ weight_kg: value, notes: notes.trim() || null }),
      });
      setWeight("");
      setNotes("");
      await load();
    } catch (error) {
      Alert.alert("Could not save measurement", error instanceof Error ? error.message : "Try again.");
    } finally { setSaving(false); }
  }

  const latest = entries[0];
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={styles.eyebrow}>THE BIG PICTURE</Text>
          <Text style={styles.title}>Your progress.</Text>
          <Text style={styles.subtitle}>Measurements are saved to your WeightLess account.</Text>
        </View>
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Log a measurement</Text>
          <Text style={styles.label}>WEIGHT ({unit.toUpperCase()})</Text>
          <TextInput value={weight} onChangeText={setWeight} placeholder="e.g. 72.5" placeholderTextColor={colors.textSubtle} keyboardType="decimal-pad" style={styles.input} />
          <Text style={styles.label}>NOTES (OPTIONAL)</Text>
          <TextInput value={notes} onChangeText={setNotes} placeholder="How are you feeling?" placeholderTextColor={colors.textSubtle} maxLength={500} style={styles.input} />
          <TouchableOpacity onPress={save} disabled={saving} style={[styles.button, saving && { opacity: 0.6 }]}>
            {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>Save measurement</Text>}
          </TouchableOpacity>
          <Text style={styles.hint}>Displayed in {unit}. Measurements are stored in kg on your account.</Text>
        </View>
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Weight history</Text>
          <TouchableOpacity onPress={() => { setLoading(true); void load(); }}><Text style={styles.refresh}>REFRESH</Text></TouchableOpacity>
        </View>
        {latest && <View style={styles.latestCard}><Text style={styles.latestLabel}>LATEST MEASUREMENT</Text><Text style={styles.latestValue}>{displayWeight(latest.weight_kg)} {unit}</Text><Text style={styles.hint}>{new Date(latest.measured_at).toLocaleString()}</Text></View>}
        {loading ? <ActivityIndicator color={colors.primary} /> : entries.length === 0 ? (
          <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Your story starts here</Text><Text style={styles.hint}>Your saved measurements will appear here.</Text></View>
        ) : entries.map((item) => (
          <View key={item.id} style={styles.entry}>
            <View style={{ flex: 1 }}><Text style={styles.entryValue}>{displayWeight(item.weight_kg)} {unit}</Text><Text style={styles.hint}>{new Date(item.measured_at).toLocaleString()}</Text>{item.notes ? <Text style={styles.note}>{item.notes}</Text> : null}</View>
            <TouchableOpacity onPress={() => Alert.alert("Delete measurement?", "This measurement will be removed from your history.", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { try { await apiRequest<void>(`/api/v1/weight-entries/${item.id}`, { method: "DELETE" }); await load(); } catch (e) { Alert.alert("Delete failed", e instanceof Error ? e.message : "Try again."); } } }])}><Text style={styles.delete}>DELETE</Text></TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: 40, gap: 17 },
  eyebrow: { color: colors.textSubtle, fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  title: { color: colors.text, fontSize: 27, fontWeight: "700", marginTop: 5 },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 7 },
  formCard: { backgroundColor: colors.surfaceRaised, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 18, gap: 11 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  label: { color: colors.textSubtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 5 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 13, paddingVertical: 12, color: colors.text, fontSize: 13 },
  button: { backgroundColor: colors.primaryStrong, borderRadius: radius.pill, minHeight: 47, justifyContent: "center", alignItems: "center", marginTop: 5 },
  buttonText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  hint: { color: colors.textSubtle, fontSize: 10, lineHeight: 15, marginTop: 4 },
  historyHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  refresh: { color: colors.primary, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  latestCard: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 17 },
  latestLabel: { color: colors.textMuted, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  latestValue: { color: colors.text, fontSize: 30, fontWeight: "800", marginTop: 6 },
  emptyCard: { alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, padding: 24, borderWidth: 1, borderColor: colors.border },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  entry: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  entryValue: { color: colors.text, fontSize: 16, fontWeight: "700" },
  note: { color: colors.textMuted, fontSize: 11, marginTop: 5 },
  delete: { color: colors.danger, fontSize: 9, fontWeight: "800", letterSpacing: 0.8, padding: 8 },
});
