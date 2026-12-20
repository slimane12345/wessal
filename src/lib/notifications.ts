import { prisma } from "@/lib/prisma";
import { sendWebPushToUser } from "@/lib/web-push";

export interface CreateNotificationInput {
  userId: string;
  type: "ORDER" | "MESSAGE" | "WALLET" | "CAMPAIGN" | "SYSTEM";
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  link?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        titleAr: input.titleAr,
        titleFr: input.titleFr,
        bodyAr: input.bodyAr,
        bodyFr: input.bodyFr,
        link: input.link || "/dashboard",
      },
    });

    // Fire-and-forget Web Push notification to user's subscribed phones/browsers
    sendWebPushToUser(input.userId, {
      title: input.titleAr,
      body: input.bodyAr,
      url: input.link || "/dashboard",
    }).catch(() => {});
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
