import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyTotpAuthenticatorCode } from "@/lib/loginradius";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Not authenticated." }, { status: 401 });
  }

  const { authenticatorCode } = await request
    .json()
    .catch(() => ({ authenticatorCode: undefined }));

  if (!authenticatorCode || typeof authenticatorCode !== "string") {
    return NextResponse.json(
      { message: "authenticatorCode is required." },
      { status: 400 },
    );
  }

  try {
    await verifyTotpAuthenticatorCode(accessToken, authenticatorCode);
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Failed to verify code.",
      },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}
