import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, Alert } from "react-native";
import * as Location from "expo-location";

import { api } from "../api/client";
import type { Feed } from "../api/types";
import { Card } from "../components/Card";
import { theme } from "../theme/theme";

function degDiff(target: number, heading: number) {
  const d = ((target - heading + 540) % 360) - 180;
  return d;
}

export default function ARCompassScreen() {
  const [heading, setHeading] = useState<number | null>(null);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let subHeading: Location.LocationSubscription | null = null;

    const start = async () => {
      try {
        setLoading(true);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Location needed", "Allow location to use the AR compass.");
          setLoading(false);
          return;
        }

        subHeading = await Location.watchHeadingAsync((h) => {
          // trueHeading is more accurate when available
          setHeading(h.trueHeading ?? h.magHeading);
        });

        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const res = await api.get<Feed>("/feed/tonight", {
          params: { lat: loc.coords.latitude, lon: loc.coords.longitude },
        });
        setFeed(res.data);
      } catch (e: any) {
        Alert.alert("Compass error", e?.response?.data?.detail ?? "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    start();
    return () => {
      subHeading?.remove();
    };
  }, []);

  const target = feed?.direction_deg ?? 0;
  const rotation = useMemo(() => {
    if (heading == null) return 0;
    return degDiff(target, heading);
  }, [heading, target]);

  if (loading && !feed) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
        <Text style={{ color: theme.muted, marginTop: 12 }}>Calibrating compass…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, padding: 16 }}>
      <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>AR Compass</Text>
      <Text style={{ color: theme.muted, marginTop: 6 }}>Turn until the arrow hits zero.</Text>

      <View style={{ alignItems: "center", marginTop: 18 }}>
        <View
          style={{
            width: 260,
            height: 260,
            borderRadius: 130,
            borderWidth: 2,
            borderColor: "rgba(255,255,255,0.12)",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "rgba(255,255,255,0.03)",
          }}
        >
          <View
            style={{
              width: 6,
              height: 110,
              borderRadius: 6,
              backgroundColor: theme.accent,
              transform: [{ rotate: `${rotation}deg` }],
            }}
          />
          <Text style={{ color: theme.text, fontWeight: "900", marginTop: 14 }}>
            Δ {Math.round(rotation)}°
          </Text>
          <Text style={{ color: theme.muted, marginTop: 4 }}>
            Heading: {heading == null ? "—" : `${Math.round(heading)}°`}
          </Text>
        </View>
      </View>

      <Card style={{ marginTop: 18 }}>
        <Text style={{ color: theme.text, fontWeight: "900" }}>Target</Text>
        <Text style={{ color: theme.muted, marginTop: 6 }}>
          Bearing: {feed?.direction_deg ?? "—"}° • Elevation: ~{feed?.elevation_deg ?? "—"}°
        </Text>
        <Text style={{ color: theme.text, marginTop: 12 }}>{feed?.summary ?? ""}</Text>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={{ color: theme.text, fontWeight: "900" }}>Next upgrade</Text>
        <Text style={{ color: theme.muted, marginTop: 6 }}>
          Replace the stub bearing/elevation with a real aurora oval projection and add a camera overlay for proof‑of‑view captures.
        </Text>
      </Card>
    </View>
  );
}
