import { eq } from "drizzle-orm";
import { db } from "../../db";
import { pushTokens } from "../../db/schema";

const EXPO_SEND_URL = "https://exp.host/--/api/v2/push/send";

type ExpoTicket = {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
};

//sending from backend to expo.
export const sendWorkoutReadyPush = async (userId: string, draftId: string) => {
  //Find all the devices that belong to this user so that we send the notification to.
  const devices = await db.query.pushTokens.findMany({
    where: eq(pushTokens.userId, userId),
  });

  if (devices.length === 0) return;

  const messages = devices.map((device) => ({
    to: device.expoPushToken,
    title: "Your workout is ready!",
    body: "Your AI-generated workout is ready. Tap to review your new workout.",
    data: {
      type: "workout-draft-ready",
      draftId,
    },
    channelId: "workout-ready",
    sound: "default",
  }));

  const response = await fetch(EXPO_SEND_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });

  if (!response.ok) {
    throw new Error(`Expo Push Service returned HTTP ${response.status}`);
  }

  const result = (await response.json()) as { data: ExpoTicket[] };
  const tickets = Array.isArray(result.data) ? result.data : [];

  for (let index = 0; index < tickets.length; index++) {
    const ticket = tickets[index];

    if (
      ticket.status === "error" &&
      ticket.details?.error === "DeviceNotRegistered"
    ) {
      await db
        .delete(pushTokens)
        .where(eq(pushTokens.expoPushToken, devices[index].expoPushToken));
    }

    if (ticket.status === "error") {
      console.warn("[Push] Expo rejected a notification:", ticket.message);
    }
  }
};
