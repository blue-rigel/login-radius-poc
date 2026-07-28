import { NextResponse } from "next/server";
import { buildHostedAuthUrl } from "@/lib/loginradius";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const returnUrl = `${origin}/api/auth/sso/callback`;
  return NextResponse.redirect(buildHostedAuthUrl(returnUrl));
}
