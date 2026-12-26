import { NextRequest, NextResponse } from "next/server";
import { backendRequest } from "@/lib/server/backend";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const result = await backendRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (result.status < 200 || result.status >= 300) {
    return NextResponse.json(result.data, { status: result.status });
  }

  const data = result.data as {
    access_token?: string;
    user?: unknown;
  };

  if (!data.access_token) {
    return NextResponse.json(
      { message: "The backend did not return an access token." },
      { status: 502 },
    );
  }

  const response = NextResponse.json({ user: data.user });

  response.cookies.set("mintly_access_token", data.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });

  return response;
}
