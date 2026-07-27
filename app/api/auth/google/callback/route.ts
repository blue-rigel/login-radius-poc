import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, getProfileByAccessToken } from "@/lib/loginradius";

export async function POST(request: Request) {
  const { token } = await request.json().catch(() => ({ token: undefined }));

  if (!token || typeof token !== "string") {
    return NextResponse.json({ message: "Missing token." }, { status: 400 });
  }

  try {
    await getProfileByAccessToken(token);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Google sign-in failed." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
