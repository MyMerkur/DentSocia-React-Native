import { Alert } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { useAuthStore } from "../../store/useAuthStore";
import { deleteAccount } from "../../services/profileApi";

export function confirmDeleteAccount() {
  Alert.alert(
    "Hesabını silmek istediğine emin misin?",
    "Bu işlem geri alınamaz. Profilin, iletişim bilgilerin ve fotoğrafın kalıcı olarak silinir.",
    [
      { text: "Vazgeç", style: "cancel" },
      {
        text: "Hesabımı Sil",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAccount();
            useAuthStore.getState().clearSession();
          } catch (error) {
            Alert.alert("Bir sorun oluştu", getApiErrorMessage(error, "Hesap silinemedi, lütfen tekrar deneyin"));
          }
        },
      },
    ],
  );
}
