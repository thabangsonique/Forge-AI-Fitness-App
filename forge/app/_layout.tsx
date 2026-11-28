import TourHost from "@/components/tour/TourHost";
import ToastUi from "@/components/ui/toast";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider } from "react-redux";
import "../global.css";
import { store } from "../store";

import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef } from "react";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function NotificationTapHandler() {
  const handledResponses = useRef(new Set<string>());

  useEffect(() => {
    let mounted = true;

    const handleResponse = async (
      response: Notifications.NotificationResponse
    ) => {
      const notification = response.notification;
      const responseKey = `${notification.request.identifier}:${response.actionIdentifier}`;

      // The listener and cold-start check can observe the same tap.
      if (handledResponses.current.has(responseKey)) return;
      handledResponses.current.add(responseKey);

      const draftId = notification.request.content.data?.draftId;
      const isValidDraftId =
        typeof draftId === "string" && UUID_PATTERN.test(draftId);

      try {
        if (mounted && isValidDraftId) {
          router.push({
            pathname: "/(app)/ai-coach/workout-draft/[draftId]",
            params: { draftId },
          });
        }
      } finally {
        await Notifications.clearLastNotificationResponseAsync();
      }
    };

    // Register the live tap listener first to avoid missing a tap during startup.
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        void handleResponse(response);
      }
    );

    // If a tap launched the app from a terminated state, handle it here.
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        void handleResponse(response);
      }
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return null;
}
export default function RootLayout() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <TourHost>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: "#0B0C0A",
              },
            }}
          >
            <Stack.Screen name="(public)" />
          </Stack>
        </TourHost>
        <NotificationTapHandler />
        <ToastUi />
      </GestureHandlerRootView>
    </Provider>
  );
}
