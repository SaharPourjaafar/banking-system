import { NextRequest, NextResponse } from "next/server";
import { backendRequest } from "@/lib/server/backend";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const result = await backendRequest("/auth/forgot-password/request-otp", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return NextResponse.json(result.data, { status: result.status });
}
