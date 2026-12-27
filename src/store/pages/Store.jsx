import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  Gem,
  Sparkles,
  Share2,
  Check,
  Eye,
} from 'lucide-react';
import { getAllProducts } from '../../services/api.js';
import { PRODUCT_TYPES } from '../../utils/enums.js';
import {
  getAvailableStock,
  getProductTitle,
  useCart,
} from '../context/CartContext.jsx';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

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

function buildProductShareUrl(sku) {
  return `${window.location.origin}/product/${encodeURIComponent(sku)}`;
}

function isVerificationImage(url, sku) {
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

function getCustomerImages(product) {
  const list = Array.isArray(product?.images) ? product.images : [];
  return list
    .map((url) => String(url || '').trim())
    .filter((url) => url && !isVerificationImage(url, product?.sku));
}

async function shareProductLink(product, onFeedback) {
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

const getProductTypeValue = (product) => (product?.productType || '').trim();

const getProductSubTypeValue = (product) =>
  (product?.productSubType || '').trim();

const getColorValue = (product) =>
  (product?.ProductColor || product?.color || product?.Color || '').trim();

const getSizeValue = (product) =>
  (product?.ProductSize || product?.size || product?.Size || '').trim();

const getProductKey = (product) => product?._id || product?.sku || '';

export default function Store() {
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTypeParam = (searchParams.get('type') || '').trim();
  const urlSubTypeParam = (searchParams.get('subtype') || '').trim();
  const search = (searchParams.get('q') || '').trim();
  const priceFilter = searchParams.get('price') || 'ALL';
  const colorFilter = searchParams.get('color') || 'ALL';
  const sizeFilter = searchParams.get('size') || 'ALL';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [openMenuType, setOpenMenuType] = useState(null);
  const [menuPos] = useState({ top: 0, left: 0 });

  const [toast, setToast] = useState('');
  const [sharedSku, setSharedSku] = useState('');
  const [addedSku, setAddedSku] = useState('');
  const [brokenImageKeys, setBrokenImageKeys] = useState({});

  const toastTimerRef = useRef(null);
  const menuRef = useRef(null);

  const navGroups = useMemo(() => {
    const list = Array.isArray(PRODUCT_TYPES) ? PRODUCT_TYPES : [];
    return list
      .map((entry) => {
        const type = String(entry?.type || '').trim();
        if (!type) return null;
        const subtypes = Array.isArray(entry?.subtypes)
          ? [
              ...new Set(
                entry.subtypes.map((s) => String(s).trim()).filter(Boolean)
              ),
            ]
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
          const raw = Array.isArray(res)
            ? res
            : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.products)
            ? res.products
            : [];
          setProducts(raw.filter(isProductUpdated));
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

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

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

  const resetAllFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    ['q', 'price', 'color', 'size', 'type', 'subtype'].forEach((k) =>
      nextParams.delete(k)
    );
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

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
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

  const activeDropdownGroup = useMemo(
    () => navGroups.find((g) => g.type === openMenuType) || null,
    [navGroups, openMenuType]
  );

  return (
    <div className="space-y-4">
      <style>{JEWELRY_STYLES}</style>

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
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wide text-amber-900 hover:bg-amber-50"
            >
              All {activeDropdownGroup.type}
            </button>
            <div className="my-1 border-t border-stone-100" />
            <ul className="max-h-64 space-y-0.5 overflow-y-auto">
              {activeDropdownGroup.subtypes.map((sub) => (
                <li key={sub}>
                  <button
                    type="button"
                    onClick={() => setTypeFilterInUrl(activeDropdownGroup.type, sub)}
                    className="w-full cursor-pointer rounded-lg px-3 py-1.5 text-left text-xs font-medium text-stone-700 hover:bg-[#FAF7F2] hover:text-amber-900"
                  >
                    {sub}
                  </button>
                </li>
              ))}
            </ul>
          </div>,
          document.body
        )}

      {toast && (
        <div className="animate-jewel-card flex items-center gap-2 rounded-xl border border-amber-300/80 bg-stone-900 px-4 py-3 text-xs font-medium text-amber-100 shadow-lg sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{toast}</span>
        </div>
      )}

      {selectedType !== 'ALL' && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
          <button
            type="button"
            onClick={() => setTypeFilterInUrl('ALL', 'ALL')}
            className="cursor-pointer hover:text-amber-800"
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
        <div className="space-y-3 rounded-2xl border border-amber-900/10 bg-white p-12 text-center text-sm text-stone-500 shadow-sm">
          <p>No updated jewellery pieces match your current filters.</p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex cursor-pointer items-center justify-center rounded-full border border-amber-700/25 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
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
                style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                className="animate-jewel-card group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-xl hover:shadow-amber-950/10"
              >
                <div className="min-w-0">
                  <Link
                    to={`/product/${encodeURIComponent(product.sku)}`}
                    className="relative block h-40 w-full overflow-hidden bg-[#F4EFE6] sm:h-52 md:h-56"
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

                    <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-stone-900 opacity-0 shadow-sm backdrop-blur-xs transition duration-300 group-hover:opacity-100 sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-[11px]">
                      <Eye className="h-3 w-3 text-amber-700" />
                      <span className="hidden sm:inline">Inspect Piece</span>
                    </span>

                    {customerImages.length > 1 && (
                      <span className="absolute bottom-2 right-2 rounded-full bg-stone-950/75 px-2 py-0.5 text-[10px] font-medium text-amber-100 backdrop-blur-xs sm:bottom-3 sm:right-3 sm:px-2.5 sm:text-[11px]">
                        +{customerImages.length - 1} views
                      </span>
                    )}
                  </Link>

                  <div className="p-2.5 sm:p-4">
                    <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs">
                      <span className="truncate font-mono font-semibold text-amber-800">
                        {product.sku}
                      </span>
                      <span className="max-w-[55%] truncate rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-medium text-stone-600 ring-1 ring-stone-200/80 sm:max-w-none sm:px-2.5 sm:text-[11px]">
                        {cat}
                      </span>
                    </div>

                    <Link
                      to={`/product/${encodeURIComponent(product.sku)}`}
                      className="mt-1.5 block line-clamp-2 font-serif text-sm font-semibold text-stone-900 transition hover:text-amber-800 sm:text-base"
                    >
                      {title}
                    </Link>

                    {metaTags.length > 0 && (
                      <p className="mt-1 truncate text-[11px] text-stone-500 sm:text-xs">
                        {metaTags.join(' · ')}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1 border-t border-stone-100 pt-2 sm:mt-3 sm:pt-2.5">
                      <span className="text-sm font-bold tracking-tight text-stone-900 sm:text-lg">
                        ₹{Number(product.price || 0).toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold sm:text-xs ${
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

                <div className="flex flex-col gap-1.5 border-t border-amber-900/10 bg-[#FAF7F2]/70 p-2.5 sm:flex-row sm:gap-2 sm:p-3">
                  <button
                    type="button"
                    disabled={stock <= 0}
                    onClick={() => handleAddToCart(product)}
                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                      isAdded
                        ? 'bg-emerald-700 text-white'
                        : 'bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-2xs hover:from-amber-800 hover:to-amber-700'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>

                  {/* <button
                    type="button"
                    onClick={() => handleShare(product)}
                    aria-label={`Share ${product.sku}`}
                    className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-800"
                  >
                    {isShared ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isShared ? 'Copied' : 'Share'}</span>
                  </button> */}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}