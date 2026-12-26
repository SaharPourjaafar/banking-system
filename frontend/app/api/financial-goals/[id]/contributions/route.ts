import { NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return NextResponse.json(
      { message: "Invalid financial goal ID." },
      { status: 400 },
    );
  }

  const body = await request.text();

  const result = await protectedBackendRequest(
    `/financial-goals/${id}/contributions`,
    {
      method: "POST",
      body,
    },
  );

  return NextResponse.json(result.data, {
    status: result.status,
  });
}
