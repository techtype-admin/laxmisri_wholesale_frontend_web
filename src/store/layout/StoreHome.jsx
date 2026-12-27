import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import CartModal from '../modals/CartModal.jsx';
import {
  Search,
  ShoppingBag,
  RotateCcw,
  Gem,
  Sparkles,
  Share2,
  Check,
  SlidersHorizontal,
  Eye,
  ChevronDown,
} from 'lucide-react';
import { getAllProducts } from '../../services/api.js';
import { PRODUCT_TYPES } from '../../utils/enums.js';
import {
  getAvailableStock,
  getProductTitle,
  useCart,
} from '../context/CartContext.jsx';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const JEWELRY_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap');

  @keyframes jewelFadeUp {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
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
  .animate-jewel-card {
    animation: jewelFadeUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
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
      rgba(251, 191, 36, 0.45),
      transparent
    );
    animation: goldShimmer 3.6s ease-in-out infinite;
  }
  .laxmi-brand-title {
    font-family: 'Cinzel', 'Trajan Pro', Georgia, serif;
    font-weight: 700;
    letter-spacing: 0.14em;
    line-height: 1;
    background: linear-gradient(
      180deg,
      #f6e29c 0%,
      #d4a63a 32%,
      #8b5e14 55%,
      #e6c36a 82%,
      #7c5210 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter:
      drop-shadow(0 1px 0 rgba(54, 32, 6, 0.9))
      drop-shadow(0 0 0.6px rgba(42, 24, 4, 0.95));
  }
  .laxmi-brand-subtitle {
    font-family: 'Cinzel', Georgia, serif;
    font-weight: 600;
    letter-spacing: 0.34em;
    line-height: 1;
    background: linear-gradient(
      180deg,
      #edd382 0%,
      #b98929 50%,
      #7c5210 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 0.5px 0 rgba(54, 32, 6, 0.8));
  }
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }
  .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;

export function buildProductShareUrl(sku) {
  return `${window.location.origin}/product/${encodeURIComponent(sku)}`;
}

export function isVerificationImage(url, sku) {
  if (!url) return false;
  const cleanUrl = String(url).trim().split('?')[0];
  const cleanSku = String(sku || '').trim();

  if (cleanSku) {
    const escapedSku = cleanSku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exactSkuOne = new RegExp(
      `/${escapedSku}_1\\.(?:jpe?g|png|webp|avif|gif)$`,
      'i'
    );
    if (exactSkuOne.test(cleanUrl)) return true;
  }

  return /\/[^/]+_1\.(?:jpe?g|png|webp|avif|gif)$/i.test(cleanUrl);
}

export function getCustomerImages(product) {
  const list = Array.isArray(product?.images) ? product.images : [];
  return list
    .map((url) => String(url || '').trim())
    .filter((url) => url && !isVerificationImage(url, product?.sku));
}

export async function shareProductLink(product, onFeedback) {
  const url = buildProductShareUrl(product.sku);
  const title = getProductTitle(product);

  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      onFeedback?.('Share sheet opened');
      return;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
  }

  try {
    await navigator.clipboard.writeText(url);
    onFeedback?.(`Copied link for ${product.sku}`);
  } catch {
    onFeedback?.(url);
  }
}

const isProductUpdated = (product) =>
  Boolean(product?.detailsUpdated ?? product?.isUpdated);

const getCategoryValue = (product) =>
  (product?.ProductCategory || product?.category || '').trim();

const getProductTypeValue = (product) =>
  (product?.productType || '').trim();

const getProductSubTypeValue = (product) =>
  (product?.productSubType || '').trim();

const getColorValue = (product) =>
  (product?.ProductColor || product?.color || product?.Color || '').trim();

const getSizeValue = (product) =>
  (product?.ProductSize || product?.size || product?.Size || '').trim();

const getProductKey = (product) => product?._id || product?.sku || '';

