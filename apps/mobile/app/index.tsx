import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SQLite from "expo-sqlite";

export default function HomeScreen() {
  const [databaseStatus, setDatabaseStatus] = useState("Opening local database…");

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
        if (active) setDatabaseStatus("Local database ready");
      } catch {
        if (active) setDatabaseStatus("Local database unavailable");
      }
    }

    void initialize();
    return () => { active = false; };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>WEIGHTLESS 2.0</Text>
        <Text style={styles.title}>Your health,{"\n"}your progress.</Text>
        <Text style={styles.description}>
          A fresh start. Your tracking data will live on this device and sync when you're online.
        </Text>
        <Text style={styles.status}>{databaseStatus}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1220" },
  content: { flex: 1, justifyContent: "center", padding: 28 },
  eyebrow: { color: "#7DD3FC", fontSize: 12, fontWeight: "700", letterSpacing: 2 },
  title: { color: "#F8FAFC", fontSize: 42, fontWeight: "800", marginTop: 16, lineHeight: 48 },
  description: { color: "#94A3B8", fontSize: 16, lineHeight: 24, marginTop: 18 },
  status: { color: "#34D399", fontSize: 13, marginTop: 36 }
});
