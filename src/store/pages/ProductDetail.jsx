import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Gem,
  Play,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getAllProducts, getProductBySku } from '../../services/api.js';
import {
  getAvailableStock,
  getProductTitle,
  useCart,
} from '../context/CartContext.jsx';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.5;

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

function getProductTypeValue(product) {
  if (!product || typeof product !== 'object') return '';
  return String(
    product.productType ??
      product.ProductType ??
      product.product_type ??
      product.type ??
      ''
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function hasDetailsUpdated(product) {
  if (!product || typeof product !== 'object') return false;

  const candidates = [
    product.detailsUpdated,
    product['detailsUpdated-true'],
    product.detailsUpdatedTrue,
    product.attributes?.detailsUpdated,
    product.attributes?.['detailsUpdated-true'],
    product.flags?.detailsUpdated,
    product.flags?.['detailsUpdated-true'],
  ];

  const hasDirectFlag = candidates.some(
    (val) => val === true || String(val).trim().toLowerCase() === 'true'
  );
  if (hasDirectFlag) return true;

  const listFields = [product.tags, product.labels, product.collections];
  return listFields.some(
    (arr) =>
      Array.isArray(arr) &&
      arr.some((entry) => {
        const normalized = String(entry).trim().toLowerCase();
        return (
          normalized === 'detailsupdated=true' ||
          normalized === 'detailsupdated-true'
        );
      })
  );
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

const normalizeUrlList = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const toYouTubeEmbedUrl = (safeUrl) => {
  try {
    const u = new URL(safeUrl);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') {
      id = u.pathname.replace(/^\/+/, '').split('/')[0];
    } else if (host.endsWith('youtube.com')) {
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else if (u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2] || '';
      else if (u.pathname.startsWith('/embed/')) id = u.pathname.split('/')[2] || '';
    }
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : '';
  } catch {
    return '';
  }
};

const toGoogleDriveEmbedUrl = (safeUrl) => {
  try {
    const u = new URL(safeUrl);
    if (!u.hostname.toLowerCase().includes('drive.google.com')) return '';
    const fileMatch = u.pathname.match(/\/file\/d\/([^/]+)/);
    const id = fileMatch?.[1] || u.searchParams.get('id') || '';
    return id ? `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview` : '';
  } catch {
    return '';
  }
};

const toInstagramEmbedUrl = (safeUrl) => {
  try {
    const u = new URL(safeUrl);
    if (!u.hostname.toLowerCase().includes('instagram.com')) return '';
    const match = u.pathname.match(/\/(reel|reels|p|tv)\/([^/]+)/i);
    if (!match) return '';
    const kind = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
    return `https://www.instagram.com/${kind}/${encodeURIComponent(match[2])}/embed`;
  } catch {
    return '';
  }
};

export default function ProductDetail() {
  const { sku } = useParams();
  const navigate = useNavigate();
  const { items, addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [brokenImages, setBrokenImages] = useState({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);

  // Similar & Other products state
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [otherProducts, setOtherProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);

  // Lightbox / Zoom Modal state
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const toastTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        setRelatedProducts([]);
        setOtherProducts([]);
        const res = await getProductBySku(sku);
        const item = res?.data;
        if (!active) return;
        setProduct(item || null);
        setActiveMediaIdx(0);
        setBrokenImages({});
        setQty(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // Primary: productType match | Secondary: detailsUpdated=true
  useEffect(() => {
    if (!product) return;
    const targetType = getProductTypeValue(product);

    let active = true;
    (async () => {
      try {
        setRelatedLoading(true);
        const res = await getAllProducts();
        const rawList = Array.isArray(res?.data?.products)
          ? res.data.products
          : Array.isArray(res?.data?.items)
          ? res.data.items
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];

        if (!active) return;

        const candidates = rawList.filter(
          (item) => item?.sku && item.sku !== product.sku
        );

        const sameTypeAll = targetType
          ? candidates.filter(
              (item) => getProductTypeValue(item) === targetType
            )
          : [];

        const sameTypeUpdated = sameTypeAll.filter(hasDetailsUpdated);
        const similar =
          sameTypeUpdated.length > 0 ? sameTypeUpdated : sameTypeAll;

        const similarSkus = new Set(similar.map((item) => item.sku));
        const others = candidates.filter(
          (item) => !similarSkus.has(item.sku) && hasDetailsUpdated(item)
        );

        setRelatedProducts(similar.slice(0, 10));
        setOtherProducts(others.slice(0, 10));
      } catch {
        if (active) {
          setRelatedProducts([]);
          setOtherProducts([]);
        }
      } finally {
        if (active) setRelatedLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [product]);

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

  const images = useMemo(() => {
    const filtered = getCustomerImages(product);
    return filtered.filter((url) => !brokenImages[url]);
  }, [product, brokenImages]);

  const videoItems = useMemo(() => {
    if (!product) return [];
    const list = [];

    normalizeUrlList(product.youtubeVideoUrl).forEach((raw, i) => {
      const url = toSafeExternalUrl(raw);
      if (!url) return;
      list.push({
        id: `yt-${i}`,
        kind: 'video',
        platform: 'YouTube',
        shortLabel: `YT ${i + 1}`,
        label: `YouTube Video ${i + 1}`,
        url,
        embedUrl: toYouTubeEmbedUrl(url),
      });
    });

    normalizeUrlList(product.instagramVideUrl).forEach((raw, i) => {
      const url = toSafeExternalUrl(raw);
      if (!url) return;
      list.push({
        id: `ig-${i}`,
        kind: 'video',
        platform: 'Instagram',
        shortLabel: `IG ${i + 1}`,
        label: `Instagram Reel ${i + 1}`,
        url,
        embedUrl: toInstagramEmbedUrl(url),
      });
    });

    normalizeUrlList(product.googledriveVideoUrl).forEach((raw, i) => {
      const url = toSafeExternalUrl(raw);
      if (!url) return;
      list.push({
        id: `gd-${i}`,
        kind: 'video',
        platform: 'Google Drive',
        shortLabel: `Drive ${i + 1}`,
        label: `Drive Video ${i + 1}`,
        url,
        embedUrl: toGoogleDriveEmbedUrl(url),
      });
    });

    return list;
  }, [product]);

  // Images first, followed by videos inside the same gallery
  const mediaItems = useMemo(() => {
    const imageEntries = images.map((url, idx) => ({
      id: `img-${idx}-${url}`,
      kind: 'image',
      url,
      label: `Image ${idx + 1}`,
    }));
    return [...imageEntries, ...videoItems];
  }, [images, videoItems]);

  const activeMedia = mediaItems[activeMediaIdx] || mediaItems[0] || null;
  const currentImg = activeMedia?.kind === 'image' ? activeMedia.url : '';

  const cartItem = useMemo(
    () => items.find((item) => item.sku === product?.sku) || null,
    [items, product?.sku]
  );
  const isInBag = Boolean(cartItem && Number(cartItem.qty || 0) > 0);

  const resetZoom = () => {
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
    dragRef.current.active = false;
  };

  const openZoomModal = () => {
    if (!currentImg) return;
    resetZoom();
    setZoomOpen(true);
  };

  const closeZoomModal = () => {
    setZoomOpen(false);
    resetZoom();
  };

  const setZoomClamped = (nextZoom) => {
    const clamped = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2)))
    );
    setZoomScale(clamped);
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 });
    }
  };

  const stepImage = (dir) => {
    if (images.length <= 1) return;
    const currentImageIndex = Math.max(0, images.indexOf(currentImg));
    const nextImageIndex =
      (currentImageIndex + dir + images.length) % images.length;
    setActiveMediaIdx(nextImageIndex);
    resetZoom();
  };

  useEffect(() => {
    if (!zoomOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeZoomModal();
      if (e.key === '+' || e.key === '=') setZoomClamped(zoomScale + ZOOM_STEP);
      if (e.key === '-') setZoomClamped(zoomScale - ZOOM_STEP);
      if (e.key === '0') resetZoom();
      if (e.key === 'ArrowLeft') stepImage(-1);
      if (e.key === 'ArrowRight') stepImage(1);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomOpen, zoomScale, currentImg, images]);

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2500);
  };

  const renderProductGrid = (list) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {list.map((rel) => {
        const relImages = getCustomerImages(rel);
        const relImg = relImages[0] || '';
        const relTitle = getProductTitle(rel);
        const relStock = getAvailableStock(rel);
        const relInBag = items.some(
          (ci) => ci.sku === rel.sku && Number(ci.qty || 0) > 0
        );

        return (
          <Link
            key={rel.sku}
            to={`/product/${encodeURIComponent(rel.sku)}`}
            className="group flex flex-col overflow-hidden rounded-xl border border-amber-900/10 bg-[#FAF7F2]/60 transition hover:border-amber-600/40 hover:bg-white hover:shadow-md"
          >
            <div className="relative aspect-square w-full overflow-hidden bg-[#F4EFE6]">
              {relImg ? (
                <img
                  src={relImg}
                  alt={relTitle}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Gem className="h-6 w-6 text-amber-700/40" />
                </div>
              )}
              {relInBag && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-700/95 px-2 py-0.5 text-[10px] font-semibold text-white">
                  <Check className="h-3 w-3" />
                  In Bag
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
              <div>
                <p className="font-mono text-[10px] font-semibold text-amber-800/80">
                  {rel.sku}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold text-stone-900 group-hover:text-amber-900 sm:text-sm">
                  {relTitle}
                </h3>
              </div>

              <div className="mt-2 flex items-center justify-between gap-1">
                <span className="text-sm font-bold text-stone-900">
                  ₹{Number(rel.price || 0).toLocaleString('en-IN')}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    relStock > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {relStock > 0 ? 'In Stock' : 'Sold out'}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );

  const renderSkeletonGrid = () => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-stone-100 bg-[#FAF7F2] p-2.5"
        >
          <div className="aspect-square w-full rounded-lg bg-stone-200/70" />
          <div className="mt-2.5 h-3.5 w-3/4 rounded bg-stone-200/70" />
          <div className="mt-2 h-4 w-1/2 rounded bg-stone-200/70" />
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-amber-900/10 bg-white py-12 shadow-sm">
        <LaxmiLoader
          src="/logo.png"
          label="Loading piece details..."
          variant="halo"
        />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-2xl border border-amber-900/10 bg-white p-8 text-center shadow-sm">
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

  const catalogLinks = normalizeUrlList(product.googledriveCatalogUrl)
    .map((raw, i) => ({
      label: `Catalog ${i + 1}`,
      url: toSafeExternalUrl(raw),
    }))
    .filter((item) => Boolean(item.url));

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

  const handlePointerDown = (e) => {
    if (zoomScale <= 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.originX + dx,
      y: dragRef.current.originY + dy,
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/80 bg-stone-900 px-4 py-3 text-xs font-medium text-amber-100 shadow-lg sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-amber-900/10 bg-white p-4 shadow-sm sm:p-7 lg:grid-cols-12 lg:gap-8">
        {/* Gallery Section (images + videos inside the gallery frame & strip) */}
        <div className="space-y-3 lg:col-span-6">
          {activeMedia?.kind === 'video' ? (
            <div
              className={`relative w-full overflow-hidden rounded-2xl border border-amber-900/10 ${
                activeMedia.platform === 'Instagram'
                  ? 'flex aspect-[4/5] max-h-[620px] items-center justify-center bg-[#FAF7F2]'
                  : 'aspect-square max-h-[540px] bg-stone-950'
              }`}
            >
              {activeMedia.embedUrl ? (
                <iframe
                  key={activeMedia.embedUrl}
                  src={activeMedia.embedUrl}
                  title={activeMedia.label}
                  scrolling={
                    activeMedia.platform === 'Instagram' ? 'no' : 'yes'
                  }
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                  className={
                    activeMedia.platform === 'Instagram'
                      ? 'h-full w-full max-w-[400px] border-0 bg-white'
                      : 'h-full w-full border-0'
                  }
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-amber-100">
                  <Video className="h-8 w-8 text-amber-300" />
                  <p className="text-sm font-medium">{activeMedia.label}</p>
                  <a
                    href={activeMedia.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                  >
                    Open Video
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-stone-950/80 px-2.5 py-1 text-xs font-medium text-amber-100 backdrop-blur-xs">
                {activeMediaIdx + 1} / {mediaItems.length}
              </span>
            </div>
          ) : (
            <div
              onClick={openZoomModal}
              role={currentImg ? 'button' : undefined}
              tabIndex={currentImg ? 0 : undefined}
              onKeyDown={(e) => {
                if (!currentImg) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openZoomModal();
                }
              }}
              aria-label={currentImg ? `Zoom ${title}` : undefined}
              className={`group relative aspect-square max-h-[540px] w-full overflow-hidden rounded-2xl border border-amber-900/10 bg-[#F4EFE6] ${
                currentImg ? 'cursor-zoom-in' : ''
              }`}
            >
              {currentImg ? (
                <img
                  src={currentImg}
                  alt={title}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentImg]: true }))
                  }
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-stone-400">
                  <Gem className="h-8 w-8 text-amber-700/40" />
                  <span>No Image Available</span>
                </div>
              )}

              {currentImg && (
                <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-stone-950/75 px-2.5 py-1 text-xs font-medium text-amber-100 opacity-90 backdrop-blur-xs transition group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5 text-amber-300" />
                  Click to zoom
                </span>
              )}

              {mediaItems.length > 1 && (
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-stone-950/75 px-2.5 py-1 text-xs font-medium text-amber-100 backdrop-blur-xs">
                  {activeMediaIdx + 1} / {mediaItems.length}
                </span>
              )}
            </div>
          )}

          {mediaItems.length > 1 && (
            <div className="flex flex-wrap gap-2.5">
              {mediaItems.map((item, idx) => {
                const isSelected = activeMediaIdx === idx;
                if (item.kind === 'video') {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveMediaIdx(idx)}
                      title={item.label}
                      className={`flex h-16 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 bg-stone-900 px-2 text-amber-100 transition sm:h-20 sm:w-24 ${
                        isSelected
                          ? 'border-amber-500 ring-2 ring-amber-500/25'
                          : 'border-stone-700 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <Play className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="line-clamp-1 text-[10px] font-semibold">
                        {item.shortLabel}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`h-16 w-16 cursor-pointer overflow-hidden rounded-xl border-2 transition sm:h-20 sm:w-20 ${
                      isSelected
                        ? 'border-amber-700 ring-2 ring-amber-500/20'
                        : 'border-stone-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={`${title} thumbnail ${idx + 1}`}
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [item.url]: true,
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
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

            <h1 className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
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

            {(color || size || product.productType || catalogLinks.length > 0) && (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-amber-900/10 bg-[#FAF7F2] p-3.5 text-xs sm:grid-cols-4">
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
                {catalogLinks.length > 0 && (
                  <div>
                    <dt className="uppercase tracking-wider text-stone-500">
                      Catalog
                    </dt>
                    <dd className="mt-0.5 flex flex-wrap gap-1.5">
                      {catalogLinks.map((cat) => (
                        <a
                          key={`${cat.url}-${cat.label}`}
                          href={cat.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-amber-800 underline decoration-amber-700/40 underline-offset-2 transition hover:text-amber-950"
                        >
                          <FolderOpen className="h-3.5 w-3.5 text-amber-700" />
                          {cat.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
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

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={stock <= 0}
                onClick={handleAddToCart}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  added || isInBag
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-gradient-to-r from-amber-700 to-amber-600 text-white shadow-sm hover:from-amber-800 hover:to-amber-700'
                }`}
              >
                {added || isInBag ? (
                  <>
                    <Check className="h-4 w-4" />
                    {added ? 'Added to Bag' : `Added to Bag (${cartItem.qty})`}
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
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-amber-50 shadow-sm transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Book Now
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                {copied ? 'Copied' : 'Share'}
              </button>
            </div>

            {videoItems.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Showcase Videos
                </p>
                <div className="flex flex-wrap gap-2">
                  {videoItems.map((vid) => {
                    const mediaIndex = mediaItems.findIndex(
                      (m) => m.id === vid.id
                    );
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => {
                          if (mediaIndex >= 0) setActiveMediaIdx(mediaIndex);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-700/25 bg-amber-50/60 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        <Video className="h-3.5 w-3.5 text-amber-700" />
                        {vid.label}
                      </button>
                    );
                  })}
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

      {/* Similar Products: primary productType, secondary detailsUpdated=true */}
      {(relatedLoading || relatedProducts.length > 0) && (
        <section className="rounded-2xl border border-amber-900/10 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-amber-900/10 pb-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-stone-900 sm:text-xl">
                Similar Products
              </h2>
              <p className="text-xs text-stone-500">
                {product.productType
                  ? `More ${product.productType} pieces`
                  : `More designs in ${category}`}
              </p>
            </div>
            {product.productType && (
              <Link
                to={`/store?type=${encodeURIComponent(product.productType)}`}
                className="inline-flex items-center gap-1 rounded-full border border-amber-700/25 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                View All
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {relatedLoading
            ? renderSkeletonGrid()
            : renderProductGrid(relatedProducts)}
        </section>
      )}

      {/* Other Products */}
      {(relatedLoading || otherProducts.length > 0) && (
        <section className="rounded-2xl border border-amber-900/10 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-amber-900/10 pb-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-stone-900 sm:text-xl">
                Other Products
              </h2>
              <p className="text-xs text-stone-500">
                Explore more pieces from our collection
              </p>
            </div>
            <Link
              to="/store"
              className="inline-flex items-center gap-1 rounded-full border border-amber-700/25 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              View All
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {relatedLoading ? renderSkeletonGrid() : renderProductGrid(otherProducts)}
        </section>
      )}

      {zoomOpen &&
        currentImg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${title} image zoom`}
            onClick={closeZoomModal}
            className="fixed inset-0 z-[9999] flex flex-col bg-stone-950/95"
          >
            {/* Top Controls */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-3 border-b border-amber-500/20 bg-stone-950 px-4 py-3 text-amber-50 sm:px-6"
            >
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-semibold sm:text-base">
                  {title}
                </p>
                <p className="text-xs text-amber-200/75">
                  SKU: {product.sku}
                  {images.length > 1
                    ? ` • ${Math.max(1, images.indexOf(currentImg) + 1)} / ${images.length}`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setZoomClamped(zoomScale - ZOOM_STEP)}
                  disabled={zoomScale <= MIN_ZOOM}
                  aria-label="Zoom out"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-50 transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>

                <span className="min-w-[3.5rem] text-center font-mono text-xs font-semibold text-amber-200">
                  {Math.round(zoomScale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={() => setZoomClamped(zoomScale + ZOOM_STEP)}
                  disabled={zoomScale >= MAX_ZOOM}
                  aria-label="Zoom in"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-50 transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={resetZoom}
                  disabled={zoomScale === 1 && pan.x === 0 && pan.y === 0}
                  aria-label="Reset zoom"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-50 transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={closeZoomModal}
                  aria-label="Close zoom modal"
                  className="ml-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-amber-400/30 bg-amber-600/90 text-white transition hover:bg-amber-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Canvas */}
            <div
              onWheel={(e) => {
                e.preventDefault();
                setZoomClamped(
                  zoomScale + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP)
                );
              }}
              className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8"
            >
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepImage(-1);
                    }}
                    aria-label="Previous image"
                    className="absolute left-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-stone-900/90 text-amber-100 transition hover:bg-stone-800 sm:left-6"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepImage(1);
                    }}
                    aria-label="Next image"
                    className="absolute right-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-stone-900/90 text-amber-100 transition hover:bg-stone-800 sm:right-6"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <img
                src={currentImg}
                alt={title}
                draggable={false}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragRef.current.active) return;
                  if (zoomScale > 1) {
                    resetZoom();
                  } else {
                    setZoomClamped(2);
                  }
                }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomScale})`,
                }}
                className={`max-h-[80vh] max-w-[90vw] select-none rounded-xl object-contain shadow-2xl transition-transform duration-200 ease-out ${
                  zoomScale > 1
                    ? 'cursor-grab active:cursor-grabbing'
                    : 'cursor-zoom-in'
                }`}
              />
            </div>

            {/* Bottom Thumbnails */}
            {images.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-center gap-2 overflow-x-auto border-t border-amber-500/20 bg-stone-950 px-4 py-3"
              >
                {images.map((url, idx) => (
                  <button
                    key={`zoom-thumb-${url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveMediaIdx(idx);
                      resetZoom();
                    }}
                    className={`h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition sm:h-14 sm:w-14 ${
                      currentImg === url
                        ? 'border-amber-400 ring-2 ring-amber-400/30'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${title} zoom thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}