export default function StoreHome() {
  const { addToCart, totalCount } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTypeParam = (searchParams.get('type') || '').trim();
  const urlSubTypeParam = (searchParams.get('subtype') || '').trim();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [priceFilter, setPriceFilter] = useState('ALL');
  const [colorFilter, setColorFilter] = useState('ALL');
  const [sizeFilter, setSizeFilter] = useState('ALL');

  const [openMenuType, setOpenMenuType] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [toast, setToast] = useState('');
  const [sharedSku, setSharedSku] = useState('');
  const [addedSku, setAddedSku] = useState('');
  const [brokenImageKeys, setBrokenImageKeys] = useState({});
  const [googleUser, setGoogleUser] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);

  const toastTimerRef = useRef(null);
  const googleBtnRef = useRef(null);
  const navRef = useRef(null);
  const menuRef = useRef(null);

  const navGroups = useMemo(() => {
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
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const res = await getAllProducts();
        if (active) {
          const list = Array.isArray(res?.data) ? res.data : [];
          setProducts(list.filter(isProductUpdated));
          setBrokenImageKeys({});
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!openMenuType) return;
    const handleOutsideDown = (e) => {
      const inNav = navRef.current?.contains(e.target);
      const inMenu = menuRef.current?.contains(e.target);
      if (!inNav && !inMenu) {
        setOpenMenuType(null);
      }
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

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;
    const gsi = window.google?.accounts?.id;
    if (!gsi) return;

    try {
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          try {
            const payload = JSON.parse(atob(response.credential.split('.')[1]));
            setGoogleUser({
              name: payload.given_name || payload.name || 'Signed in',
              email: payload.email || '',
            });
            showToast(`Welcome back, ${payload.given_name || payload.name}`);
          } catch {
            setGoogleUser({ name: 'Signed in', email: '' });
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      gsi.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'medium',
        text: 'signin_with',
        shape: 'rectangular',
      });
    } catch {
      // Fallback button renders below
    }
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600);
  };

  const selectedType = useMemo(() => {
    if (!urlTypeParam || urlTypeParam.toUpperCase() === 'ALL') return 'ALL';
    const matched = navGroups.find(
      (g) => g.type.toLowerCase() === urlTypeParam.toLowerCase()
    );
    return matched ? matched.type : urlTypeParam;
  }, [navGroups, urlTypeParam]);

  const selectedSubType = urlSubTypeParam || 'ALL';

  const setTypeFilterInUrl = (nextType, nextSubType = 'ALL') => {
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
    setSearchParams(nextParams, { replace: false });
    setOpenMenuType(null);
  };

  useEffect(() => {
    if (selectedType === 'ALL') {
      document.title = 'Laxmisri Jewels — Store';
    } else if (selectedSubType !== 'ALL') {
      document.title = `${selectedSubType} · ${selectedType} — Laxmisri Jewels`;
    } else {
      document.title = `${selectedType} — Laxmisri Jewels`;
    }
  }, [selectedType, selectedSubType]);

  const colors = useMemo(() => {
    const set = new Set(products.map(getColorValue).filter(Boolean));
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const sizes = useMemo(() => {
    const set = new Set(products.map(getSizeValue).filter(Boolean));
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!isProductUpdated(p)) return false;

      const pType = getProductTypeValue(p);
      const pSubType = getProductSubTypeValue(p);
      const pCat = getCategoryValue(p);
      const pTitle = getProductTitle(p);

      if (selectedType !== 'ALL') {
        const typeMatches =
          pType.toLowerCase() === selectedType.toLowerCase() ||
          pCat.toLowerCase() === selectedType.toLowerCase();
        if (!typeMatches) return false;
      }

      if (selectedSubType !== 'ALL') {
        const subNeedle = selectedSubType.toLowerCase();
        const subMatches =
          pSubType.toLowerCase() === subNeedle ||
          pTitle.toLowerCase().includes(subNeedle);
        if (!subMatches) return false;
      }

      const color = getColorValue(p);
      if (
        colorFilter !== 'ALL' &&
        color.toLowerCase() !== colorFilter.toLowerCase()
      ) {
        return false;
      }

      const size = getSizeValue(p);
      if (
        sizeFilter !== 'ALL' &&
        size.toLowerCase() !== sizeFilter.toLowerCase()
      ) {
        return false;
      }

      const price = Number(p.price || 0);
      if (priceFilter === 'UNDER_1000' && !(price < 1000)) return false;
      if (priceFilter === '1000_3000' && !(price >= 1000 && price <= 3000))
        return false;
      if (priceFilter === '3000_5000' && !(price > 3000 && price <= 5000))
        return false;
      if (priceFilter === 'ABOVE_5000' && !(price > 5000)) return false;

      if (!q) return true;
      const sku = String(p.sku || '').toLowerCase();
      return (
        pTitle.toLowerCase().includes(q) ||
        sku.includes(q) ||
        pType.toLowerCase().includes(q) ||
        pSubType.toLowerCase().includes(q) ||
        pCat.toLowerCase().includes(q) ||
        color.toLowerCase().includes(q) ||
        size.toLowerCase().includes(q)
      );
    });
  }, [
    products,
    search,
    selectedType,
    selectedSubType,
    colorFilter,
    sizeFilter,
    priceFilter,
  ]);

  const activeFacetCount =
    (priceFilter !== 'ALL' ? 1 : 0) +
    (colorFilter !== 'ALL' ? 1 : 0) +
    (sizeFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedType !== 'ALL' ||
    selectedSubType !== 'ALL' ||
    activeFacetCount > 0;

  const resetAllFilters = () => {
    setSearch('');
    setPriceFilter('ALL');
    setColorFilter('ALL');
    setSizeFilter('ALL');
    setTypeFilterInUrl('ALL', 'ALL');
  };

  const handleAddToCart = (product) => {
    addToCart(product, 1);
    setAddedSku(product.sku);
    showToast(`Added ${product.sku} to your jewellery bag`);
    window.setTimeout(() => {
      setAddedSku((prev) => (prev === product.sku ? '' : prev));
    }, 1400);
  };

  const handleShare = async (product) => {
    await shareProductLink(product, showToast);
    setSharedSku(product.sku);
    window.setTimeout(() => {
      setSharedSku((prev) => (prev === product.sku ? '' : prev));
    }, 1600);
  };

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

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF7F2] text-stone-900 selection:bg-amber-200/70">
      <style>{JEWELRY_STYLES}</style>

      <div className="gold-shimmer-bar h-1 w-full bg-gradient-to-r from-amber-800 via-amber-400 to-amber-800" />

      <header className="sticky top-0 z-30 border-b border-amber-900/15 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5">
          <div className="hidden lg:block" />

          <div className="col-span-2 lg:col-span-1 flex items-center justify-start lg:justify-center">
            <Link
  to="/store"
  onClick={() => setTypeFilterInUrl('ALL', 'ALL')}
  aria-label="Laxmi Sri Art & Jewellers"
  className="group inline-flex flex-row items-center gap-2.5 sm:gap-3.5 whitespace-nowrap select-none"
