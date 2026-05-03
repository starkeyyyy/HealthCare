import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthContext } from "../context/AuthContext";
import { COLORS, SPACING, SHADOWS } from "../constants/theme";
import { Mail, Lock, User, Heart } from "lucide-react-native";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, signUp } = useContext(AuthContext);

  const handleSubmit = async () => {
    if (!email || !password || (isNewUser && !name)) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }
    setLoading(true);
    const result = isNewUser
      ? await signUp(name, email, password)
      : await login(email, password);
    setLoading(false);
    if (!result.success) {
      Alert.alert(
        isNewUser ? "Sign Up Failed" : "Login Failed",
        result.message,
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Header Section */}
          <View style={styles.topSection}>
            <View style={styles.logoCircle}>
              <Heart size={38} color="white" />
            </View>
            <Text style={styles.appName}>HealthConnect</Text>
            <Text style={styles.tagline}>Your health, simplified.</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isNewUser ? "Create Account" : "Welcome Back"}
            </Text>
            <Text style={styles.cardSubtitle}>
              {isNewUser
                ? "Fill in your details to get started"
                : "Sign in to continue to your account"}
            </Text>

            {isNewUser && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputContainer}>
                  <User
                    size={18}
                    color={COLORS.textLight}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    placeholder="John Doe"
                    placeholderTextColor={COLORS.textLight}
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputContainer}>
                <Mail
                  size={18}
                  color={COLORS.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textLight}
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputContainer}>
                <Lock
                  size={18}
                  color={COLORS.textLight}
                  style={styles.inputIcon}
                />
                <TextInput
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textLight}
                  secureTextEntry
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.submitBtnText}>
                {loading
                  ? "Please wait..."
                  : isNewUser
                    ? "Create Account"
                    : "Sign In"}
              </Text>
            </TouchableOpacity>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleText}>
                {isNewUser
                  ? "Already have an account?  "
                  : "Don't have an account?  "}
              </Text>
              <TouchableOpacity onPress={() => setIsNewUser(!isNewUser)}>
                <Text style={styles.toggleLink}>
                  {isNewUser ? "Sign In" : "Sign Up"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.primary },
  scroll: { flexGrow: 1 },
  topSection: {
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 40,
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  appName: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 15,
    color: "rgba(255,255,255,0.8)",
    marginTop: 6,
  },
  card: {
    flex: 1,
    backgroundColor: "white",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    padding: SPACING.xl,
    paddingTop: 32,
    minHeight: 480,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: SPACING.lg,
  },
  inputGroup: { marginBottom: SPACING.md },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: COLORS.text },
  submitBtn: {
    backgroundColor: COLORS.primary,
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: SPACING.sm,
    ...SHADOWS.medium,
  },
  submitBtnDisabled: { backgroundColor: "#93C5FD" },
  submitBtnText: {
    color: "white",
    fontSize: 17,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: SPACING.lg,
  },
  toggleText: { fontSize: 14, color: COLORS.textLight },
  toggleLink: { fontSize: 14, color: COLORS.primary, fontWeight: "700" },
});
