import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  getActiveSessions,
  invalidateAccessToken,
} from "@/lib/loginradius";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    return NextResponse.json({ message: "Not authenticated." }, { status: 401 });
  }

  const { sessionToken } = await request.json().catch(() => ({ sessionToken: undefined }));

  if (!sessionToken || typeof sessionToken !== "string") {
    return NextResponse.json({ message: "sessionToken is required." }, { status: 400 });
  }

  try {
    const sessions = await getActiveSessions(accessToken);
    const ownsSession = sessions.some((session) => session.AccessToken === sessionToken);

    if (!ownsSession) {
      return NextResponse.json({ message: "Session not found." }, { status: 404 });
    }

    await invalidateAccessToken(sessionToken);
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Failed to revoke session.",
      },
      { status: 500 },
    );
  }

  const isCurrentSession = sessionToken === accessToken;
  const response = NextResponse.json({ ok: true, isCurrentSession });

  if (isCurrentSession) {
    response.cookies.delete(AUTH_COOKIE_NAME);
  }

  return response;
}
