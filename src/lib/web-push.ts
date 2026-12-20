import * as webpush from "web-push";
import { prisma } from "@/lib/prisma";

function getVapidConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || "";
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:eleganccom71@gmail.com";
  return { publicKey, privateKey, subject };
}

export function isWebPushConfigured(): boolean {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
}

export function getVapidPublicKey(): string | null {
  const { publicKey, privateKey } = getVapidConfig();
  return publicKey && privateKey ? publicKey : null;
}

export async function sendWebPushToUser(
  userId: string,
  payload: { title: string; body: string; url?: string }
): Promise<void> {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return;

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);

    const subs = await prisma.pushSubscription.findMany({
      where: { userId },
    });
    if (subs.length === 0) return;

    const jsonPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/dashboard",
    });

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            jsonPayload,
            { TTL: 60 * 60 * 12 }
          );
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          // Clean up expired or unsubscribed endpoints automatically
          if (statusCode === 404 || statusCode === 410) {
            await prisma.pushSubscription
              .delete({ where: { id: sub.id } })
              .catch(() => {});
          }
        }
      })
    );
  } catch (err) {
    console.warn("Web Push dispatch warning:", err);
  }
}
