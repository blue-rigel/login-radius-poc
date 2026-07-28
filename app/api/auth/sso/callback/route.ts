import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, getProfileByAccessToken } from "@/lib/loginradius";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent("SSO sign-in failed.")}`);
  }

  try {
    await getProfileByAccessToken(token);
  } catch (error) {
    const message = error instanceof Error ? error.message : "SSO sign-in failed.";
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent(message)}`);
  }

  const response = NextResponse.redirect(`${origin}/profile`);
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
