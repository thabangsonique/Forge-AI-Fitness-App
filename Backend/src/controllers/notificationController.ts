import { fromNodeHeaders } from "better-auth/node";
import { Request, Response } from "express";
import { auth } from "../lib/auth";
import {
  deleteUserPushToken,
  registerUserPushToken,
} from "../services/notifications/pushTokenService";

export const registerPushToken = async (req: Request, res: Response) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session?.user) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }

  const { deviceId, token, platform } = req.body ?? {};

  if (
    typeof deviceId !== "string" ||
    !deviceId.trim() ||
    typeof token !== "string" ||
    !/^Expo(nent)?PushToken\[.+\]$/.test(token) ||
    !["ios", "android"].includes(platform)
  ) {
    return res
      .status(400)
      .json({ success: false, error: "Invalid push token." });
  }

  //register user token in the tables.

  await registerUserPushToken({
    userId: session.user.id,
    deviceId,
    token,
    platform,
  });

  return res.status(200).json({ success: true });
};

export const unregisterPushToken = async (req: Request, res: Response) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session?.user) {
    return res.status(401).json({ success: false, error: "Unauthorized." });
  }

  const { deviceId } = req.body ?? {};

  await deleteUserPushToken(session.user.id, deviceId);

  return res.status(200).json({ success: true });
};
