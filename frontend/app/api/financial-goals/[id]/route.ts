import { NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return NextResponse.json(
      { message: "Invalid financial goal ID." },
      { status: 400 },
    );
  }

  const result = await protectedBackendRequest(`/financial-goals/${id}`);

  return NextResponse.json(result.data, { status: result.status });
}

export async function PATCH(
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

  const result = await protectedBackendRequest(`/financial-goals/${id}`, {
    method: "PATCH",
    body,
  });

  return NextResponse.json(result.data, { status: result.status });
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return NextResponse.json(
      { message: "Invalid financial goal ID." },
      { status: 400 },
    );
  }

  const result = await protectedBackendRequest(`/financial-goals/${id}`, {
    method: "DELETE",
  });

  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  return NextResponse.json(result.data, { status: result.status });
}
