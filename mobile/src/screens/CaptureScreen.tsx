import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";

import { api } from "../api/client";
import { PrimaryButton } from "../components/PrimaryButton";
import { theme } from "../theme/theme";

type ChallengeRes = { id: string; expires_at: string };

export default function CaptureScreen() {
  const camRef = useRef<CameraView>(null);
  const [perm, requestPerm] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ score: number; verified: boolean } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);

  const ready = useMemo(() => perm?.granted === true, [perm]);

  // Subscribe to heading so we can attach it to captures
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        sub = await Location.watchHeadingAsync((h) => {
          setHeading(h.trueHeading ?? h.magHeading);
        });
      }
    })();
    return () => { sub?.remove(); };
  }, []);

  const ensure = async () => {
    if (!perm) return;
    if (!perm.granted) {
      const r = await requestPerm();
      if (!r.granted) throw new Error("Camera permission required");
    }
    const loc = await Location.requestForegroundPermissionsAsync();
    if (loc.status !== "granted") throw new Error("Location permission required");
  };

  const shoot = async () => {
    try {
      setBusy(true);
      await ensure();

      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      let city = "";
      let country = "";
      try {
        const rev = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
        city = rev?.[0]?.city ?? "";
        country = rev?.[0]?.country ?? "";
      } catch {}

      const ch = await api.post<ChallengeRes>("/captures/challenge");
      if (!camRef.current) throw new Error("Camera not ready");

      const pic = await (camRef.current as any).takePictureAsync({ quality: 0.85, exif: true });
      const uri: string = pic?.uri;
      if (!uri) throw new Error("No photo captured");

      const iso = Number(pic?.exif?.ISOSpeedRatings ?? 0);
      const exposure = Number(pic?.exif?.ExposureTime ?? 0);

      const form = new FormData();
      form.append("file", {
        uri,
        name: "capture.jpg",
        type: "image/jpeg",
      } as any);
      form.append("challenge_id", ch.data.id);
      form.append("lat", String(lat));
      form.append("lon", String(lon));
      form.append("city", city);
      form.append("country", country);
      form.append("heading_deg", String(heading ?? 0));
      form.append("pitch_deg", "0");
      form.append("exposure_s", String(exposure));
      form.append("iso", String(iso));

      const res = await api.post("/captures/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const score = Number(res.data?.capture?.score ?? 0);
      const verified = Boolean(res.data?.capture?.verified ?? false);
      setLast({ score, verified });
    } catch (e: any) {
      Alert.alert("Capture failed", e?.response?.data?.detail ?? e?.message ?? "Unknown error");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, padding: 16, justifyContent: "center" }}>
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: "900" }}>Proof Capture</Text>
        <Text style={{ color: theme.muted, marginTop: 8 }}>
          Camera permission is required to capture verified aurora proof shots.
        </Text>
        <View style={{ height: 16 }} />
        <PrimaryButton title="Grant permission" onPress={() => requestPerm()} variant="secondary" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <CameraView ref={camRef} style={{ flex: 1 }} facing="back" />

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 32 }}>
        {last ? (
          <View
            style={{
              backgroundColor: last.verified ? "rgba(46,229,157,0.15)" : "rgba(255,211,106,0.15)",
              borderWidth: 1,
              borderColor: last.verified ? theme.ok : theme.warn,
              borderRadius: 14,
              padding: 12,
              marginBottom: 10,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ color: theme.text, fontWeight: "900", fontSize: 16 }}>
              +{last.score} pts
            </Text>
            <Text style={{ color: last.verified ? theme.ok : theme.warn, fontWeight: "800" }}>
              {last.verified ? "Verified" : "Unverified"}
            </Text>
          </View>
        ) : null}

        <View
          style={{
            backgroundColor: "rgba(11,15,26,0.88)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.12)",
            borderRadius: 18,
            padding: 14,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: "900" }}>Proof-of-View</Text>
            {heading != null ? (
              <Text style={{ color: theme.muted, fontSize: 12 }}>
                {Math.round(heading)}°
              </Text>
            ) : null}
          </View>
          <Text style={{ color: theme.muted, marginTop: 6, fontSize: 13 }}>
            Mints a challenge token, attaches geo + EXIF, and uploads for leaderboard points.
          </Text>

          <View style={{ height: 12 }} />
          <PrimaryButton
            title={busy ? "Uploading\u2026" : "Capture & Submit"}
            onPress={shoot}
            loading={busy}
          />
        </View>
      </View>
    </View>
  );
}
