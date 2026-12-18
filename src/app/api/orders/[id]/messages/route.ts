import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, brandId: true, creatorId: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isParticipant =
      user.role === "ADMIN" ||
      order.brandId === user.id ||
      order.creatorId === user.id;

    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Mark messages from the other party as read
    if (user.role !== "ADMIN") {
      await prisma.orderMessage.updateMany({
        where: {
          orderId,
          senderId: { not: user.id },
          isRead: false,
        },
        data: { isRead: true },
      });
    }

    const messages = await prisma.orderMessage.findMany({
      where: { orderId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            role: true,
            companyName: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("GET order messages error:", err);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, title: true, brandId: true, creatorId: true, status: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isParticipant =
      user.role === "ADMIN" ||
      order.brandId === user.id ||
      order.creatorId === user.id;

    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!content) {
      return NextResponse.json(
        { error: "Message content is required" },
        { status: 400 }
      );
    }

    if (content.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long (max 2000 characters)" },
        { status: 400 }
      );
    }

    const message = await prisma.orderMessage.create({
      data: {
        orderId,
        senderId: user.id,
        content,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            role: true,
            companyName: true,
          },
        },
      },
    });

    const recipientId =
      user.id === order.brandId ? order.creatorId : order.brandId;
    if (recipientId && recipientId !== user.id) {
      await createNotification({
        userId: recipientId,
        type: "MESSAGE",
        titleAr: `رسالة جديدة حول "${order.title}"`,
        titleFr: `Nouveau message sur "${order.title}"`,
        bodyAr: `${user.companyName || user.name}: ${content.slice(0, 90)}`,
        bodyFr: `${user.companyName || user.name} : ${content.slice(0, 90)}`,
        link: "/dashboard",
      });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("POST order message error:", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
