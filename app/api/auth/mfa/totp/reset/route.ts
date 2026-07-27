import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, resetTotpAuthenticator } from "@/lib/loginradius";

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Not authenticated." }, { status: 401 });
  }

  try {
    await resetTotpAuthenticator(accessToken);
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Failed to remove authenticator.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
