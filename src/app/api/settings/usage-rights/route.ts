import { NextResponse } from "next/server";
import { getUsageRightsConfigFromDb } from "@/lib/usage-rights";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getUsageRightsConfigFromDb();
  return NextResponse.json(
    { config },
    { headers: { "Cache-Control": "no-store" } }
  );
}
