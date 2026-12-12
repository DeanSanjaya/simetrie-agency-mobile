import axios, { AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";
import { API_BASE_URL } from "../utils/formatters";

export const TOKEN_STORAGE_KEY = "agency_auth_token";

let unauthorizedHandler: (() => Promise<void> | void) | null = null;
let isHandlingUnauthorized = false;

export function setUnauthorizedHandler(
  handler: (() => Promise<void> | void) | null,
) {
  unauthorizedHandler = handler;
}

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore delete error if key does not exist
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401 && !isHandlingUnauthorized) {
      const token = await getStoredToken();
      if (token && unauthorizedHandler) {
        isHandlingUnauthorized = true;
        try {
          await unauthorizedHandler();
        } finally {
          isHandlingUnauthorized = false;
        }
      }
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(
  err: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi.",
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; error?: string; errors?: Array<{ msg?: string }> }
      | undefined;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (Array.isArray(data?.errors) && data.errors[0]?.msg) {
      return data.errors[0].msg;
    }
    if (err.code === "ECONNABORTED") {
      return "Koneksi timeout. Periksa jaringan Anda.";
    }
    if (!err.response) {
      return "Tidak dapat terhubung ke server. Periksa koneksi internet atau alamat API.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
