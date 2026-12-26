import { NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

export async function GET() {
  const result = await protectedBackendRequest("/financial-goals");

  return NextResponse.json(result.data, { status: result.status });
}
