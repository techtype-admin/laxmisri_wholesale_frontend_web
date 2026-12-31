import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import {
  ChevronDown,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Tickets,
  X,
} from 'lucide-react';
import { PRODUCT_TYPES } from '../../utils/enums.js';
import { useCart } from '../context/CartContext.jsx';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const CUSTOMER_TOKEN_KEY = 'laxmisri_customer_token';
const CUSTOMER_USER_KEY = 'laxmisri_customer_user';

const TOPBAR_BRAND_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap');

  @keyframes laxmiGoldSweep {
    0%, 15% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
    85%, 100% {
      background-position: 0% 50%;
    }
  }

  @keyframes laxmiSparklePulse {
    0%, 100% {
      opacity: 0.65;
      transform: scale(0.92);
    }
    50% {
      opacity: 1;
      transform: scale(1.18);
    }
  }

  .laxmi-brand-title {
    font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;
    font-weight: 700;
    letter-spacing: 0.14em;
    line-height: 1;
    background-image: linear-gradient(
      110deg,
      #b45309 0%,
      #f59e0b 24%,
      #fef08a 42%,
      #fbbf24 60%,
      #d97706 82%,
      #fef08a 96%,
      #b45309 100%
    );
    background-size: 260% 100%;
    background-position: 0% 50%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: laxmiGoldSweep 5.5s ease-in-out infinite;
    filter: drop-shadow(0 0 12px rgba(251, 191, 36, 0.18));
  }

  .laxmi-brand-subtitle {
    font-family: 'Cinzel', Georgia, serif;
    font-weight: 600;
    letter-spacing: 0.34em;
    line-height: 1;
    background-image: linear-gradient(
      110deg,
      #d97706 0%,
      #fbbf24 35%,
      #fef9c3 55%,
      #f59e0b 80%,
      #d97706 100%
    );
    background-size: 240% 100%;
    background-position: 0% 50%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: laxmiGoldSweep 6.5s ease-in-out 0.6s infinite;
  }

  .laxmi-sparkle {
    display: inline-block;
    animation: laxmiSparklePulse 2.8s ease-in-out infinite;
  }

  .group:hover .laxmi-brand-title,
  .group:hover .laxmi-brand-subtitle {
    animation-duration: 2.4s;
  }

  @media (prefers-reduced-motion: reduce) {
    .laxmi-brand-title,
    .laxmi-brand-subtitle,
    .laxmi-sparkle {
      animation: none;
      background-position: 20% 50%;
    }
  }

  @keyframes goldShimmer {
    0% {
      transform: translateX(-120%);
    }
    100% {
      transform: translateX(220%);
    }
  }

  .gold-shimmer-bar {
    position: relative;
    overflow: hidden;
  }

  .gold-shimmer-bar::after {
    content: '';
    position: absolute;
    inset: 0;
    width: 45%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(254, 240, 138, 0.55),
      transparent
    );
    animation: goldShimmer 3.6s ease-in-out infinite;
  }
