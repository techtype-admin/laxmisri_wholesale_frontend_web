import { useContext, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import {
  LayoutDashboard,
  Gem,
  Store,
  Users,
  Settings,
  KeyRound,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";

const NAVIGATION_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Products", path: "/products", icon: Gem },
  { label: "Users", path: "/users", icon: Users },
];

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { accent } = useContext(ThemeContext) || {};
  const { user, token } = useAuth() || {};

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetStatus, setResetStatus] = useState(null);

  const handleLinkClick = () => {
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const isActive = (path) => location.pathname === path;

  const accentStyles = {
    gold: {
      bg: "bg-amber-600",
      text: "text-amber-400",
      activeBg: "bg-amber-950/60 text-amber-300",
      border: "border-amber-500",
      btn: "bg-amber-600 hover:bg-amber-500",
    },
    ruby: {
      bg: "bg-rose-700",
      text: "text-rose-400",
      activeBg: "bg-rose-950/60 text-rose-300",
      border: "border-rose-500",
      btn: "bg-rose-700 hover:bg-rose-600",
    },
    emerald: {
      bg: "bg-emerald-700",
      text: "text-emerald-400",
      activeBg: "bg-emerald-950/60 text-emerald-300",
      border: "border-emerald-500",
      btn: "bg-emerald-700 hover:bg-emerald-600",
    },
    sapphire: {
      bg: "bg-indigo-700",
      text: "text-indigo-400",
      activeBg: "bg-indigo-950/60 text-indigo-300",
      border: "border-indigo-500",
      btn: "bg-indigo-700 hover:bg-indigo-600",
    },
  };

  const currentStyle = accentStyles[accent] || accentStyles.gold;

  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ""}`.trim()
    : user?.name || "User";

  const userInitial = displayName.charAt(0) || "U";
  const workspaceSubtitle = "Laxmisri Art & Jewellery";

  const openResetModal = () => {
    setResetStatus(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setResetModalOpen(true);
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (resetLoading) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setResetStatus({
        type: "error",
        message: "All password fields are required.",
      });
      return;
    }

    if (newPassword.length < 6) {
      setResetStatus({
        type: "error",
        message: "New password must be at least 6 characters long.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetStatus({
        type: "error",
        message: "New password and confirm password do not match.",
      });
      return;
    }

    setResetLoading(true);
    setResetStatus(null);

    try {
      const activeToken =
        token ||
        localStorage.getItem("token") ||
        localStorage.getItem("authToken") ||
        localStorage.getItem("accessToken");

      const config = activeToken
        ? { headers: { Authorization: `Bearer ${activeToken}` } }
        : undefined;

      await API.put(
        "/auth/update-password",
        {
          userId: user?._id || user?.id,
          currentPassword,
          newPassword,
        },
        config
      );

      setResetStatus({
        type: "success",
        message: "Password reset successfully.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setResetStatus({
        type: "error",
        message:
          err?.response?.data?.message ||
          err?.message ||
          "Unable to reset password. Please try again.",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 w-screen h-screen bg-slate-950/60 backdrop-blur-md md:hidden transition-all"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-800 bg-gray-900 text-slate-100 shadow-lg transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5 bg-gray-900">
          <Link
            to="/home"
            onClick={handleLinkClick}
            className="flex items-center gap-3"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${currentStyle.text} font-bold shrink-0`}
            >
              <img
                src="/logo.png"
                alt="Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <h3
                className={`text-base font-bold tracking-wide truncate ${currentStyle.text}`}
              >
                Laxmisri <span className="text-white text-xs">Studio</span>
              </h3>
              <span className="text-[10px] text-slate-400 truncate font-semibold uppercase tracking-wider">
                {workspaceSubtitle}
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 mt-3 space-y-1">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Catalog Workspace
          </p>

          {NAVIGATION_ITEMS.map((item) => {
            const IconComponent = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={handleLinkClick}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition ${
                  active
                    ? `${currentStyle.activeBg} font-semibold border-l-2 ${currentStyle.border}`
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconComponent
                    size={16}
                    className={active ? currentStyle.text : "text-slate-400"}
                  />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-1">
          <Link
            to="/settings"
            onClick={handleLinkClick}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs transition ${
              isActive("/settings")
                ? `${currentStyle.text} font-semibold`
                : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
            }`}
          >
            <Settings size={16} />
            <span>Settings</span>
          </Link>

          <button
            type="button"
            onClick={openResetModal}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition cursor-pointer"
          >
            <KeyRound size={16} className={currentStyle.text} />
            <span>Reset Password</span>
          </button>

          <div className="mt-2 flex items-center gap-3 rounded-md bg-slate-800/50 border border-slate-800/80 p-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full ${currentStyle.bg} text-xs font-semibold text-white shrink-0 transition-colors`}
            >
              <p className="capitalize">{userInitial}</p>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-200 truncate capitalize">
                {user?.first_name || displayName}
              </p>
              {user?.email && (
                <p className="text-[10px] text-slate-400 truncate">
                  {user.email}
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      {resetModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reset Password"
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-gray-900 p-5 text-slate-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 border border-slate-700">
                  <KeyRound size={17} className={currentStyle.text} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Reset Password
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {user?.email || displayName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                aria-label="Close reset password modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
              {resetStatus && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                    resetStatus.type === "success"
                      ? "border-emerald-800 bg-emerald-950/50 text-emerald-300"
                      : "border-rose-800 bg-rose-950/50 text-rose-300"
                  }`}
                >
                  {resetStatus.type === "success" ? (
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  )}
                  <span>{resetStatus.message}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="current-password"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="current-password"
                    type={showCurrentPwd ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 pl-3 pr-10 text-xs text-white placeholder:text-slate-500 focus:border-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showCurrentPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPwd ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 pl-3 pr-10 text-xs text-white placeholder:text-slate-500 focus:border-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1 block text-xs font-semibold text-slate-300"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type={showNewPwd ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 px-3 text-xs text-white placeholder:text-slate-500 focus:border-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className={`inline-flex items-center gap-1.5 rounded-xl ${currentStyle.btn} px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-60 cursor-pointer`}
                >
                  {resetLoading && <Loader2 size={14} className="animate-spin" />}
                  <span>{resetLoading ? "Updating..." : "Update Password"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;