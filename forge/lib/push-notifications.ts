import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { authClient } from "./auth-client";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3001";
const DEVICE_ID_KEY = "forge.push.deviceId";

async function getDeviceId() {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);

  if (!id) {
    id = Crypto.randomUUID();
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }

  return id;
}

export const enableWorkoutPushNotification = async () => {
  //if on simulator.
  if (!Device.isDevice) {
    return { enabled: false as const, reason: "physical_device_required" };
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("workout-ready", {
      name: "Workout updates",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getPermissionsAsync();

  const permission =
    current.status === "granted"
      ? current
      : await Notifications.requestPermissionsAsync();

  if (permission.status !== "granted") {
    return { enabled: false as const, reason: "permission_denied" };
  }

  //ID for our app to be registered so that Expo knows which project these notifications belong to.
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    return { enabled: false as const, reason: "missing_project_id" };
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data; //user phone address.

  //check if user logged in.
  const session = await authClient.getSession();
  const authToken = session.data?.session?.token;

  if (!authToken) {
    return { enabled: false as const, reason: "not_authenticated" };
  }

  const deviceId = await getDeviceId();

  //register push notification with backend.
  const response = await fetch(`${API_URL}/api/notifications/push-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      deviceId,
      token,
      platform: Platform.OS,
    }),
  });

  if (!response.ok) {
    throw new Error(`Push token registration failed: ${response.status}`);
  }

  await AsyncStorage.setItem("forge.push.enabled", "true");

  return { enabled: true as const, token, deviceId };
};
