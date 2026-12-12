import { create } from "zustand";
import { authApi } from "../api";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "../api/client";
import { queryClient } from "../api/queryClient";
import type { UserProfile } from "../types";

interface AuthStoreState {
  user: UserProfile | null;
  token: string | null;
  isHydrated: boolean;
  isLoading: boolean;
  hydrate: () => Promise<void>;
  login: (user: UserProfile, token: string) => Promise<void>;
  updateUser: (partial: Partial<UserProfile>) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>((set) => {
  const clearSession = async () => {
    await clearStoredToken();
    queryClient.clear();
    set({ user: null, token: null, isHydrated: true, isLoading: false });
  };

  setUnauthorizedHandler(clearSession);

  return {
    user: null,
    token: null,
    isHydrated: false,
    isLoading: false,

    hydrate: async () => {
      set({ isLoading: true });
      try {
        const token = await getStoredToken();
        if (!token) {
          set({ user: null, token: null, isHydrated: true, isLoading: false });
          return;
        }
        const user = await authApi.getMe();
        set({ user, token, isHydrated: true, isLoading: false });
      } catch {
        await clearSession();
      }
    },

    login: async (user, token) => {
      await setStoredToken(token);
      queryClient.clear();
      set({ user, token, isHydrated: true, isLoading: false });
    },

    updateUser: (partial) =>
      set((state) => ({
        user: state.user ? { ...state.user, ...partial } : state.user,
      })),

    logout: clearSession,
  };
});
