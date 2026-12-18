import { prisma } from "@/lib/prisma";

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
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
