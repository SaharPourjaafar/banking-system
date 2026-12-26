export async function backendRequest(
  path: string,
  init: RequestInit = {},
  accessToken?: string,
) {
  const baseUrl = process.env.BACKEND_API_URL;

  if (!baseUrl) {
    return {
      status: 500,
      data: { message: "Backend API URL is not configured." },
    };
  }

  const headers = new Headers(init.headers);

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });

    const responseText = await response.text();
    let data: unknown = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = { message: responseText };
      }
    }

    return {
      status: response.status,
      data,
    };
  } catch {
    return {
      status: 502,
      data: { message: "Unable to connect to the backend server." },
    };
  }
}
