import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, Alert, RefreshControl, ScrollView } from "react-native";
import * as Location from "expo-location";

import { api } from "../api/client";
import type { Feed } from "../api/types";
import { Card } from "../components/Card";
import { theme } from "../theme/theme";

function pct(x: number) {
  return Math.round(x * 100);
}

export default function TonightScreen() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location needed", "SkyRift needs location to generate your Tonight radar.");
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const res = await api.get<Feed>("/feed/tonight", {
        params: { lat: loc.coords.latitude, lon: loc.coords.longitude },
      });
      setFeed(res.data);
    } catch (e: any) {
      Alert.alert("Failed to load", e?.response?.data?.detail ?? "Unknown error");
    } finally {
      setLoading(false);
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

  if (loading && !feed) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
        <Text style={{ color: theme.muted, marginTop: 12 }}>Tuning the sky radar…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>Tonight</Text>
      <Text style={{ color: theme.muted, marginTop: 6 }}>Your live-ish SkyRift radar.</Text>

      {!feed ? (
        <Text style={{ color: theme.muted, marginTop: 16 }}>No data yet. Pull to refresh.</Text>
      ) : (
        <>
          <Card style={{ marginTop: 16 }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: "900" }}>
              Aurora Probability: {pct(feed.aurora_probability)}%
            </Text>
            <Text style={{ color: theme.muted, marginTop: 6 }}>
              Estimated Kp: {feed.kp_index} • Cloud cover: {pct(feed.cloud_cover)}%
            </Text>

            <View style={{ height: 12 }} />

            <Text style={{ color: theme.text, fontWeight: "800" }}>Best window</Text>
            <Text style={{ color: theme.muted, marginTop: 4 }}>
              {new Date(feed.best_window.start).toLocaleTimeString()} → {new Date(feed.best_window.end).toLocaleTimeString()}
            </Text>

            <View style={{ height: 12 }} />

            <Text style={{ color: theme.text, fontWeight: "800" }}>Look</Text>
            <Text style={{ color: theme.muted, marginTop: 4 }}>
              Bearing: {feed.direction_deg}° • Elevation: ~{feed.elevation_deg}°
            </Text>

            <View style={{ height: 12 }} />

            <Text style={{ color: theme.text }}>{feed.summary}</Text>
          </Card>

          <Card style={{ marginTop: 14 }}>
            <Text style={{ color: theme.text, fontWeight: "900" }}>Quick read</Text>
            <Text style={{ color: theme.muted, marginTop: 6 }}>
              This MVP uses a deterministic forecast generator so it works anywhere. When you wire in real feeds, this card becomes your real-time mission control.
            </Text>
          </Card>
        </>
      )}
    </ScrollView>
  );
}
