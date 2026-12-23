import { createContext, useContext, type ReactNode } from "react";

// Ayarlar gibi gezinme (stack) sayfalarında, modal olarak yazılmış ekranlar (SettingsScaffold, ModalShell,
// SwipeBackModal) modal açmak yerine doğrudan sayfa olarak çizilir. Bu sayede iOS'un yerel "push" geçişi ve
// kenardan geri kaydırma kullanılır; sayfa içindeki iç içe modallar normal modal olarak çalışmaya devam eder.
const PageModeContext = createContext(false);

export function usePageMode() {
  return useContext(PageModeContext);
}

export function PageModeProvider({ children }: { children: ReactNode }) {
  return <PageModeContext.Provider value>{children}</PageModeContext.Provider>;
}

// Sayfanın içeriği için modu kapatır: iç içe modallar yeniden sayfa gibi davranmasın.
export function PageModeReset({ children }: { children: ReactNode }) {
  return <PageModeContext.Provider value={false}>{children}</PageModeContext.Provider>;
}
