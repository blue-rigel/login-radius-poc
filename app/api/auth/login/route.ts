import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, loginRadiusRequest } from "@/lib/loginradius";

export async function POST(request: Request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json(
      { message: "Email and password are required." },
      { status: 400 },
    );
  }

  try {
    const { ok, status, data } = await loginRadiusRequest(
      "/identity/v2/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );

    if (!ok) {
      return NextResponse.json(
        { message: data?.Description || "Login failed." },
        { status },
      );
    }

    if (data?.SecondFactorAuthentication?.SecondFactorAuthenticationToken) {
      return NextResponse.json({
        secondFactorRequired: true,
        secondFactorAuthenticationToken:
          data.SecondFactorAuthentication.SecondFactorAuthenticationToken,
      });
    }

    if (!data?.access_token) {
      return NextResponse.json(
        { message: "Login failed." },
        { status: 500 },
      );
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
      { message: error instanceof Error ? error.message : "Login failed." },
      { status: 500 },
    );
  }
}
