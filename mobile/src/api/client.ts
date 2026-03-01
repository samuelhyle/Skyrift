import axios from "axios";

const baseURL =
  process.env.EXPO_PUBLIC_API_BASE ||
  // iOS simulator can reach localhost; physical devices need LAN IP
  "http://localhost:8000";

export const api = axios.create({
  baseURL,
  timeout: 15_000,
});

// Retry once on network errors (not on 4xx/5xx — those are intentional)
api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  if (
    !config._retried &&
    !error.response &&
    error.code !== "ECONNABORTED" &&
    config.method === "get"
  ) {
    config._retried = true;
    await new Promise((r) => setTimeout(r, 1000));
    return api.request(config);
  }
  return Promise.reject(error);
});
