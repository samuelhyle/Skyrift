import React, { useState } from "react";
import { View, Text, TextInput, Alert, Pressable, Keyboard, TouchableWithoutFeedback } from "react-native";

import { useAuth } from "../store/auth";
import { theme } from "../theme/theme";
import { PrimaryButton } from "../components/PrimaryButton";

export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const register = useAuth((s) => s.register);

  const onRegister = async () => {
    if (!email.trim()) {
      Alert.alert("Email required", "Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Password too short", "Use at least 6 characters.");
      return;
    }
    try {
      await register(email.trim(), password);
    } catch (e: any) {
      Alert.alert("Register failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={{ flex: 1, backgroundColor: theme.bg, padding: 20, justifyContent: "center" }}>
        <Text style={{ color: theme.text, fontSize: 30, fontWeight: "900" }}>Create account</Text>
        <Text style={{ color: theme.muted, marginTop: 8, marginBottom: 24 }}>
          Claim your city, start your streak.
        </Text>

        <Text style={{ color: theme.muted, marginBottom: 6 }}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@example.com"
          placeholderTextColor="rgba(233,238,247,0.35)"
          style={{
            backgroundColor: theme.card,
            color: theme.text,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.08)",
            marginBottom: 12,
          }}
        />

        <Text style={{ color: theme.muted, marginBottom: 6 }}>Password (min 6 characters)</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          placeholder="Choose a password"
          placeholderTextColor="rgba(233,238,247,0.35)"
          style={{
            backgroundColor: theme.card,
            color: theme.text,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.08)",
            marginBottom: 16,
          }}
        />

        <PrimaryButton title="Register" onPress={onRegister} disabled={!email || !password} />

        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={{ color: theme.muted }}>
            Already have an account? <Text style={{ color: theme.text, fontWeight: "800" }}>Login</Text>
          </Text>
        </Pressable>
      </View>
    </TouchableWithoutFeedback>
  );
}
