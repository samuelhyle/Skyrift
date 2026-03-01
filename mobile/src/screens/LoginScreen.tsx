import React, { useState } from "react";
import { View, Text, TextInput, Alert, Pressable, Keyboard, TouchableWithoutFeedback } from "react-native";

import { useAuth } from "../store/auth";
import { theme } from "../theme/theme";
import { PrimaryButton } from "../components/PrimaryButton";

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useAuth((s) => s.login);

  const onLogin = async () => {
    if (!email.trim()) {
      Alert.alert("Email required", "Please enter your email address.");
      return;
    }
    if (!password) {
      Alert.alert("Password required", "Please enter your password.");
      return;
    }
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      Alert.alert("Login failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={{ flex: 1, backgroundColor: theme.bg, padding: 20, justifyContent: "center" }}>
        <Text style={{ color: theme.text, fontSize: 34, fontWeight: "900" }}>SkyRift</Text>
        <Text style={{ color: theme.muted, marginTop: 8, marginBottom: 24 }}>
          Space-weather radar meets nightly quests.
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

        <Text style={{ color: theme.muted, marginBottom: 6 }}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          placeholder="Enter your password"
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

        <PrimaryButton title="Login" onPress={onLogin} disabled={!email || !password} />

        <Pressable onPress={() => navigation.navigate("Register")} style={{ marginTop: 16 }}>
          <Text style={{ color: theme.muted }}>
            New here? <Text style={{ color: theme.text, fontWeight: "800" }}>Create an account</Text>
          </Text>
        </Pressable>
      </View>
    </TouchableWithoutFeedback>
  );
}
