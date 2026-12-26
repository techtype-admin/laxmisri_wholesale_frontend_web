import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
} from "react";

export const ThemeContext = createContext();

const ACCENT_CLASSES = {
  gold: {
    name: "Royal Gold",
    primary: "bg-amber-600 hover:bg-amber-700 text-white",
    bg: "!bg-amber-50 dark:!bg-amber-950",
    bgSurface: "!bg-amber-100 dark:!bg-amber-900",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-500",
    ring: "focus:ring-amber-500",
    badge:
      "bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    gridLineColor: {
      light: "rgba(217, 119, 6, 0.12)",
      dark: "rgba(251, 191, 36, 0.14)",
    },
  },
  ruby: {
    name: "Bridal Ruby",
    primary: "bg-rose-700 hover:bg-rose-800 text-white",
    bg: "!bg-rose-50 dark:!bg-rose-950",
    bgSurface: "!bg-rose-100 dark:!bg-rose-900",
    text: "text-rose-700 dark:text-rose-400",
    border: "border-rose-600",
    ring: "focus:ring-rose-500",
    badge:
      "bg-rose-50 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
    gridLineColor: {
      light: "rgba(190, 18, 60, 0.12)",
      dark: "rgba(251, 113, 133, 0.14)",
    },
  },
  emerald: {
    name: "Kundan Emerald",
    primary: "bg-emerald-700 hover:bg-emerald-800 text-white",
    bg: "!bg-emerald-50 dark:!bg-emerald-950",
    bgSurface: "!bg-emerald-100 dark:!bg-emerald-900",
    text: "text-emerald-700 dark:text-emerald-400",
    border: "border-emerald-600",
    ring: "focus:ring-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    gridLineColor: {
      light: "rgba(4, 120, 87, 0.12)",
      dark: "rgba(52, 211, 153, 0.14)",
    },
  },
  sapphire: {
    name: "Royal Sapphire",
    primary: "bg-indigo-700 hover:bg-indigo-800 text-white",
    bg: "!bg-indigo-50 dark:!bg-indigo-950",
    bgSurface: "!bg-indigo-100 dark:!bg-indigo-900",
    text: "text-indigo-700 dark:text-indigo-400",
    border: "border-indigo-600",
    ring: "focus:ring-indigo-500",
    badge:
      "bg-indigo-50 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    gridLineColor: {
      light: "rgba(67, 56, 202, 0.12)",
      dark: "rgba(129, 140, 248, 0.14)",
    },
  },
};

const VALID_ACCENTS = Object.keys(ACCENT_CLASSES);
const DEFAULT_ACCENT = "gold";

const getStoredAccent = () => {
  const saved = localStorage.getItem("laxmisri_accent");
  return VALID_ACCENTS.includes(saved) ? saved : DEFAULT_ACCENT;
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("laxmisri_theme") || "light"
  );
  const [accent, setAccentState] = useState(getStoredAccent);

  const setAccent = (nextAccent) => {
    const resolved =
      typeof nextAccent === "function" ? nextAccent(accent) : nextAccent;
    if (VALID_ACCENTS.includes(resolved)) {
      setAccentState(resolved);
    }
  };

  useEffect(() => {
    localStorage.setItem("laxmisri_theme", theme);
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    const safeAccent = VALID_ACCENTS.includes(accent) ? accent : DEFAULT_ACCENT;
    localStorage.setItem("laxmisri_accent", safeAccent);
    document.documentElement.setAttribute("data-accent", safeAccent);
  }, [accent]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const value = useMemo(() => {
    const activeAccentObj =
      ACCENT_CLASSES[accent] || ACCENT_CLASSES[DEFAULT_ACCENT];
    const gridLineColor =
      theme === "dark"
        ? activeAccentObj.gridLineColor.dark
        : activeAccentObj.gridLineColor.light;

    return {
      theme,
      toggleTheme,
      accent,
      setAccent,
      accentClasses: ACCENT_CLASSES,
      currentAccent: {
        ...activeAccentObj,
        gridLineColor,
      },
      gridLineColor,
    };
  }, [theme, accent]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
};