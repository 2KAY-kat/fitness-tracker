import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme/tokens";

const weeks = [0.42, 0.58, 0.48, 0.72, 0.62, 0.82, 0.68];

export default function ProgressScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.eyebrow}>THE BIG PICTURE</Text>
          <Text style={styles.title}>Your progress.</Text>
          <Text style={styles.subtitle}>A clearer view of the habits you're building.</Text>
        </View>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}><Ionicons name="scale-outline" size={24} color={colors.primary} /></View>
          <Text style={styles.emptyTitle}>Your story starts here</Text>
          <Text style={styles.emptyText}>Log your first weight entry to unlock trends, weekly changes and meaningful insights.</Text>
        </View>
        <Text style={styles.sectionTitle}>Activity rhythm</Text>
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.cardLabel}>Last 7 days</Text>
            <Text style={styles.cardMeta}>ACTIVITY</Text>
          </View>
          <View style={styles.bars}>
            {weeks.map((height, index) => (
              <View key={index} style={styles.barColumn}>
                <View style={[styles.bar, { height: 92 * height }]} />
                <Text style={styles.day}>{["M", "T", "W", "T", "F", "S", "S"][index]}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.chartHint}>Activity history will appear here after your first session.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: 20 },
  eyebrow: { color: colors.textSubtle, fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  title: { color: colors.text, fontSize: 27, fontWeight: "700", marginTop: 5 },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 7 },
  emptyCard: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 24 },
  emptyIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  emptyText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 8 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  chartCard: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 18 },
  chartHeader: { flexDirection: "row", justifyContent: "space-between" },
  cardLabel: { color: colors.text, fontSize: 13, fontWeight: "700" },
  cardMeta: { color: colors.textSubtle, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  bars: { height: 125, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 6, marginTop: 16 },
  barColumn: { alignItems: "center", justifyContent: "flex-end", gap: 8, height: "100%" },
  bar: { width: 22, borderRadius: 8, backgroundColor: colors.primary },
  day: { color: colors.textSubtle, fontSize: 9 },
  chartHint: { color: colors.textSubtle, fontSize: 10, marginTop: 14 },
});
