import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyLoginTotpCode } from "@/lib/loginradius";

export async function POST(request: Request) {
  const { secondFactorAuthenticationToken, authenticatorCode } = await request
    .json()
    .catch(() => ({ secondFactorAuthenticationToken: undefined, authenticatorCode: undefined }));

  if (
    !secondFactorAuthenticationToken ||
    typeof secondFactorAuthenticationToken !== "string" ||
    !authenticatorCode ||
    typeof authenticatorCode !== "string"
  ) {
    return NextResponse.json(
      { message: "secondFactorAuthenticationToken and authenticatorCode are required." },
      { status: 400 },
    );
  }

  try {
    const data = await verifyLoginTotpCode(secondFactorAuthenticationToken, authenticatorCode);

    if (!data?.access_token) {
      return NextResponse.json({ message: "Verification failed." }, { status: 500 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(AUTH_COOKIE_NAME, data.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: data.expires_in ?? 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Verification failed." },
      { status: 400 },
    );
  }
}
