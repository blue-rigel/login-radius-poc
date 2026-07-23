import { NextResponse } from "next/server";
import { getSott, loginRadiusRequest } from "@/lib/loginradius";

export async function POST(request: Request) {
  const { firstName, lastName, username, email, password } = await request.json();

  if (!username || !email || !password) {
    return NextResponse.json(
      { message: "Username, email, and password are required." },
      { status: 400 },
    );
  }

  try {
    const sott = await getSott();

    const { ok, status, data } = await loginRadiusRequest(
      "/identity/v2/auth/register",
      {
        method: "POST",
        query: { sott },
        body: JSON.stringify({
          Email: [{ Type: "Primary", Value: email }],
          Password: password,
          UserName: username,
          FirstName: firstName,
          LastName: lastName,
        }),
      },
    );

    if (!ok) {
      return NextResponse.json(
        { message: data?.Description || "Registration failed." },
        { status },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Registration failed." },
      { status: 500 },
    );
  }
}
