import { useEffect } from "react";
import { useUserPreferencesStore } from "@/store/user-preferences";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useUserPreferencesStore();

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      root.classList.remove("light", "dark", "feishu");

      // Feishu is a light/dark pair keyed off the system preference, so it
      // needs the resolved tone class on top of the palette class.
      if (theme === "system" || theme === "feishu") {
        root.classList.add(mediaQuery.matches ? "dark" : "light");
        if (theme === "feishu") {
          root.classList.add("feishu");
        }
      } else {
        root.classList.add(theme);
      }
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  return <>{children}</>;
}
