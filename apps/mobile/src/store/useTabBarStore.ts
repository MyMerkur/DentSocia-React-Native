import { create } from "zustand";

// Alt sekme çubuğunun görünürlüğü: Akış'ta aşağı kaydırınca gizlenir, yukarı kaydırınca geri gelir.
interface TabBarState {
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
}

export const useTabBarStore = create<TabBarState>((set) => ({
  hidden: false,
  setHidden: (hidden) => set((state) => (state.hidden === hidden ? state : { hidden })),
}));
