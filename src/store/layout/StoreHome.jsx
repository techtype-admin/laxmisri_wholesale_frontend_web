import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  RotateCcw,
  Gem,
  Sparkles,
  Crown,
  Share2,
  Check,
  SlidersHorizontal,
  Layers,
  Eye,
  ListFilter,
  X,
} from 'lucide-react';
import { getAllProducts } from '../../services/api.js';
import {
  getAvailableStock,
  getProductTitle,
  useCart,
} from '../context/CartContext.jsx';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const JEWELRY_STYLES = `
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

const getCategoryValue = (product) =>
  (product?.ProductCategory || product?.category || '').trim();

const getColorValue = (product) =>
  (product?.color || product?.Color || '').trim();

const getSizeValue = (product) =>
  (product?.size || product?.Size || '').trim();

const getProductKey = (product) => product?._id || product?.sku || '';

const getCategoryIcon = (cat) => {
  const lower = cat.toLowerCase();
  if (lower === 'all') return Sparkles;
  if (lower.includes('bridal') || lower.includes('crown') || lower.includes('set'))
    return Crown;
  if (lower.includes('ring') || lower.includes('diamond') || lower.includes('solitaire'))
    return Gem;
  return Layers;
};

export default function StoreHome() {
  const { addToCart, totalCount } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategoryParam = (searchParams.get('category') || '').trim();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [priceFilter, setPriceFilter] = useState('ALL');
  const [colorFilter, setColorFilter] = useState('ALL');
  const [sizeFilter, setSizeFilter] = useState('ALL');
  const [selectedSkuKey, setSelectedSkuKey] = useState('ALL');

  const [mobileSkuOpen, setMobileSkuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [toast, setToast] = useState('');
  const [sharedSku, setSharedSku] = useState('');
  const [addedSku, setAddedSku] = useState('');
  const [brokenImageKeys, setBrokenImageKeys] = useState({});
  const [googleUser, setGoogleUser] = useState(null);

  const toastTimerRef = useRef(null);
  const googleBtnRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const res = await getAllProducts();
        if (active) {
          setProducts(Array.isArray(res?.data) ? res.data : []);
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
    if (!mobileSkuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileSkuOpen]);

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

  const categories = useMemo(() => {
    const set = new Set(products.map(getCategoryValue).filter(Boolean));
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const category = useMemo(() => {
    if (!urlCategoryParam || urlCategoryParam.toUpperCase() === 'ALL') {
      return 'ALL';
    }
    const matched = categories.find(
      (c) => c.toLowerCase() === urlCategoryParam.toLowerCase()
    );
    return matched || urlCategoryParam;
  }, [categories, urlCategoryParam]);

  const setCategoryInUrl = (nextCategory) => {
    const nextParams = new URLSearchParams(searchParams);
    if (!nextCategory || nextCategory === 'ALL') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', nextCategory);
    }
    setSearchParams(nextParams, { replace: false });
    setSelectedSkuKey('ALL');
  };

  useEffect(() => {
    document.title =
      category === 'ALL'
        ? 'Laxmisri Jewels — Store'
        : `${category} — Laxmisri Jewels`;
  }, [category]);

  const colors = useMemo(() => {
    const set = new Set(products.map(getColorValue).filter(Boolean));
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const sizes = useMemo(() => {
    const set = new Set(products.map(getSizeValue).filter(Boolean));
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const facetFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const cat = getCategoryValue(p);
      if (category !== 'ALL' && cat.toLowerCase() !== category.toLowerCase()) {
        return false;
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
      const title = getProductTitle(p).toLowerCase();
      const sku = String(p.sku || '').toLowerCase();
      return (
        title.includes(q) ||
        sku.includes(q) ||
        cat.toLowerCase().includes(q) ||
        color.toLowerCase().includes(q) ||
        size.toLowerCase().includes(q)
      );
    });
  }, [products, search, category, colorFilter, sizeFilter, priceFilter]);

  const filtered = useMemo(() => {
    if (selectedSkuKey === 'ALL') return facetFiltered;
    return facetFiltered.filter((p) => getProductKey(p) === selectedSkuKey);
  }, [facetFiltered, selectedSkuKey]);

  const activeFacetCount =
    (priceFilter !== 'ALL' ? 1 : 0) +
    (colorFilter !== 'ALL' ? 1 : 0) +
    (sizeFilter !== 'ALL' ? 1 : 0);

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'ALL' ||
    activeFacetCount > 0 ||
    selectedSkuKey !== 'ALL';

  const resetAllFilters = () => {
    setSearch('');
    setPriceFilter('ALL');
    setColorFilter('ALL');
    setSizeFilter('ALL');
    setSelectedSkuKey('ALL');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('category');
        return next;
      },
      { replace: false }
    );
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

  const renderSkuListBody = (closeDrawer) => (
    <div className="flex-1 divide-y divide-stone-100 overflow-y-auto">
      <button
        type="button"
        onClick={() => {
          setSelectedSkuKey('ALL');
          closeDrawer?.();
        }}
        className={`w-full px-4 py-3 text-left text-xs font-semibold transition cursor-pointer ${
          selectedSkuKey === 'ALL'
            ? 'border-l-4 border-amber-700 bg-amber-50/80 text-amber-950'
            : 'text-stone-600 hover:bg-[#FAF7F2]'
        }`}
      >
        All Matching Pieces ({facetFiltered.length})
      </button>

      {facetFiltered.map((product) => {
        const key = getProductKey(product);
        const active = selectedSkuKey === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => {
              setSelectedSkuKey(key);
              closeDrawer?.();
            }}
            className={`w-full px-4 py-3 text-left transition duration-150 cursor-pointer ${
              active
                ? 'border-l-4 border-amber-700 bg-amber-50/60'
                : 'hover:bg-[#FAF7F2]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-amber-800">
                {product.sku}
              </span>
              <span className="font-semibold text-stone-900">
                ₹{Number(product.price || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-1 text-xs text-stone-700">
              {getProductTitle(product)}
            </p>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF7F2] text-stone-900 selection:bg-amber-200/70">
      <style>{JEWELRY_STYLES}</style>

      <div className="gold-shimmer-bar h-1 w-full bg-gradient-to-r from-amber-800 via-amber-400 to-amber-800" />

      <header className="sticky top-0 z-30 border-b border-amber-900/10 bg-[#FAF7F2]/95 backdrop-blur-md">
        {/* Top Row: Left spacer (desktop) | Centered LOGO | Right Google Sign-in + Cart */}
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5">
          <div className="hidden lg:block" />

          <div className="col-span-2 lg:col-span-1 flex items-center justify-start lg:justify-center">
            <Link
              to="/store"
              onClick={() => setCategoryInUrl('ALL')}
              className="inline-flex items-center gap-2 font-serif text-lg sm:text-2xl font-bold tracking-wide text-stone-900 whitespace-nowrap"
            >
              <img
                src="/logo.png"
                alt="Laxmi Sri Art Jewellers"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full border border-amber-600/30 bg-white object-contain p-0.5"
              />
              <span>
                Laxmisri <span className="text-amber-700 italic">Jewels</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
            {GOOGLE_CLIENT_ID ? (
              <div
                ref={googleBtnRef}
                className="max-w-[150px] overflow-hidden sm:max-w-none"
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
                className="rounded-full border border-stone-300 bg-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium text-stone-700 shadow-2xs transition hover:border-amber-600 hover:text-amber-800 cursor-pointer whitespace-nowrap"
              >
                Google Sign-in
              </button>
            )}

            <Link
              to="/cart"
              className="group inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-amber-50 shadow-sm transition duration-200 hover:bg-amber-800 whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300 transition-transform duration-200 group-hover:scale-110" />
              <span className="hidden xs:inline sm:inline">Cart</span>
              <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-200">
                {totalCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Desktop Row 1: Horizontal Products (SKU) Strip */}
        <div className="hidden lg:block border-t border-amber-900/10 bg-[#FAF7F2]/80">
          <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-6 py-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[11px] font-bold uppercase tracking-wider text-amber-900/70">
              <Gem className="h-3.5 w-3.5 text-amber-700" />
              Products
            </span>

            <button
              type="button"
              onClick={() => setSelectedSkuKey('ALL')}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                selectedSkuKey === 'ALL'
                  ? 'border-stone-900 bg-stone-900 text-amber-100'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500/60'
              }`}
            >
              All ({facetFiltered.length})
            </button>

            {facetFiltered.map((product) => {
              const key = getProductKey(product);
              const active = selectedSkuKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedSkuKey(active ? 'ALL' : key)}
                  title={`${product.sku} — ${getProductTitle(product)}`}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-mono font-medium transition cursor-pointer ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white shadow-2xs'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500/60 hover:text-amber-900'
                  }`}
                >
                  {product.sku}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Row 2 (and Mobile Nav): Full-Width Category Strip */}
        <nav
          aria-label="Jewellery Categories"
          className="border-t border-amber-900/10 bg-white/85"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-3 py-2 sm:px-6 sm:py-2.5">
            <span className="hidden lg:inline-flex shrink-0 items-center gap-1.5 pr-1 text-[11px] font-bold uppercase tracking-wider text-amber-900/70">
              <Layers className="h-3.5 w-3.5 text-amber-700" />
              Category
            </span>

            {categories.map((cat) => {
              const active = category.toLowerCase() === cat.toLowerCase();
              const Icon = getCategoryIcon(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryInUrl(cat)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 sm:px-3.5 text-xs font-semibold tracking-wide transition duration-200 cursor-pointer ${
                    active
                      ? 'border-amber-700 bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-sm'
                      : 'border-stone-200 bg-[#FAF7F2] text-stone-700 hover:border-amber-500/60 hover:bg-amber-50/70 hover:text-amber-900'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-amber-100' : 'text-amber-700'
                    }`}
                  />
                  {cat === 'ALL' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-4 px-3 py-4 sm:px-6 sm:py-5">
        {toast && (
          <div className="animate-jewel-card flex items-center gap-2 rounded-xl border border-amber-300/80 bg-stone-900 px-4 py-3 text-xs sm:text-sm font-medium text-amber-100 shadow-lg">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Searchbar + Filterbars (Price, Color, Size) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 sm:gap-3 rounded-2xl border border-amber-900/10 bg-white p-3 sm:p-3.5 shadow-sm">
          <div className="flex items-center gap-2 lg:w-[340px] xl:w-[380px] shrink-0">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelectedSkuKey('ALL');
                }}
                placeholder="Search rings, necklaces, SKUs..."
                className="w-full rounded-xl border border-stone-200 bg-[#FAF7F2]/60 py-2.5 pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-amber-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileSkuOpen(true)}
              className="inline-flex lg:hidden shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3 py-2.5 text-xs font-semibold text-stone-800 hover:border-amber-500 cursor-pointer"
              aria-label="Open SKU list"
            >
              <ListFilter className="h-4 w-4 text-amber-700" />
              <span>SKUs ({facetFiltered.length})</span>
            </button>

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
              onChange={(e) => {
                setPriceFilter(e.target.value);
                setSelectedSkuKey('ALL');
              }}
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
              onChange={(e) => {
                setColorFilter(e.target.value);
                setSelectedSkuKey('ALL');
              }}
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
              onChange={(e) => {
                setSizeFilter(e.target.value);
                setSelectedSkuKey('ALL');
              }}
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

        {/* Listing Products */}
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
            No jewellery pieces match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map((product, index) => {
              const cardKey = getProductKey(product);
              const title = getProductTitle(product);
              const cat = getCategoryValue(product) || 'Fine Jewelry';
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

      {/* Mobile SKU Drawer */}
      {mobileSkuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product List"
        >
          <button
            type="button"
            onClick={() => setMobileSkuOpen(false)}
            className="flex-1 bg-stone-950/50 backdrop-blur-xs cursor-pointer"
            aria-label="Close SKU drawer"
          />
          <div className="flex h-full w-[82vw] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 bg-[#FAF7F2] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Gem className="h-4 w-4 text-amber-700" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-stone-800">
                  Product List ({facetFiltered.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileSkuOpen(false)}
                className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-200/70 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSkuListBody(() => setMobileSkuOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
}