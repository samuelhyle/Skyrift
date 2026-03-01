import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, RefreshControl, Alert } from "react-native";

import { api } from "../api/client";
import type { Quest } from "../api/types";
import { Card } from "../components/Card";
import { theme } from "../theme/theme";

export default function QuestsScreen() {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get<Quest[]>("/quests/today");
      setQuests(res.data);
    } catch (e: any) {
      Alert.alert("Failed to load quests", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>Daily Quests</Text>
      <Text style={{ color: theme.muted, marginTop: 6 }}>Complete any quest to build your streak (V2).</Text>

      {quests.length === 0 ? (
        <Text style={{ color: theme.muted, marginTop: 16 }}>No quests yet. Pull to refresh.</Text>
      ) : (
        quests.map((q) => (
          <Card key={q.id} style={{ marginTop: 14 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: "900" }}>{q.title}</Text>
            <Text style={{ color: theme.muted, marginTop: 8 }}>{q.description}</Text>
            <Text style={{ color: theme.text, marginTop: 10, fontWeight: "800" }}>{q.points} pts</Text>
          </Card>
        ))
      )}

      <Card style={{ marginTop: 16 }}>
        <Text style={{ color: theme.text, fontWeight: "900" }}>Next upgrade</Text>
        <Text style={{ color: theme.muted, marginTop: 6 }}>
          Add “proof-of-view” capture mode: camera + basic AI scoring + verified quest completions.
        </Text>
      </Card>
    </ScrollView>
  );
}
