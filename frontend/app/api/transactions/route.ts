import { NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

export async function GET() {
  const result = await protectedBackendRequest("/transactions");

  return NextResponse.json(result.data, {
    status: result.status,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = await protectedBackendRequest("/transactions", {
      method: "POST",
      body: JSON.stringify(body),
    });

    return NextResponse.json(result.data, {
      status: result.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Invalid request body." },
      { status: 400 },
    );
  }
}