`;

function GoogleMark({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.21v3.11C3.19 21.3 7.26 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.61H1.21A11.97 11.97 0 0 0 0 12c0 1.93.46 3.76 1.21 5.39l4.07-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.26 0 3.19 2.7 1.21 6.61l4.07 3.11c.95-2.85 3.6-4.97 6.72-4.97z"
      />
    </svg>
  );
}

function buildNavGroupsFromEnums() {
  const list = Array.isArray(PRODUCT_TYPES) ? PRODUCT_TYPES : [];
  return list
    .map((entry) => {
      const type = String(entry?.type || '').trim();
      if (!type) return null;
      const subtypes = Array.isArray(entry?.subtypes)
        ? [...new Set(entry.subtypes.map((s) => String(s).trim()).filter(Boolean))]
        : [];
      return { type, subtypes };
    })
    .filter(Boolean);
}

function readStoredCustomer() {
  try {
    const token = localStorage.getItem(CUSTOMER_TOKEN_KEY);
    const rawUser = localStorage.getItem(CUSTOMER_USER_KEY);
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    if (!parsed || String(parsed.role || '').toUpperCase() !== 'CUSTOMER') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function Topbar({
  onOpenCart,
  onNotify,
  navGroups: propNavGroups,
  selectedType: propSelectedType,
  selectedSubType: propSelectedSubType,
  onSelectTypeFilter: propOnSelectTypeFilter,
  colorOptions = ['ALL'],
  sizeOptions = ['ALL'],
}) {
  const { totalCount = 0 } = useCart() || {};
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const navGroups = useMemo(
    () => (Array.isArray(propNavGroups) ? propNavGroups : buildNavGroupsFromEnums()),
    [propNavGroups]
  );

  const urlType = (searchParams.get('type') || '').trim();
  const urlSubType = (searchParams.get('subtype') || '').trim();
  const searchQuery = searchParams.get('q') || '';
  const priceFilter = searchParams.get('price') || 'ALL';
  const colorFilter = searchParams.get('color') || 'ALL';
  const sizeFilter = searchParams.get('size') || 'ALL';

  const selectedType = propSelectedType ?? (urlType || 'ALL');
  const selectedSubType = propSelectedSubType ?? (urlSubType || 'ALL');

  const [openMenuType, setOpenMenuType] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [customerUser, setCustomerUser] = useState(() => readStoredCustomer());
  const [authLoading, setAuthLoading] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  const navRef = useRef(null);
  const menuRef = useRef(null);

  const isCustomerLoggedIn =
    Boolean(customerUser) &&
    String(customerUser?.role || '').toUpperCase() === 'CUSTOMER';

  const notify = useCallback(
    (msg) => {
      if (onNotify) onNotify(msg);
    },
    [onNotify]
  );

  const clearCustomerAuth = useCallback(() => {
    try {
      localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      localStorage.removeItem(CUSTOMER_USER_KEY);
    } catch {
      // ignore storage errors
    }
    setCustomerUser(null);
  }, []);

  const verifyGoogleCredential = useCallback(
    async (credential) => {
      if (!credential) {
        notify('Google did not return a credential token.');
        return;
      }

      setAuthLoading(true);
      try {
        const endpoint = API_BASE.endsWith('/api')
          ? `${API_BASE}/auth/google`
          : `${API_BASE}/api/auth/google`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential }),
        });

        const data = await res.json();
        if (!res.ok || !data?.success || !data?.token || !data?.user) {
          clearCustomerAuth();
          notify(data?.message || 'Google sign-in failed.');
          return;
        }

        if (String(data.user.role || '').toUpperCase() !== 'CUSTOMER') {
          clearCustomerAuth();
          notify('Google sign-in is only for customers. Please use email and password.');
          return;
        }

        localStorage.setItem(CUSTOMER_TOKEN_KEY, data.token);
        localStorage.setItem(CUSTOMER_USER_KEY, JSON.stringify(data.user));
        setCustomerUser(data.user);
        notify(`Welcome back, ${data.user.name || 'Customer'}`);
      } catch (err) {
        notify(err?.message || 'Unable to verify Google sign-in.');
      } finally {
        setAuthLoading(false);
      }
    },
    [clearCustomerAuth, notify]
  );

  const handleOpenGoogleModal = () => {
    if (authLoading) return;
    if (!GOOGLE_CLIENT_ID) {
      notify('Configure VITE_GOOGLE_CLIENT_ID to enable Google Sign-In');
      return;
    }
    setGoogleModalOpen(true);
  };

  const handleSignOut = () => {
    clearCustomerAuth();
    notify('Signed out');
  };

  useEffect(() => {
    if (!googleModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setGoogleModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [googleModalOpen]);

  const updateParam = (key, value, defaultValue = 'ALL') => {
    const next = new URLSearchParams(searchParams);
    const trimmed = String(value ?? '');
    if (!trimmed || trimmed === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, trimmed);
    }
    setSearchParams(next, { replace: false });
  };

  const handleSelectTypeFilter = (nextType, nextSubType = 'ALL') => {
    setOpenMenuType(null);

    const nextParams = new URLSearchParams(searchParams);
    if (!nextType || nextType === 'ALL') {
      nextParams.delete('type');
      nextParams.delete('subtype');
    } else {
      nextParams.set('type', nextType);
      if (!nextSubType || nextSubType === 'ALL') {
        nextParams.delete('subtype');
      } else {
        nextParams.set('subtype', nextSubType);
      }
    }

    if (propOnSelectTypeFilter) {
      propOnSelectTypeFilter(nextType, nextSubType);
    } else {
      setSearchParams(nextParams, { replace: false });
    }

    const qs = nextParams.toString();
    navigate(qs ? `/?${qs}` : '/');
  };

  const activeFacetCount =
    (priceFilter !== 'ALL' ? 1 : 0) +
    (colorFilter !== 'ALL' ? 1 : 0) +
    (sizeFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedType !== 'ALL' ||
    selectedSubType !== 'ALL' ||
    activeFacetCount > 0;

  const resetAllFilters = () => {
    const next = new URLSearchParams(searchParams);
    ['q', 'price', 'color', 'size', 'type', 'subtype'].forEach((k) =>
      next.delete(k)
    );
    setSearchParams(next, { replace: false });
    setOpenMenuType(null);
    navigate('/');
  };

  useEffect(() => {
    if (!openMenuType) return;
    const handleOutsideDown = (e) => {
      const inNav = navRef.current?.contains(e.target);
      const inMenu = menuRef.current?.contains(e.target);
      if (!inNav && !inMenu) setOpenMenuType(null);
    };
    const handleClose = () => setOpenMenuType(null);

    document.addEventListener('mousedown', handleOutsideDown);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      document.removeEventListener('mousedown', handleOutsideDown);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [openMenuType]);

  const handleToggleTypeMenu = (e, type) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 240;
    setMenuPos({
      top: Math.round(rect.bottom + 6),
      left: Math.round(
        Math.min(Math.max(12, rect.left), window.innerWidth - menuWidth - 12)
      ),
    });
    setOpenMenuType((prev) => (prev === type ? null : type));
  };

  const activeDropdownGroup = useMemo(
    () => navGroups.find((g) => g.type === openMenuType) || null,
    [navGroups, openMenuType]
  );

  const dropdownSubtypes = Array.isArray(activeDropdownGroup?.subtypes)
    ? activeDropdownGroup.subtypes
    : [];

  return (
    <>
      <style>{TOPBAR_BRAND_STYLES}</style>

      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#050811]/95 text-slate-100 backdrop-blur-md">
        <div className="gold-shimmer-bar h-[3px] w-full bg-gradient-to-r from-amber-600/30 via-amber-400 to-amber-600/30" />

        {/* Brand Row */}
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:py-3.5">
          <div className="hidden items-center lg:flex">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-[#0B1221] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              BIS Hallmarked • Begum Bazar
            </span>
          </div>

          <div className="flex min-w-0 items-center justify-start lg:justify-center">
            <Link
              to="/store"
              onClick={() => handleSelectTypeFilter('ALL', 'ALL')}
              aria-label="Laxmi Sri Art & Jewellers"
              className="group inline-flex min-w-0 select-none flex-row items-center gap-2 whitespace-nowrap sm:gap-3.5"
            >
              <img
                src="/logo.png"
                alt="Laxmi Sri Art & Jewellers emblem"
                className="h-11 w-11 shrink-0 rounded-full border border-amber-400/40 bg-[#0B1221] object-contain p-0.5 shadow-[0_0_20px_rgba(251,191,36,0.12)] transition-transform duration-200 group-hover:scale-105 sm:h-14 sm:w-14 md:h-[4.25rem] md:w-[4.25rem]"
              />
              <span className="flex min-w-0 flex-col items-center">
                <span className="laxmi-brand-title text-lg uppercase sm:text-3xl">
                  LAXMI SRI
                </span>

                <span className="mt-1 flex items-center gap-1.5 sm:gap-2">
                  <span className="h-[1px] w-3 bg-gradient-to-r from-transparent via-amber-400/70 to-amber-500 sm:w-7" />
                  <span
                    className="laxmi-sparkle text-[8px] text-amber-400 sm:text-[10px]"
                    aria-hidden="true"
                  >
                    ✦
                  </span>
                  <span className="laxmi-brand-subtitle text-[8px] uppercase sm:text-[11px]">
                    ART &amp; JEWELLERS
                  </span>
                  <span
                    className="laxmi-sparkle text-[8px] text-amber-400 sm:text-[10px]"
                    aria-hidden="true"
                  >
                    ✦
                  </span>
                  <span className="h-[1px] w-3 bg-gradient-to-l from-transparent via-amber-400/70 to-amber-500 sm:w-7" />
                </span>
              </span>
            </Link>
          </div>

          {/* Mobile Account Collapse Toggle */}
          <div className="flex shrink-0 items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileAccountOpen((v) => !v)}
              aria-expanded={mobileAccountOpen}
              aria-label={mobileAccountOpen ? 'Collapse account menu' : 'Expand account menu'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-700/80 bg-[#0B1221] text-slate-100 transition hover:border-amber-400/70"
            >
              {mobileAccountOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Desktop Auth + Cart + Tickets */}
          <div className="hidden items-center justify-end gap-2.5 lg:flex">
            {isCustomerLoggedIn ? (
              <>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authLoading}
                  title={`Signed in as ${customerUser.email || customerUser.name} — click to sign out`}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B1221] px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-amber-400/60 disabled:opacity-60"
                >
                  {customerUser.avatar ? (
                    <img
                      src={customerUser.avatar}
                      alt={customerUser.name || 'Customer'}
                      className="h-5 w-5 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <span className="max-w-[140px] truncate">
                    {customerUser.name || 'Customer'}
                  </span>
                  <LogOut className="h-3.5 w-3.5 text-amber-400" />
                </button>

                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label="Open shopping bag"
                  className="group inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.2)] transition duration-200 hover:bg-amber-300"
                >
                  <ShoppingBag className="h-4 w-4 text-slate-950 transition-transform duration-200 group-hover:scale-110" />
                  <span className="rounded-full bg-slate-950/15 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                    {totalCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/tickets')}
                  aria-label="View tickets"
                  title="View tickets"
                  className="group inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700/80 bg-[#0B1221] px-3.5 py-2 text-sm font-semibold text-amber-300 transition duration-200 hover:border-amber-400/70 hover:bg-[#111B31]"
                >
                  <Tickets className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleOpenGoogleModal}
                disabled={authLoading}
                aria-label="Sign in with Google"
                title="Sign in with Google"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-700/80 bg-[#0B1221] transition hover:border-amber-400/70 disabled:opacity-60"
              >
                <GoogleMark className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Mobile Account / Bag Strip */}
        <div
          className={`${
            mobileAccountOpen ? 'block' : 'hidden'
          } border-t border-slate-800 bg-[#0A101E] px-3 py-2.5 lg:hidden`}
        >
          {isCustomerLoggedIn ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {customerUser.avatar ? (
                  <img
                    src={customerUser.avatar}
                    alt={customerUser.name || 'Customer'}
                    className="h-7 w-7 shrink-0 rounded-full border border-amber-400/35 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-100">
                    {customerUser.name || 'Customer'}
                  </p>
                  {customerUser.email && (
                    <p className="truncate text-[10px] text-slate-400">
                      {customerUser.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileAccountOpen(false);
                    onOpenCart();
                  }}
                  aria-label="Open shopping bag"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span className="rounded-full bg-slate-950/15 px-1.5 py-0.5 text-[10px] font-extrabold">
                    {totalCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileAccountOpen(false);
                    navigate('/tickets');
                  }}
                  aria-label="View tickets"
                  title="View tickets"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-[#050811] px-3 py-1.5 text-xs font-semibold text-amber-300"
                >
                  <Tickets className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authLoading}
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-700 bg-[#050811] text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleOpenGoogleModal}
              disabled={authLoading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#050811] px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-amber-400/70 disabled:opacity-60"
            >
              <GoogleMark className="h-4 w-4 shrink-0" />
              <span>
                {authLoading ? 'Signing in...' : 'Sign in with Google'}
              </span>
            </button>
          )}
        </div>

        {/* Jewellery Type Nav */}
        <nav
          ref={navRef}
          aria-label="Jewellery Types"
          className="relative z-40 border-t border-slate-800/80 bg-[#080D1A]/95"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center justify-start gap-1.5 overflow-x-auto px-3 py-2 sm:px-6 lg:justify-center">
            <button
              type="button"
              onClick={() => handleSelectTypeFilter('ALL', 'ALL')}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide transition ${
                selectedType === 'ALL'
                  ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                  : 'border-slate-700/80 bg-[#0E1629] text-slate-300 hover:border-amber-400/60 hover:text-amber-300'
              }`}
            >
              All Jewellery
            </button>

            {navGroups.map(({ type, subtypes }) => {
              const safeSubtypes = Array.isArray(subtypes) ? subtypes : [];
              const isActiveType =
                String(selectedType).toLowerCase() === String(type).toLowerCase();
              const isOpen = openMenuType === type;

              return (
                <div key={type} className="shrink-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={(e) => handleToggleTypeMenu(e, type)}
                    className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide transition ${
                      isActiveType || isOpen
                        ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                        : 'border-slate-700/80 bg-[#0E1629] text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                    }`}
                  >
                    <span>{type}</span>
                    {safeSubtypes.length > 0 && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-amber-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </nav>

        {/* Search & Filters */}
        <div className="border-t border-slate-800/80 bg-[#050811]/95">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-3 py-2.5 sm:px-6 lg:flex-row lg:items-center">
            <div className="flex shrink-0 items-center gap-2 lg:w-[290px] xl:w-[320px]">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400/80" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => updateParam('q', e.target.value, '')}
                  placeholder="Search rings, necklaces, SKUs..."
                  className="w-full rounded-xl border border-slate-700/80 bg-[#0B1221] py-2 pl-9 pr-3.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0B1221] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/70 lg:hidden"
                aria-expanded={mobileFiltersOpen}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                <span>Filters</span>
                {activeFacetCount > 0 && (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    {activeFacetCount}
                  </span>
                )}
              </button>
            </div>

            <div
              className={`${
                mobileFiltersOpen ? 'flex' : 'hidden'
              } flex-1 flex-col flex-wrap items-stretch gap-2.5 sm:flex-row sm:items-center lg:flex`}
            >
              <select
                aria-label="Filter by price"
                value={priceFilter}
                onChange={(e) => updateParam('price', e.target.value)}
                className="min-w-[160px] flex-1 rounded-xl border border-slate-700/80 bg-[#0B1221] px-4 py-2 text-xs font-medium text-slate-200 transition focus:border-amber-400 focus:outline-none"
              >
                <option value="ALL">Price: All</option>
                <option value="UNDER_1000">Under ₹1,000</option>
                <option value="1000_3000">₹1,000 – ₹3,000</option>
                <option value="3000_5000">₹3,000 – ₹5,000</option>
                <option value="ABOVE_5000">Above ₹5,000</option>
              </select>

              <select
                aria-label="Filter by color"
                value={colorFilter}
                onChange={(e) => updateParam('color', e.target.value)}
                className="min-w-[180px] flex-1 rounded-xl border border-slate-700/80 bg-[#0B1221] px-4 py-2 text-xs font-medium text-slate-200 transition focus:border-amber-400 focus:outline-none"
              >
                {colorOptions.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'Color / Finish: All' : c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by size"
                value={sizeFilter}
                onChange={(e) => updateParam('size', e.target.value)}
                className="min-w-[160px] flex-1 rounded-xl border border-slate-700/80 bg-[#0B1221] px-4 py-2 text-xs font-medium text-slate-200 transition focus:border-amber-400 focus:outline-none"
              >
                {sizeOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === 'ALL' ? 'Size: All' : s}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {googleModalOpen &&
        !isCustomerLoggedIn &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => setGoogleModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="google-customer-signin-title"
              className="relative w-full max-w-xs rounded-2xl border border-slate-700/90 bg-[#0B1221] p-5 text-center text-slate-100 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                aria-label="Close sign-in modal"
                className="absolute right-3 top-3 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>

              <p
                id="google-customer-signin-title"
                className="text-sm font-semibold text-slate-100"
              >
                Customer Sign In
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Continue with Google to access your shopping bag.
              </p>

              <div className="mt-4 flex min-h-[44px] items-center justify-center">
                {authLoading ? (
                  <span className="text-xs font-medium text-amber-400">
                    Verifying sign-in...
                  </span>
                ) : (
                  <GoogleLogin
                    useOneTap={false}
                    theme="filled_black"
                    size="large"
                    text="continue_with"
                    shape="rectangular"
                    onSuccess={async (credentialResponse) => {
                      setGoogleModalOpen(false);
                      await verifyGoogleCredential(credentialResponse?.credential);
                    }}
                    onError={() => {
                      setGoogleModalOpen(false);
                      notify('Google sign-in was cancelled or failed.');
                    }}
                  />
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {activeDropdownGroup &&
        dropdownSubtypes.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            className="fixed z-[9999] w-60 rounded-xl border border-slate-700/90 bg-[#0B1221] p-1.5 text-slate-100 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => handleSelectTypeFilter(activeDropdownGroup.type, 'ALL')}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wide transition ${
                String(selectedType).toLowerCase() ===
                  String(activeDropdownGroup.type).toLowerCase() &&
                selectedSubType === 'ALL'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-amber-300 hover:bg-slate-800/80'
              }`}
            >
              All {activeDropdownGroup.type}
            </button>

            <div className="my-1 border-t border-slate-800" />

            <ul className="max-h-64 space-y-0.5 overflow-y-auto">
              {dropdownSubtypes.map((sub) => {
                const isActiveSub =
                  String(selectedType).toLowerCase() ===
                    String(activeDropdownGroup.type).toLowerCase() &&
                  String(selectedSubType).toLowerCase() === String(sub).toLowerCase();

                return (
                  <li key={sub}>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectTypeFilter(activeDropdownGroup.type, sub)
                      }
                      className={`w-full cursor-pointer rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                        isActiveSub
                          ? 'bg-amber-400/15 font-semibold text-amber-300'
                          : 'text-slate-300 hover:bg-slate-800/70 hover:text-amber-200'
                      }`}
                    >
                      {sub}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}