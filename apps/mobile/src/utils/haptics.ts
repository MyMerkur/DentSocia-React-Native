import ReactNativeHapticFeedback from "react-native-haptic-feedback";

// Hafif dokunsal geri bildirim (iOS "medium impact"). Desteklenmiyorsa sessizce yok sayılır.
export function lightHaptic() {
  try {
    ReactNativeHapticFeedback.trigger("impactMedium", { enableVibrateFallback: false, ignoreAndroidSystemSettings: false });
  } catch {
    // titreşim yoksa sorun değil
  }
}
