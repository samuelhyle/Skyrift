import React, { useEffect, useState } from "react";
import { View, Text, Alert, TextInput, ScrollView, KeyboardAvoidingView, Platform } from "react-native";

import { api } from "../api/client";
import type { UserProfile, Squad } from "../api/types";
import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAuth } from "../store/auth";
import { theme } from "../theme/theme";

export default function ProfileScreen() {
  const logout = useAuth((s) => s.logout);
  const [me, setMe] = useState<UserProfile | null>(null);
  const [squad, setSquad] = useState<Squad | null>(null);
  const [nameEdit, setNameEdit] = useState("");
  const [cityEdit, setCityEdit] = useState("");
  const [countryEdit, setCountryEdit] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [newSquadName, setNewSquadName] = useState("");

  const load = async () => {
    try {
      const res = await api.get<UserProfile>("/users/me");
      setMe(res.data);
      setNameEdit(res.data.display_name ?? "");
      setCityEdit(res.data.city ?? "");
      setCountryEdit(res.data.country ?? "");
      const s = await api.get<Squad | null>("/squads/me");
      setSquad(s.data ?? null);
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  const saveProfile = async () => {
    try {
      const res = await api.patch<UserProfile>("/users/me", {
        display_name: nameEdit,
        city: cityEdit,
        country: countryEdit,
      });
      setMe(res.data);
      Alert.alert("Saved", "Profile updated.");
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  const createSquad = async () => {
    try {
      const res = await api.post<Squad>("/squads", { name: newSquadName });
      setSquad(res.data);
      setNewSquadName("");
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  const joinSquad = async () => {
    try {
      const res = await api.post<Squad>("/squads/join", { join_code: joinCode });
      setSquad(res.data);
      setJoinCode("");
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  const leaveSquad = async () => {
    try {
      await api.post("/squads/leave");
      setSquad(null);
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.bg }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>Profile</Text>
        <Text style={{ color: theme.muted, marginTop: 6 }}>Your SkyRift identity.</Text>

        <Card style={{ marginTop: 16 }}>
          <Text style={{ color: theme.text, fontWeight: "900" }}>Account</Text>
          <Text style={{ color: theme.muted, marginTop: 8 }}>Email: {me?.email ?? "\u2014"}</Text>
          <Text style={{ color: theme.muted, marginTop: 4 }}>User ID: {me?.id ?? "\u2014"}</Text>
        </Card>

        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: theme.text, fontWeight: "900" }}>Profile (for leaderboards)</Text>
          <TextInput
            value={nameEdit}
            onChangeText={setNameEdit}
            placeholder="Display name"
            placeholderTextColor="rgba(233,238,247,0.45)"
            style={{ marginTop: 10, color: theme.text, padding: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)" }}
          />
          <TextInput
            value={cityEdit}
            onChangeText={setCityEdit}
            placeholder="City (e.g., Helsinki)"
            placeholderTextColor="rgba(233,238,247,0.45)"
            style={{ marginTop: 10, color: theme.text, padding: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)" }}
          />
          <TextInput
            value={countryEdit}
            onChangeText={setCountryEdit}
            placeholder="Country"
            placeholderTextColor="rgba(233,238,247,0.45)"
            style={{ marginTop: 10, color: theme.text, padding: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)" }}
          />
          <View style={{ height: 10 }} />
          <PrimaryButton title="Save profile" onPress={saveProfile} />
        </Card>

        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: theme.text, fontWeight: "900" }}>Squad</Text>
          {squad ? (
            <>
              <Text style={{ color: theme.muted, marginTop: 8 }}>You're in: {squad.name}</Text>
              <Text style={{ color: theme.muted, marginTop: 4 }}>Join code: {squad.join_code}</Text>
              <View style={{ height: 10 }} />
              <PrimaryButton title="Leave squad" onPress={leaveSquad} />
            </>
          ) : (
            <>
              <Text style={{ color: theme.muted, marginTop: 8 }}>
                Create a squad, or join one with a code. Squad points aggregate on the leaderboard.
              </Text>
              <TextInput
                value={newSquadName}
                onChangeText={setNewSquadName}
                placeholder="New squad name"
                placeholderTextColor="rgba(233,238,247,0.45)"
                style={{ marginTop: 10, color: theme.text, padding: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)" }}
              />
              <View style={{ height: 10 }} />
              <PrimaryButton title="Create squad" onPress={createSquad} disabled={!newSquadName.trim()} />
              <TextInput
                value={joinCode}
                onChangeText={setJoinCode}
                placeholder="Join code"
                placeholderTextColor="rgba(233,238,247,0.45)"
                autoCapitalize="characters"
                style={{ marginTop: 10, color: theme.text, padding: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.06)" }}
              />
              <View style={{ height: 10 }} />
              <PrimaryButton title="Join squad" onPress={joinSquad} disabled={!joinCode.trim()} />
            </>
          )}
        </Card>

        <View style={{ height: 24 }} />
        <PrimaryButton title="Logout" onPress={logout} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
