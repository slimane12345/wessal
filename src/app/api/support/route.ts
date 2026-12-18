import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

const VALID_CATEGORIES = ["PAYMENT", "ORDER", "VERIFICATION", "TECHNICAL", "GENERAL"];
const VALID_PRIORITIES = ["LOW", "NORMAL", "HIGH"];
const SAFE_ATTACHMENT_REGEX = /^[0-9a-zA-Z_-]+\.(jpg|png|webp|pdf|mp4|mov|webm)$/;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const where = user.role === "ADMIN" ? {} : { userId: user.id };

    const tickets = await prisma.supportTicket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            companyName: true,
            phone: true,
            city: true,
            isVerified: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true, isAdmin: true, createdAt: true },
        },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ tickets });
  } catch (err) {
    console.error("GET support tickets error:", err);
    return NextResponse.json({ error: "Failed to load tickets" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`support-create:${user.id}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const category = VALID_CATEGORIES.includes(body.category) ? body.category : "GENERAL";
    const priority = VALID_PRIORITIES.includes(body.priority) ? body.priority : "NORMAL";
    const attachmentPath =
      typeof body.attachmentPath === "string" && SAFE_ATTACHMENT_REGEX.test(body.attachmentPath)
        ? body.attachmentPath
        : null;
    const attachmentName =
      attachmentPath && typeof body.attachmentName === "string"
        ? body.attachmentName.trim().slice(0, 140)
        : null;

    if (!subject || subject.length < 3) {
      return NextResponse.json({ error: "Subject is required (min 3 chars)" }, { status: 400 });
    }
    if ((!message || message.length < 5) && !attachmentPath) {
      return NextResponse.json({ error: "Message is required (min 5 chars)" }, { status: 400 });
    }
    if (subject.length > 200 || message.length > 3000) {
      return NextResponse.json({ error: "Subject or message is too long" }, { status: 400 });
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: user.id,
        subject,
        category,
        priority,
        status: "OPEN",
        messages: {
          create: {
            senderId: user.id,
            content: message || (attachmentName ? `[File: ${attachmentName}]` : "[Attachment]"),
            attachmentPath,
            attachmentName,
            isAdmin: user.role === "ADMIN",
          },
        },
      },
      include: {
        messages: true,
      },
    });

    if (user.role !== "ADMIN") {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
      });
      await Promise.all(
        admins.map((admin) =>
          createNotification({
            userId: admin.id,
            type: "SYSTEM",
            titleAr: `تذكرة دعم جديدة: ${subject}`,
            titleFr: `Nouveau ticket support : ${subject}`,
            bodyAr: `من ${user.companyName || user.name} (${user.role === "CREATOR" ? "مؤثر" : "براند"}): ${message.slice(0, 90)}`,
            bodyFr: `De ${user.companyName || user.name} (${user.role}) : ${message.slice(0, 90)}`,
            link: "/admin/support",
          })
        )
      );
    }

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST support ticket error:", err);
    return NextResponse.json({ error: "Failed to create support ticket" }, { status: 500 });
  }
}