>
  <img
    src="/logo.png"
    alt="Laxmi Sri Art & Jewellers emblem"
    className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 rounded-full border border-amber-600/35 bg-white object-contain p-0.5 shadow-2xs transition-transform duration-200 group-hover:scale-105"
  />

  <span className="flex flex-col items-center">
    <span className="laxmi-brand-title text-xl sm:text-3xl uppercase">
      LAXMI SRI
    </span>

    <span className="mt-1 flex items-center gap-2">
      <span className="h-[1px] w-4 sm:w-7 bg-gradient-to-r from-transparent via-[#b98929] to-[#7c5210]" />
      <span className="text-[9px] sm:text-[10px] text-[#9b6b18]" aria-hidden="true">
        ✦
      </span>
      <span className="laxmi-brand-subtitle text-[9px] sm:text-[11px] uppercase">
        ART &amp; JEWELLERS
      </span>
      <span className="text-[9px] sm:text-[10px] text-[#9b6b18]" aria-hidden="true">
        ✦
      </span>
      <span className="h-[1px] w-4 sm:w-7 bg-gradient-to-l from-transparent via-[#b98929] to-[#7c5210]" />
    </span>
  </span>
</Link>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
            {GOOGLE_CLIENT_ID ? (
              <div
                ref={googleBtnRef}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center overflow-hidden rounded-full"
              />
            ) : googleUser ? (
              <button
                type="button"
                onClick={() => {
                  setGoogleUser(null);
                  showToast('Signed out');
                }}
                className="rounded-full border border-amber-700/30 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 cursor-pointer"
              >
                {googleUser.name}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  showToast(
                    'Configure VITE_GOOGLE_CLIENT_ID to enable Google Sign-In'
                  )
                }
                aria-label="Sign in with Google"
                title="Sign in with Google"
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-stone-300 bg-white shadow-2xs transition hover:border-amber-600 cursor-pointer shrink-0"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true">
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
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="group inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-amber-50 shadow-sm transition duration-200 hover:bg-amber-800 whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300 transition-transform duration-200 group-hover:scale-110" />
              <span className="hidden xs:inline sm:inline">Cart</span>
              <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-200">
                {totalCount}
              </span>
            </button>
          </div>
        </div>

        <nav
          ref={navRef}
          aria-label="Jewellery Types"
          className="relative z-40 border-t border-amber-900/10 bg-white/95"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center justify-start lg:justify-center gap-1.5 overflow-x-auto px-3 py-2 sm:px-6">
            <button
              type="button"
              onClick={() => setTypeFilterInUrl('ALL', 'ALL')}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide transition cursor-pointer ${
                selectedType === 'ALL'
                  ? 'border-amber-700 bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-sm'
                  : 'border-stone-200 bg-[#FAF7F2] text-stone-700 hover:border-amber-500/60 hover:text-amber-900'
              }`}
            >
              All Jewellery
            </button>

            {navGroups.map(({ type, subtypes }) => {
              const isActiveType =
                selectedType.toLowerCase() === type.toLowerCase();
              const isOpen = openMenuType === type;

              return (
                <div key={type} className="shrink-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={(e) => handleToggleTypeMenu(e, type)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide transition cursor-pointer whitespace-nowrap ${
                      isActiveType || isOpen
                        ? 'border-amber-700 bg-amber-50 text-amber-900'
                        : 'border-stone-200 bg-[#FAF7F2] text-stone-700 hover:border-amber-500/60 hover:bg-amber-50/60 hover:text-amber-900'
                    }`}
                  >
                    <span>{type}</span>
                    {subtypes.length > 0 && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-amber-700 transition-transform duration-200 ${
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
      </header>

      {activeDropdownGroup &&
        activeDropdownGroup.subtypes.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            className="fixed z-[9999] w-60 rounded-xl border border-amber-900/15 bg-white p-1.5 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setTypeFilterInUrl(activeDropdownGroup.type, 'ALL')}
              className={`w-full rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wide transition cursor-pointer ${
                selectedType.toLowerCase() ===
                  activeDropdownGroup.type.toLowerCase() &&
                selectedSubType === 'ALL'
                  ? 'bg-amber-700 text-white'
                  : 'text-amber-900 hover:bg-amber-50'
              }`}
            >
              All {activeDropdownGroup.type}
            </button>

            <div className="my-1 border-t border-stone-100" />

            <ul className="max-h-64 space-y-0.5 overflow-y-auto">
              {activeDropdownGroup.subtypes.map((sub) => {
                const isActiveSub =
                  selectedType.toLowerCase() ===
                    activeDropdownGroup.type.toLowerCase() &&
                  selectedSubType.toLowerCase() === sub.toLowerCase();
                return (
                  <li key={sub}>
                    <button
                      type="button"
                      onClick={() =>
                        setTypeFilterInUrl(activeDropdownGroup.type, sub)
                      }
                      className={`w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition cursor-pointer ${
                        isActiveSub
                          ? 'bg-amber-100 font-semibold text-amber-950'
                          : 'text-stone-700 hover:bg-[#FAF7F2] hover:text-amber-900'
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

      <main className="mx-auto max-w-[1440px] space-y-4 px-3 py-4 sm:px-6 sm:py-5">
        {toast && (
          <div className="animate-jewel-card flex items-center gap-2 rounded-xl border border-amber-300/80 bg-stone-900 px-4 py-3 text-xs sm:text-sm font-medium text-amber-100 shadow-lg">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{toast}</span>
          </div>
        )}

        {selectedType !== 'ALL' && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
            <button
              type="button"
              onClick={() => setTypeFilterInUrl('ALL', 'ALL')}
              className="hover:text-amber-800 cursor-pointer"
            >
              All Jewellery
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setTypeFilterInUrl(selectedType, 'ALL')}
              className={`cursor-pointer ${
                selectedSubType === 'ALL'
                  ? 'font-semibold text-amber-900'
                  : 'hover:text-amber-800'
              }`}
            >
              {selectedType}
            </button>
            {selectedSubType !== 'ALL' && (
              <>
                <span>/</span>
                <span className="font-semibold text-amber-900">
                  {selectedSubType}
                </span>
              </>
            )}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 sm:gap-3 rounded-2xl border border-amber-900/10 bg-white p-3 sm:p-3.5 shadow-sm">
          <div className="flex items-center gap-2 lg:w-[340px] xl:w-[380px] shrink-0">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search rings, necklaces, SKUs..."
                className="w-full rounded-xl border border-stone-200 bg-[#FAF7F2]/60 py-2.5 pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-amber-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex lg:hidden shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3 py-2.5 text-xs font-semibold text-stone-800 hover:border-amber-500 cursor-pointer"
              aria-expanded={mobileFiltersOpen}
            >
              <SlidersHorizontal className="h-4 w-4 text-amber-700" />
              <span>Filters</span>
              {activeFacetCount > 0 && (
                <span className="rounded-full bg-amber-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {activeFacetCount}
                </span>
              )}
            </button>
          </div>

          <div
            className={`${
              mobileFiltersOpen ? 'flex' : 'hidden'
            } lg:flex flex-1 flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100`}
          >
            <span className="hidden xl:inline-flex items-center gap-1 pl-1 text-xs font-semibold text-stone-500">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-700" />
              Filters
            </span>

            <select
              aria-label="Filter by price"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="flex-1 min-w-[150px] rounded-xl border border-stone-200 bg-[#FAF7F2]/60 px-3 py-2.5 sm:py-2 text-sm text-stone-800 transition focus:border-amber-600 focus:bg-white focus:outline-none"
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
              onChange={(e) => setColorFilter(e.target.value)}
              className="flex-1 min-w-[150px] rounded-xl border border-stone-200 bg-[#FAF7F2]/60 px-3 py-2.5 sm:py-2 text-sm text-stone-800 transition focus:border-amber-600 focus:bg-white focus:outline-none"
            >
              {colors.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'Color / Finish: All' : c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by size"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="flex-1 min-w-[150px] rounded-xl border border-stone-200 bg-[#FAF7F2]/60 px-3 py-2.5 sm:py-2 text-sm text-stone-800 transition focus:border-amber-600 focus:bg-white focus:outline-none"
            >
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'Size: All' : s}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-700/25 bg-amber-50 px-3 py-2.5 sm:py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-amber-900/10 bg-white shadow-sm">
            <LaxmiLoader
              src="/logo.png"
              label="Curating your jewellery showcase..."
              variant="halo"
            />
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-amber-900/10 bg-white p-12 text-center text-sm text-stone-500 shadow-sm">
            No updated jewellery pieces match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((product, index) => {
              const cardKey = getProductKey(product);
              const title = getProductTitle(product);
              const cat =
                getProductSubTypeValue(product) ||
                getProductTypeValue(product) ||
                getCategoryValue(product) ||
                'Fine Jewelry';
              const stock = getAvailableStock(product);
              const customerImages = getCustomerImages(product);
              const primaryImg = customerImages[0] || '';
              const metaTags = [
                getColorValue(product),
                getSizeValue(product),
              ].filter(Boolean);
              const isAdded = addedSku === product.sku;
              const isShared = sharedSku === product.sku;

              return (
                <article
                  key={cardKey}
                  style={{
                    animationDelay: `${Math.min(index, 8) * 45}ms`,
                  }}
                  className="animate-jewel-card group flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-xl hover:shadow-amber-950/10"
                >
                  <div>
                    <Link
                      to={`/product/${encodeURIComponent(product.sku)}`}
                      className="relative block h-52 sm:h-56 w-full overflow-hidden bg-[#F4EFE6]"
                    >
                      {primaryImg && !brokenImageKeys[cardKey] ? (
                        <img
                          src={primaryImg}
                          alt={title}
                          loading="lazy"
                          onError={() =>
                            setBrokenImageKeys((prev) => ({
                              ...prev,
                              [cardKey]: true,
                            }))
                          }
                          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-xs text-stone-400">
                          <Gem className="h-6 w-6 text-amber-700/40" />
                          <span>No Image</span>
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/45 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                      <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-stone-900 opacity-0 shadow-sm backdrop-blur-xs transition duration-300 group-hover:opacity-100">
                        <Eye className="h-3 w-3 text-amber-700" />
                        Inspect Piece
                      </span>

                      {customerImages.length > 1 && (
                        <span className="absolute bottom-3 right-3 rounded-full bg-stone-950/75 px-2.5 py-0.5 text-[11px] font-medium text-amber-100 backdrop-blur-xs">
                          +{customerImages.length - 1} views
                        </span>
                      )}
                    </Link>

                    <div className="p-3.5 sm:p-4">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-amber-800 truncate">
                          {product.sku}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-medium text-stone-600 ring-1 ring-stone-200/80">
                          {cat}
                        </span>
                      </div>

                      <Link
                        to={`/product/${encodeURIComponent(product.sku)}`}
                        className="mt-1.5 block line-clamp-2 font-serif text-base font-semibold text-stone-900 transition hover:text-amber-800"
                      >
                        {title}
                      </Link>

                      {metaTags.length > 0 && (
                        <p className="mt-1 text-xs text-stone-500">
                          {metaTags.join(' · ')}
                        </p>
                      )}

                      <div className="mt-3 flex items-baseline justify-between border-t border-stone-100 pt-2.5">
                        <span className="text-lg font-bold tracking-tight text-stone-900">
                          ₹{Number(product.price || 0).toLocaleString('en-IN')}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            stock > 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              stock > 0 ? 'bg-emerald-600' : 'bg-rose-500'
                            }`}
                          />
                          {stock > 0 ? `${stock} in stock` : 'Sold out'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-amber-900/10 bg-[#FAF7F2]/70 p-3">
                    <button
                      type="button"
                      disabled={stock <= 0}
                      onClick={() => handleAddToCart(product)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 sm:py-2 text-xs font-semibold transition duration-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                        isAdded
                          ? 'bg-emerald-700 text-white'
                          : 'bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-2xs hover:from-amber-800 hover:to-amber-700'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Add to Cart
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(product)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-2.5 sm:py-2 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-800 cursor-pointer"
                    >
                      {isShared ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                      {isShared ? 'Copied' : 'Share'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <CartModal isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}