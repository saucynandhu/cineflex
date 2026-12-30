import { create } from 'zustand';

interface ToastState {
  id: number;
  message: string | null;
  onUndo?: () => void;
  show: (message: string, onUndo?: () => void) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  id: 0,
  message: null,
  show: (message, onUndo) => set((state) => ({ id: state.id + 1, message, onUndo })),
  dismiss: () => set({ message: null, onUndo: undefined }),
}));
