import { create } from "zustand";
import type { UserProfile } from "../../services/profileApi";

// Ayarlar sayfaları (stack) arasında paylaşılan profil: bir sayfada güncellenen profil diğerlerine ve Profil ekranına yansır.
interface SettingsProfileState {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;
}

export const useSettingsProfileStore = create<SettingsProfileState>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
}));
