import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getVapidPublicKey, sendWebPushToUser } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function GET() {
  const publicKey = getVapidPublicKey();
  return NextResponse.json(
    { supported: Boolean(publicKey), publicKey },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
    const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh.trim() : "";
    const auth = typeof body?.keys?.auth === "string" ? body.keys.auth.trim() : "";

    if (!endpoint || !p256dh || !auth || !endpoint.startsWith("https://")) {
      return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 });
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: { userId: user.id, p256dh, auth },
      create: { userId: user.id, endpoint, p256dh, auth },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST push subscription error:", err);
    return NextResponse.json({ error: "Failed to save push subscription" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";

    if (endpoint) {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id, endpoint },
      });
    } else {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE push subscription error:", err);
    return NextResponse.json({ error: "Failed to remove push subscription" }, { status: 500 });
  }
}

export async function PUT() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await sendWebPushToUser(user.id, {
      title: "🔔 اختبار إشعارات وصال — WESSAL",
      body: "ممتاز! إشعارات الهاتف تعمل بنجاح وستصلك التنبيهات حتى عند إغلاق المنصة.",
      url: "/dashboard",
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT test push error:", err);
    return NextResponse.json({ error: "Failed to send test push" }, { status: 500 });
  }
}
