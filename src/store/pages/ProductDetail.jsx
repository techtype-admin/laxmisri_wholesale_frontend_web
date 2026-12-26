import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  FolderOpen,
  Gem,
  Share2,
  ShoppingBag,
  Sparkles,
  Video,
} from 'lucide-react';
import { getProductBySku } from '../../services/api.js';
import {
  getAvailableStock,
  getProductTitle,
  useCart,
} from '../context/CartContext.jsx';
import {
  getCustomerImages,
  shareProductLink,
} from '../layout/StoreHome.jsx';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

const DETAIL_STYLES = `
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
      rgba(251, 191, 36, 0.45),
      transparent
    );
    animation: goldShimmer 3.6s ease-in-out infinite;
  }
`;

const toSafeExternalUrl = (raw) => {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : '';
  } catch {
    return '';
  }
};

export default function ProductDetail() {
  const { sku } = useParams();
  const navigate = useNavigate();
  const { addToCart, totalCount } = useCart();

  const [product, setProduct] = useState(null);
  const [activeImg, setActiveImg] = useState('');
  const [brokenImages, setBrokenImages] = useState({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);

  const toastTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const res = await getProductBySku(sku);
        const item = res?.data;
        if (!active) return;
        setProduct(item || null);
        const imgs = getCustomerImages(item);
        setActiveImg(imgs[0] || '');
        setBrokenImages({});
        setQty(1);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sku]);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (product) {
      document.title = `${getProductTitle(product)} — Laxmisri Jewels`;
    }
  }, [product]);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2500);
  };

  const images = useMemo(() => {
    const filtered = getCustomerImages(product);
    return filtered.filter((url) => !brokenImages[url]);
  }, [product, brokenImages]);

  const currentImg =
    activeImg && images.includes(activeImg) ? activeImg : images[0] || '';

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
        <style>{DETAIL_STYLES}</style>
        <div className="gold-shimmer-bar h-1 w-full bg-gradient-to-r from-amber-800 via-amber-400 to-amber-800" />
        <div className="mx-auto flex min-h-[calc(100vh-4px)] max-w-[1440px] items-center justify-center px-4">
          <LaxmiLoader
            src="/logo.png"
            label="Loading piece details..."
            variant="halo"
          />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-4 py-12 text-stone-900">
        <div className="mx-auto max-w-xl rounded-2xl border border-amber-900/10 bg-white p-8 text-center shadow-sm">
          <Gem className="mx-auto mb-3 h-8 w-8 text-amber-700/60" />
          <p className="font-serif text-lg font-semibold text-stone-900">
            {error || 'Product not found'}
          </p>
          <Link
            to="/store"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-700 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-amber-800 hover:to-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  const title = getProductTitle(product);
  const category =
    product.ProductCategory || product.category || 'Fine Jewelry';
  const color = product.ProductColor || product.color || '';
  const size = product.ProductSize || product.size || '';
  const stock = getAvailableStock(product);
  const collections = Array.isArray(product.collections)
    ? product.collections.filter(Boolean)
    : [];

  const catalogLinks = (
    Array.isArray(product.googledriveCatalogUrl)
      ? product.googledriveCatalogUrl
      : product.googledriveCatalogUrl
      ? [product.googledriveCatalogUrl]
      : []
  )
    .map((raw, i) => ({
      label: `Catalog ${i + 1}`,
      url: toSafeExternalUrl(raw),
    }))
    .filter((item) => Boolean(item.url));

  const videoLinks = [
    ...(Array.isArray(product.instagramVideUrl)
      ? product.instagramVideUrl.map((url, i) => ({
          label: `Instagram Reel ${i + 1}`,
          url: toSafeExternalUrl(url),
        }))
      : []),
    ...(Array.isArray(product.youtubeVideoUrl)
      ? product.youtubeVideoUrl.map((url, i) => ({
          label: `YouTube Video ${i + 1}`,
          url: toSafeExternalUrl(url),
        }))
      : []),
    ...(Array.isArray(product.googledriveVideoUrl)
      ? product.googledriveVideoUrl.map((url, i) => ({
          label: `Drive Preview ${i + 1}`,
          url: toSafeExternalUrl(url),
        }))
      : []),
  ].filter((v) => Boolean(v.url));

  const marketLinks = [
    { label: 'Amazon', url: toSafeExternalUrl(product.amazonLink) },
    { label: 'Flipkart', url: toSafeExternalUrl(product.flipkartLink) },
    { label: 'Meesho', url: toSafeExternalUrl(product.meshoLink) },
  ].filter((item) => Boolean(item.url));

  const handleAddToCart = () => {
    addToCart(product, qty);
    setAdded(true);
    showToast(`Added ${qty} × ${product.sku} to your jewellery bag`);
    window.setTimeout(() => setAdded(false), 1400);
  };

  const handleBuyNow = () => {
    addToCart(product, qty);
    navigate('/checkout');
  };

  const handleShare = async () => {
    await shareProductLink(product, showToast);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF7F2] text-stone-900 selection:bg-amber-200/70">
      <style>{DETAIL_STYLES}</style>

      <div className="gold-shimmer-bar h-1 w-full bg-gradient-to-r from-amber-800 via-amber-400 to-amber-800" />

      <header className="sticky top-0 z-30 border-b border-amber-900/10 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              to="/store"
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

            <Link
              to="/store"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-700" />
              All Products
            </Link>
          </div>

          <Link
            to="/cart"
            className="group inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-50 shadow-sm transition hover:bg-amber-800 whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4 text-amber-300 transition-transform group-hover:scale-110" />
            <span>Cart</span>
            <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-200">
              {totalCount}
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-5 px-3 py-5 sm:px-6 sm:py-7">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300/80 bg-stone-900 px-4 py-3 text-xs sm:text-sm font-medium text-amber-100 shadow-lg">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{toast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-amber-900/10 bg-white p-4 sm:p-7 shadow-sm lg:grid-cols-12 lg:gap-8">
          {/* Gallery */}
          <div className="space-y-3 lg:col-span-6">
            <div className="relative aspect-square max-h-[540px] w-full overflow-hidden rounded-2xl border border-amber-900/10 bg-[#F4EFE6]">
              {currentImg ? (
                <img
                  src={currentImg}
                  alt={title}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentImg]: true }))
                  }
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-stone-400">
                  <Gem className="h-8 w-8 text-amber-700/40" />
                  <span>No Image Available</span>
                </div>
              )}

              {images.length > 1 && (
                <span className="absolute bottom-3 right-3 rounded-full bg-stone-950/75 px-2.5 py-1 text-xs font-medium text-amber-100 backdrop-blur-xs">
                  {Math.max(1, images.indexOf(currentImg) + 1)} / {images.length}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-2.5">
                {images.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImg(url)}
                    className={`h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                      currentImg === url
                        ? 'border-amber-700 ring-2 ring-amber-500/20'
                        : 'border-stone-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${title} thumbnail ${idx + 1}`}
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [url]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details & Booking */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-amber-50 px-3 py-1 font-mono font-bold text-amber-900 ring-1 ring-amber-600/20">
                  SKU: {product.sku}
                </span>
                <span className="rounded-full bg-[#FAF7F2] px-3 py-1 font-semibold text-stone-700 ring-1 ring-stone-200/80">
                  {category}
                </span>
                {collections.map((col) => (
                  <span
                    key={col}
                    className="rounded-full border border-amber-700/20 bg-amber-50/50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                  >
                    {col}
                  </span>
                ))}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                {title}
              </h1>

              <div className="flex flex-wrap items-baseline gap-4 border-b border-stone-100 pb-4">
                <span className="text-3xl font-bold tracking-tight text-stone-900">
                  ₹{Number(product.price || 0).toLocaleString('en-IN')}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                    stock > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      stock > 0 ? 'bg-emerald-600' : 'bg-rose-500'
                    }`}
                  />
                  {stock > 0 ? `In Stock (${stock})` : 'Sold out'}
                </span>
              </div>

              {(color || size || product.productType) && (
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-[#FAF7F2] p-3.5 text-xs border border-amber-900/10">
                  {product.productType && (
                    <div>
                      <dt className="uppercase tracking-wider text-stone-500">
                        Type
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-900">
                        {product.productType}
                      </dd>
                    </div>
                  )}
                  {color && (
                    <div>
                      <dt className="uppercase tracking-wider text-stone-500">
                        Color / Finish
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-900">
                        {color}
                      </dd>
                    </div>
                  )}
                  {size && (
                    <div>
                      <dt className="uppercase tracking-wider text-stone-500">
                        Size
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-900">
                        {size}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {product.description && (
                <p className="text-sm leading-relaxed text-stone-600">
                  {product.description}
                </p>
              )}
            </div>

            <div className="space-y-4 border-t border-amber-900/10 pt-5">
              {stock > 0 && (
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="detail-qty"
                    className="text-xs font-bold uppercase tracking-wider text-stone-600"
                  >
                    Quantity
                  </label>
                  <input
                    id="detail-qty"
                    type="number"
                    min={1}
                    max={stock}
                    value={qty}
                    onChange={(e) =>
                      setQty(
                        Math.min(
                          stock,
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      )
                    }
                    className="w-24 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3 py-2 text-sm font-semibold text-stone-900 focus:border-amber-600 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={handleAddToCart}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                    added
                      ? 'bg-emerald-700 text-white'
                      : 'bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-sm hover:from-amber-800 hover:to-amber-700'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={handleBuyNow}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-amber-50 shadow-sm transition hover:bg-amber-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Book Now
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                  {copied ? 'Copied' : 'Share'}
                </button>
              </div>

              {catalogLinks.length > 0 && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Google Drive Catalog
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {catalogLinks.map((cat) => (
                      <a
                        key={`${cat.url}-${cat.label}`}
                        href={cat.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/25 bg-amber-50/70 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-amber-700" />
                        {cat.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {videoLinks.length > 0 && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Showcase Videos
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {videoLinks.map((vid) => (
                      <a
                        key={`${vid.url}-${vid.label}`}
                        href={vid.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/25 bg-amber-50/60 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        <Video className="h-3.5 w-3.5 text-amber-700" />
                        {vid.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {marketLinks.length > 0 && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Also Listed On
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {marketLinks.map((item) => (
                      <a
                        key={item.label}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900"
                      >
                        {item.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}