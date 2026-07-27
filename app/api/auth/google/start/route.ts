import { NextResponse } from "next/server";
import { buildSocialLoginUrl } from "@/lib/loginradius";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const callbackUrl = `${origin}/auth/google/callback`;
  return NextResponse.json({ url: buildSocialLoginUrl("google", callbackUrl) });
}
