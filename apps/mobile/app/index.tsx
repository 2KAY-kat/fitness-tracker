import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import * as SQLite from "expo-sqlite";
import { colors } from "@/theme/tokens";
import { useAuth } from "@/features/auth/AuthProvider";

export default function IndexScreen() {
  const { account, loading } = useAuth();

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const db = await SQLite.openDatabaseAsync("weightless.db");
        await db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS app_metadata (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL
          );
        `);
      } catch {
        // Local database is initialized lazily by features if unavailable.
      }
      if (!loading && active) router.replace(account ? "/(tabs)" : "/auth");
    }
    void initialize();
    return () => { active = false; };
  }, [account, loading]);

  return <View style={styles.container}><ActivityIndicator color={colors.primary} size="large" /></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
});
