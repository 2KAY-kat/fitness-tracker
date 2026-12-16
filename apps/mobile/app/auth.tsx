import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors, radius, spacing } from "@/theme/tokens";
import { useAuth } from "@/features/auth/AuthProvider";

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (!identifier.trim() || !password) {
      setError("Enter your email or international phone number and password.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") await login(identifier.trim(), password);
      else await register(identifier.trim(), password);
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.content}>
          <Text style={styles.eyebrow}>WEIGHTLESS 2.0</Text>
          <Text style={styles.title}>{mode === "login" ? "Welcome back." : "Start with you."}</Text>
          <Text style={styles.subtitle}>Your health journey, securely in your hands.</Text>
          <View style={styles.switch}>
            <TouchableOpacity onPress={() => { setMode("login"); setError(""); }} style={[styles.switchItem, mode === "login" && styles.switchActive]}>
              <Text style={[styles.switchText, mode === "login" && styles.switchTextActive]}>Sign in</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setMode("register"); setError(""); }} style={[styles.switchItem, mode === "register" && styles.switchActive]}>
              <Text style={[styles.switchText, mode === "register" && styles.switchTextActive]}>Create account</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.label}>EMAIL OR PHONE NUMBER</Text>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="you@example.com or +265..."
            placeholderTextColor={colors.textSubtle}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={styles.label}>PASSWORD</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={mode === "register" ? "At least 12 characters" : "Your password"}
            placeholderTextColor={colors.textSubtle}
            secureTextEntry
            autoCapitalize="none"
            style={styles.input}
          />
          {mode === "register" && <Text style={styles.helper}>Use at least 12 characters. You can add and verify a second contact method later when that feature is available.</Text>}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <TouchableOpacity onPress={submit} disabled={busy} style={[styles.button, busy && styles.disabled]}>
            {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>{mode === "login" ? "Sign in" : "Create account"}</Text>}
          </TouchableOpacity>
          <Text style={styles.legal}>Your account is not yet protected by email or SMS verification. Keep your password private.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, justifyContent: "center" },
  content: { padding: spacing.xl, gap: 14 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  title: { color: colors.text, fontSize: 32, fontWeight: "800", marginTop: 8 },
  subtitle: { color: colors.textMuted, fontSize: 13, marginBottom: 14 },
  switch: { flexDirection: "row", backgroundColor: colors.surface, padding: 4, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  switchItem: { flex: 1, paddingVertical: 12, alignItems: "center", borderRadius: radius.sm },
  switchActive: { backgroundColor: colors.primarySoft },
  switchText: { color: colors.textMuted, fontSize: 12, fontWeight: "600" },
  switchTextActive: { color: colors.primary },
  label: { color: colors.textSubtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 8 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 15, paddingVertical: 14, color: colors.text, fontSize: 13 },
  helper: { color: colors.textSubtle, fontSize: 10, lineHeight: 15 },
  error: { color: colors.danger ?? "#FF7777", fontSize: 11 },
  button: { backgroundColor: colors.primaryStrong, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", minHeight: 50, marginTop: 8 },
  disabled: { opacity: 0.6 },
  buttonText: { color: colors.white, fontSize: 13, fontWeight: "700" },
  legal: { color: colors.textSubtle, fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 10 },
});
