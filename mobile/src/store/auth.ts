import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { api } from "../api/client";

const TOKEN_KEY = "skyrift_token";
const EMAIL_KEY = "skyrift_email";

type AuthState = {
  token: string | null;
  email: string | null;
  ready: boolean;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
};

export const useAuth = create<AuthState>((set, get) => ({
  token: null,
  email: null,
  ready: false,

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const email = await SecureStore.getItemAsync(EMAIL_KEY);
      set({ token: token || null, email: email || null, ready: true });
    } catch {
      set({ ready: true });
    }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(EMAIL_KEY);
    set({ token: null, email: null });
  },

  register: async (email, password) => {
    const res = await api.post("/auth/register", { email, password });
    const token = res.data.access_token as string;
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(EMAIL_KEY, email);
    set({ token, email });
  },

  login: async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const token = res.data.access_token as string;
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(EMAIL_KEY, email);
    set({ token, email });
  },
}));

// Attach token automatically to all requests
api.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401 responses
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401 && useAuth.getState().token) {
      await useAuth.getState().logout();
    }
    return Promise.reject(error);
  }
);
