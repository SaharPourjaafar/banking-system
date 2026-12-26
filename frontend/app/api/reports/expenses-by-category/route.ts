import { NextRequest, NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.search;
  const result = await protectedBackendRequest(
    `/reports/expenses-by-category${query}`,
  );

  return NextResponse.json(result.data, { status: result.status });
}
