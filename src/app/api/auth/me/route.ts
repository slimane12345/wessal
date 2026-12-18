import { NextResponse } from "next/server";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  const settings = await getPlatformSettings();

  if (!user) {
    return NextResponse.json({ user: null, settings });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      city: user.city,
      avatarUrl: user.avatarUrl,
      companyName: user.companyName,
      isVerified: user.isVerified,
      walletBalance: user.walletBalance,
      escrowBalance: user.escrowBalance,
      bankName: user.bankName,
      rib: user.rib,
      creatorProfile: user.creatorProfile,
    },
    settings,
  });
}
