import { cookies } from "next/headers";
import { backendRequest } from "@/lib/server/backend";

export async function protectedBackendRequest(
  path: string,
  init: RequestInit = {},
) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("mintly_access_token")?.value;

  if (!accessToken) {
    return {
      status: 401,
      data: { message: "Authentication required." },
    };
  }

  return backendRequest(path, init, accessToken);
}
