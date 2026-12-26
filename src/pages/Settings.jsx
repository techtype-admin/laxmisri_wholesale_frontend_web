import { useTheme } from "../context/ThemeContext";
import { Palette, Sun, Moon } from "lucide-react";

const ACCENT_OPTIONS = [
  { name: "gold", label: "Royal Gold", colorClass: "bg-amber-600" },
  { name: "ruby", label: "Bridal Ruby", colorClass: "bg-rose-700" },
  { name: "emerald", label: "Kundan Emerald", colorClass: "bg-emerald-700" },
  { name: "sapphire", label: "Royal Sapphire", colorClass: "bg-indigo-700" },
];

const Settings = () => {
  const { theme, toggleTheme, accent, setAccent, currentAccent } =
    useTheme() || {};

  const accentBorder = currentAccent?.border || "border-amber-600";
  const accentText =
    currentAccent?.text || "text-amber-600 dark:text-amber-400";
  const accentBadge =
    currentAccent?.badge ||
    "bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";

  return (
    <div className="max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8 py-6">
      <div
        className={`border-l-4 ${accentBorder} bg-white dark:bg-slate-900 p-5 shadow-sm rounded-r-lg`}
      >
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your app appearance, theme preferences, and jewellery accents.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
        {/* Appearance Mode Section */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Appearance Mode
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Switch between light and dark workspace surfaces.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {theme === "dark" ? (
              <>
                <Sun size={16} className="text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon size={16} className="text-slate-700" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Accent Color Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Palette size={18} className={accentText} />
              Accent Color
            </h2>
            {currentAccent?.name && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${accentBadge}`}
              >
                {currentAccent.name}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Choose your preferred primary color theme across navigation and
            buttons.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {ACCENT_OPTIONS.map((item) => {
              const isSelected = accent === item.name;
              return (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => setAccent?.(item.name)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? `${accentBorder} bg-slate-50 dark:bg-slate-800 shadow-sm ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900`
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full ${item.colorClass} shrink-0`}
                  />
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;