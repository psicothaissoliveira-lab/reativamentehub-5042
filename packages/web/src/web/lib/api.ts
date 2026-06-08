import { hc } from "hono/client";
import type { AppType } from "../../api";

export const api = hc<AppType>(window.location.origin, {
  fetch: (input, init) => {
    const token = localStorage.getItem("rm_bearer_token");
    return fetch(input, {
      ...init,
      headers: {
        ...init?.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  },
});
