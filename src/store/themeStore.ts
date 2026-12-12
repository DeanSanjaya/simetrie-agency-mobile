import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Appearance } from "react-native";
import { DARK_COLORS, LIGHT_COLORS, type ThemeColors } from "../theme/colors";

const THEME_STORAGE_KEY = "agency_theme_mode";

interface ThemeStoreState {
  darkMode: boolean;
  isHydrated: boolean;
  hydrateTheme: () => Promise<void>;
  toggleDarkMode: () => Promise<void>;
  setDarkMode: (value: boolean) => Promise<void>;
}

export const useThemeStore = create<ThemeStoreState>((set, get) => ({
  darkMode: Appearance.getColorScheme() === "dark",
  isHydrated: false,

  hydrateTheme: async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        set({ darkMode: saved === "dark", isHydrated: true });
      } else {
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },

  toggleDarkMode: async () => {
    const next = !get().darkMode;
    set({ darkMode: next });
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // ignore storage error
    }
  },

  setDarkMode: async (value: boolean) => {
    set({ darkMode: value });
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, value ? "dark" : "light");
    } catch {
      // ignore storage error
    }
  },
}));

export function useTheme(): ThemeColors {
  const darkMode = useThemeStore((s) => s.darkMode);
  return darkMode ? DARK_COLORS : LIGHT_COLORS;
}
