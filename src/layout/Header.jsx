import { useState, useEffect, useRef, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import {
  Menu,
  X,
  UserCircle,
  Sun,
  Moon,
  LogOut,
  User,
  Settings,
} from "lucide-react";

const Header = ({ sidebarOpen, setSidebarOpen, onLogout }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const { theme, toggleTheme, currentAccent } = useContext(ThemeContext) || {};
  const { logout, user } = useAuth() || {};
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      logout?.();
      if (onLogout) {
        await onLogout();
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const headerBgClass = currentAccent?.primary
    ? currentAccent.primary.split(" ")[0]
    : "bg-amber-600";

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 dark:border-slate-800 ${headerBgClass} text-white px-4 transition-colors duration-200`}
    >
      {/* Left section: Sidebar toggle */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-md p-2 text-white hover:bg-black/10 transition cursor-pointer"
          aria-label="Toggle Sidebar"
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Center section: Search Bar placeholder */}
      <div className="flex-1 max-w-md mx-4 relative" />

      {/* Right section: Action Controls */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          className="rounded-md p-2 text-white hover:bg-black/10 transition cursor-pointer"
        >
          {theme === "dark" ? (
            <Sun size={20} className="text-amber-200" />
          ) : (
            <Moon size={20} />
          )}
        </button>

        {/* User Profile Dropdown Menu */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            className="rounded-md p-2 text-white hover:bg-black/10 transition flex items-center gap-1 cursor-pointer"
            aria-label="User Menu"
          >
            <UserCircle size={24} />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-gray-100 dark:border-slate-700">
                <p className="text-sm font-medium text-gray-800 dark:text-slate-100 truncate capitalize">
                  {user?.name || user?.email?.split("@")[0] || "User Account"}
                </p>
                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                  {user?.email || "user@example.com"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  navigate("/profile");
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition cursor-pointer text-left"
              >
                <User size={16} />
                Profile
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  navigate("/settings");
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition cursor-pointer text-left"
              >
                <Settings size={16} />
                Settings
              </button>

              <div className="border-t border-gray-100 dark:border-slate-700 my-1" />

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer text-left"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;