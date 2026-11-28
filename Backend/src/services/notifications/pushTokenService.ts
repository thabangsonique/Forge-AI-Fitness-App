import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { pushTokens } from "../../db/schema";

export const registerUserPushToken = async (input: {
  userId: string;
  deviceId: string;
  token: string;
  platform: string;
}) => {
  //register token.

  await db
    .insert(pushTokens)
    .values({
      userId: input.userId,
      deviceId: input.deviceId,
      expoPushToken: input.token,
      platform: input.platform,
    })
    .onConflictDoUpdate({
      target: [pushTokens.userId, pushTokens.deviceId],
      set: {
        expoPushToken: input.token,
        platform: input.platform,
        updatedAt: new Date(),
      },
    });
};

export const deleteUserPushToken = async (userId: string, deviceId: string) => {
  await db
    .delete(pushTokens)
    .where(
      and(eq(pushTokens.userId, userId), eq(pushTokens.deviceId, deviceId))
    );
};
