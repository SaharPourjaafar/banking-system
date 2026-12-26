import { NextResponse } from "next/server";
import { protectedBackendRequest } from "@/lib/server/protected-backend";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getValidBudgetId(context: RouteContext) {
  const { id } = await context.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return null;
  }

  return id;
}

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const id = await getValidBudgetId(context);

  if (!id) {
    return NextResponse.json(
      { message: "Invalid budget ID." },
      { status: 400 },
    );
  }

  const result = await protectedBackendRequest(`/budgets/${id}`);

  return NextResponse.json(result.data, {
    status: result.status,
  });
}

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  const id = await getValidBudgetId(context);

  if (!id) {
    return NextResponse.json(
      { message: "Invalid budget ID." },
      { status: 400 },
    );
  }

  try {
    const body = await request.json();

    const result = await protectedBackendRequest(`/budgets/${id}`, {
      method: "PATCH",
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

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  const id = await getValidBudgetId(context);

  if (!id) {
    return NextResponse.json(
      { message: "Invalid budget ID." },
      { status: 400 },
    );
  }

  const result = await protectedBackendRequest(`/budgets/${id}`, {
    method: "DELETE",
  });

  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  return NextResponse.json(result.data, {
    status: result.status,
  });
}
