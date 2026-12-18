import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

const VALID_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const VALID_PRIORITIES = ["LOW", "NORMAL", "HIGH"];
const SAFE_ATTACHMENT_REGEX = /^[0-9a-zA-Z_-]+\.(jpg|png|webp|pdf|mp4|mov|webm)$/;

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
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
            walletBalance: true,
          },
        },
        messages: {
          include: {
            sender: {
              select: { id: true, name: true, role: true, companyName: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }
    if (user.role !== "ADMIN" && ticket.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ ticket });
  } catch (err) {
    console.error("GET support ticket detail error:", err);
    return NextResponse.json({ error: "Failed to load ticket" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true, userId: true, subject: true, status: true },
    });

    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    if (user.role !== "ADMIN" && ticket.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const attachmentPath =
      typeof body.attachmentPath === "string" && SAFE_ATTACHMENT_REGEX.test(body.attachmentPath)
        ? body.attachmentPath
        : null;
    const attachmentName =
      attachmentPath && typeof body.attachmentName === "string"
        ? body.attachmentName.trim().slice(0, 140)
        : null;

    if (!content && !attachmentPath) {
      return NextResponse.json({ error: "Reply content or attachment is required" }, { status: 400 });
    }
    if (content.length > 3000) {
      return NextResponse.json({ error: "Message is too long" }, { status: 400 });
    }

    const isAdmin = user.role === "ADMIN";
    const nextStatus = isAdmin
      ? ticket.status === "OPEN"
        ? "IN_PROGRESS"
        : ticket.status
      : ticket.status === "RESOLVED" || ticket.status === "CLOSED"
      ? "OPEN"
      : ticket.status;

    const [message] = await prisma.$transaction([
      prisma.supportMessage.create({
        data: {
          ticketId: id,
          senderId: user.id,
          content: content || (attachmentName ? `[${attachmentName}]` : "[Attachment]"),
          attachmentPath,
          attachmentName,
          isAdmin,
        },
        include: {
          sender: { select: { id: true, name: true, role: true, companyName: true } },
        },
      }),
      prisma.supportTicket.update({
        where: { id },
        data: { status: nextStatus, updatedAt: new Date() },
      }),
    ]);

    if (isAdmin && ticket.userId !== user.id) {
      await createNotification({
        userId: ticket.userId,
        type: "MESSAGE",
        titleAr: `رد من دعم وصال حول "${ticket.subject}"`,
        titleFr: `Réponse du support Wessal sur "${ticket.subject}"`,
        bodyAr: content.slice(0, 100),
        bodyFr: content.slice(0, 100),
        link: "/dashboard",
      });
    } else if (!isAdmin) {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
      });
      await Promise.all(
        admins.map((admin) =>
          createNotification({
            userId: admin.id,
            type: "MESSAGE",
            titleAr: `رد جديد على التذكرة: ${ticket.subject}`,
            titleFr: `Nouvelle réponse sur le ticket : ${ticket.subject}`,
            bodyAr: `${user.companyName || user.name}: ${content.slice(0, 90)}`,
            bodyFr: `${user.companyName || user.name} : ${content.slice(0, 90)}`,
            link: "/admin/support",
          })
        )
      );
    }

    return NextResponse.json({ message, status: nextStatus }, { status: 201 });
  } catch (err) {
    console.error("POST support reply error:", err);
    return NextResponse.json({ error: "Failed to send reply" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

    const isAdmin = user.role === "ADMIN";
    if (!isAdmin && ticket.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const data: { status?: string; priority?: string } = {};

    if (typeof body.status === "string" && VALID_STATUSES.includes(body.status)) {
      if (!isAdmin && body.status !== "CLOSED") {
        return NextResponse.json({ error: "Only admin can set this status" }, { status: 403 });
      }
      data.status = body.status;
    }

    if (isAdmin && typeof body.priority === "string" && VALID_PRIORITIES.includes(body.priority)) {
      data.priority = body.priority;
    }

    const updated = await prisma.supportTicket.update({
      where: { id },
      data,
    });

    if (isAdmin && data.status === "RESOLVED" && ticket.userId !== user.id) {
      await createNotification({
        userId: ticket.userId,
        type: "SYSTEM",
        titleAr: `تم حل تذكرة الدعم: ${ticket.subject}`,
        titleFr: `Ticket support résolu : ${ticket.subject}`,
        bodyAr: "قام فريق دعم وصال بإغلاق/حل تذكرتك. يمكنك الرد في أي وقت إذا احتجت مساعدة إضافية.",
        bodyFr: "L'équipe Wessal a marqué votre ticket comme résolu. Vous pouvez répondre si besoin.",
        link: "/dashboard",
      });
    }

    return NextResponse.json({ ticket: updated });
  } catch (err) {
    console.error("PATCH support ticket error:", err);
    return NextResponse.json({ error: "Failed to update ticket" }, { status: 500 });
  }
}
