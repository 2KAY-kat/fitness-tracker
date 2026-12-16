import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import * as SQLite from "expo-sqlite";
import { colors } from "@/theme/tokens";

export default function IndexScreen() {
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
        // The home screen remains available; database errors are surfaced
        // by the feature that needs persistence.
      } finally {
        if (active) router.replace("/(tabs)");
      }
    }

    void initialize();
    return () => { active = false; };
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
