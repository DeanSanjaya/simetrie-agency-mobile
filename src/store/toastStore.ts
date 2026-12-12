import { create } from "zustand";

export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastStoreState {
  toast: ToastItem | null;
  showToast: (message: string, type?: ToastType) => void;
  hideToast: () => void;
}

let nextId = 1;

export const useToastStore = create<ToastStoreState>((set) => ({
  toast: null,
  showToast: (message, type = "success") => {
    const id = nextId++;
    set({ toast: { id, message, type } });
  },
  hideToast: () => set({ toast: null }),
}));
