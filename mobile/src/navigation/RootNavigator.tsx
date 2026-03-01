import React from "react";
import { Text } from "react-native";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { useAuth } from "../store/auth";
import { theme } from "../theme/theme";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import TonightScreen from "../screens/TonightScreen";
import ARCompassScreen from "../screens/ARCompassScreen";
import QuestsScreen from "../screens/QuestsScreen";
import ProfileScreen from "../screens/ProfileScreen";
import CaptureScreen from "../screens/CaptureScreen";
import LeaderboardScreen from "../screens/LeaderboardScreen";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const TAB_ICONS: Record<string, string> = {
  Tonight: "\u2728",    // sparkles
  AR: "\u{1F9ED}",      // compass
  Capture: "\u{1F4F7}", // camera
  Quests: "\u{1F3AF}",  // target
  Ranks: "\u{1F3C6}",   // trophy
  Profile: "\u{1F464}", // person
};

function AppTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: theme.bg },
        headerTitleStyle: { color: theme.text },
        tabBarStyle: {
          backgroundColor: theme.bg,
          borderTopColor: "rgba(255,255,255,0.08)",
          paddingBottom: 4,
          height: 56,
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: "rgba(233,238,247,0.5)",
        tabBarIcon: ({ color }) => (
          <Text style={{ fontSize: 20, color }}>{TAB_ICONS[route.name] ?? "\u25CF"}</Text>
        ),
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      })}
    >
      <Tabs.Screen name="Tonight" component={TonightScreen} />
      <Tabs.Screen name="AR" component={ARCompassScreen} options={{ title: "Compass" }} />
      <Tabs.Screen name="Capture" component={CaptureScreen} />
      <Tabs.Screen name="Quests" component={QuestsScreen} />
      <Tabs.Screen name="Ranks" component={LeaderboardScreen} options={{ title: "Ranks" }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const token = useAuth((s) => s.token);

  return (
    <NavigationContainer
      theme={{
        ...DarkTheme,
        colors: { ...DarkTheme.colors, background: theme.bg, card: theme.bg, text: theme.text },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {token ? (
          <Stack.Screen name="App" component={AppTabs} />
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
