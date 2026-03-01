import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Alert, Pressable, ScrollView } from "react-native";

import { api } from "../api/client";
import type { Board } from "../api/types";
import { Card } from "../components/Card";
import { theme } from "../theme/theme";

export default function LeaderboardScreen() {
  const [scope, setScope] = useState<"city" | "squad" | "global">("city");
  const [board, setBoard] = useState<Board | null>(null);

  const endpoint = useMemo(() => {
    if (scope === "city") return "/leaderboards/city";
    if (scope === "squad") return "/leaderboards/squad";
    return "/leaderboards/global";
  }, [scope]);

  const load = async () => {
    try {
      const res = await api.get<Board>(endpoint);
      setBoard(res.data);
    } catch (e: any) {
      Alert.alert("Failed", e?.response?.data?.detail ?? "Unknown error");
    }
  };

  useEffect(() => {
    load();
  }, [endpoint]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, padding: 16 }}>
      <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>Leaderboards</Text>
      <Text style={{ color: theme.muted, marginTop: 6 }}>Daily points from verified captures.</Text>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        {([
          ["city", "City"],
          ["squad", "Squad"],
          ["global", "Global"],
        ] as const).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setScope(k)}
            style={{
              backgroundColor: scope === k ? theme.card : "rgba(255,255,255,0.06)",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.10)",
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 14,
            }}
          >
            <Text style={{ color: theme.text, fontWeight: "900" }}>{label}</Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={load}
          style={{
            backgroundColor: "rgba(255,255,255,0.06)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.10)",
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderRadius: 14,
          }}
        >
          <Text style={{ color: theme.text, fontWeight: "900" }}>Refresh</Text>
        </Pressable>
      </View>

      <Card style={{ marginTop: 12 }}>
        <Text style={{ color: theme.text, fontWeight: "900" }}>{board?.label ?? "—"}</Text>
        <Text style={{ color: theme.muted, marginTop: 4 }}>Day: {board?.day ?? "—"}</Text>
      </Card>

      <ScrollView style={{ marginTop: 12 }}>
        {(board?.rows ?? []).map((r) => (
          <Card key={r.user_id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ color: theme.text, fontWeight: "900", width: 34 }}>#{r.rank}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: "900" }}>{r.display_name}</Text>
                <Text style={{ color: theme.muted, marginTop: 2 }}>User {r.user_id}</Text>
              </View>
              <Text style={{ color: theme.text, fontWeight: "900", fontSize: 18 }}>{r.points}</Text>
            </View>
          </Card>
        ))}
        {board && board.rows.length === 0 ? (
          <Text style={{ color: theme.muted, marginTop: 12 }}>No scores yet — capture something 🔥</Text>
        ) : null}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}
