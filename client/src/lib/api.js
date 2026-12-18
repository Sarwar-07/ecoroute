const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function parseResponseBody(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  try {
    const text = await response.text();
    return text ? { message: text } : null;
  } catch {
    return null;
  }
}

function isBinaryOrFormBody(body) {
  return (
    typeof FormData !== "undefined" && body instanceof FormData ||
    typeof Blob !== "undefined" && body instanceof Blob ||
    typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer ||
    typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams
  );
}

export async function apiFetch(path, options = {}) {
  const {
    auth = true,
    token: explicitToken,
    headers: customHeaders,
    body: rawBody,
    ...fetchOptions
  } = options;

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(customHeaders || {});

  let body = rawBody;
  if (
    body !== undefined &&
    body !== null &&
    typeof body === "object" &&
    !isBinaryOrFormBody(body)
  ) {
    body = JSON.stringify(body);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  if (auth !== false && !headers.has("Authorization")) {
    let bearerToken = explicitToken;

    if (!bearerToken) {
      const tokenRes = await fetch("/api/auth/token", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const tokenData = await parseResponseBody(tokenRes);
      if (!tokenRes.ok || !tokenData?.token) {
        const authErr = new Error(
          tokenData?.message || "Authentication required"
        );
        authErr.status = tokenRes.status || 401;
        authErr.data = tokenData;
        throw authErr;
      }

      bearerToken = tokenData.token;
    }

    headers.set("Authorization", `Bearer ${bearerToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...fetchOptions,
    headers,
    body,
  });

  const data = await parseResponseBody(response);

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export default apiFetch;
