import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/loginradius";

export async function POST(request: Request) {
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.delete(AUTH_COOKIE_NAME);
  return response;
}
