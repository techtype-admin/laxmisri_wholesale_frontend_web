import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ImagePlus,
  Pencil,
  ExternalLink,
  Package,
} from 'lucide-react';
import { getAllProducts } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import EditProductModal from '../components/modals/products/EditProductModal';
import UploadImagesModal from '../components/modals/products/UploadImagesModal';

const PAGE_SIZE = 15;

const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'uxbvtzq8';
const CLOUDINARY_BASE_FOLDER =
  import.meta.env.VITE_CLOUDINARY_FOLDER || 'laxmisri/products';

const getDisplayTitle = (product) =>
  product?.productName ||
  product?.title ||
  product?.name ||
  product?.sku ||
  'Untitled Product';

const getStockCount = (product) =>
  typeof product?.stockQty === 'number'
    ? product.stockQty
    : Number(product?.stock ?? 0);

const getFallbackImageSrc = (product) => {
  const sku = (product?.sku || '').trim();
  if (!sku) return '';
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,q_auto/${CLOUDINARY_BASE_FOLDER}/${encodeURIComponent(
    sku
  )}/${encodeURIComponent(`${sku}_1`)}`;
};

const getProductImages = (product, fallbackBroken) => {
  const list = Array.isArray(product?.images)
    ? product.images.filter(Boolean)
    : [];
  if (list.length > 0) return list;
  if (fallbackBroken) return [];
  const fallback = getFallbackImageSrc(product);
  return fallback ? [fallback] : [];
};

const getProductKey = (product) => product?._id || product?.sku || '';

export default function Products() {
  const { currentAccent } = useTheme() || {};

  const primaryBtn =
    currentAccent?.primary || 'bg-amber-600 hover:bg-amber-700 text-white';
  const accentText =
    currentAccent?.text || 'text-amber-600 dark:text-amber-400';
  const accentBorder = currentAccent?.border || 'border-amber-500';
  const accentRing = currentAccent?.ring || 'focus:ring-amber-500';
  const accentBadge =
    currentAccent?.badge ||
    'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';

  const [products, setProducts] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [search, setSearch] = useState('');
  const [detailsFilter, setDetailsFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [brokenFallbackKeys, setBrokenFallbackKeys] = useState({});

  const [editingProduct, setEditingProduct] = useState(null);
  const [uploadingProduct, setUploadingProduct] = useState(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getAllProducts();
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
      setProducts(list);
      setBrokenFallbackKeys({});
      setSelectedKey((prev) => {
        if (prev && list.some((p) => getProductKey(p) === prev)) return prev;
        return list[0] ? getProductKey(list[0]) : '';
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => {
    const unique = new Set(
      products
        .map((p) => (p.ProductCategory || p.category || '').trim())
        .filter(Boolean)
    );
    return ['ALL', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (detailsFilter === 'UPDATED' && !Boolean(p.detailsUpdated)) {
        return false;
      }
      if (detailsFilter === 'PENDING' && Boolean(p.detailsUpdated)) {
        return false;
      }

      const cat = (p.ProductCategory || p.category || '').trim();
      const matchesCategory =
        categoryFilter === 'ALL' ||
        cat.toLowerCase() === categoryFilter.toLowerCase();
      if (!matchesCategory) return false;
      if (!q) return true;

      const title = getDisplayTitle(p).toLowerCase();
      const sku = String(p.sku || '').toLowerCase();
      const subCat = String(p.subCategory || '').toLowerCase();
      return (
        title.includes(q) ||
        sku.includes(q) ||
        cat.toLowerCase().includes(q) ||
        subCat.includes(q)
      );
    });
  }, [products, search, detailsFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageProducts = useMemo(
    () =>
      filteredProducts.slice(
        safePage * PAGE_SIZE,
        safePage * PAGE_SIZE + PAGE_SIZE
      ),
    [filteredProducts, safePage]
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    const pages = new Set([
      0,
      totalPages - 1,
      safePage,
      safePage - 1,
      safePage + 1,
    ]);
    return Array.from(pages)
      .filter((p) => p >= 0 && p < totalPages)
      .sort((a, b) => a - b);
  }, [totalPages, safePage]);

  const selectedProduct = useMemo(() => {
    if (filteredProducts.length === 0) return null;
    return (
      filteredProducts.find((p) => getProductKey(p) === selectedKey) ||
      pageProducts[0] ||
      filteredProducts[0]
    );
  }, [filteredProducts, pageProducts, selectedKey]);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [selectedKey]);

  const handleSelectPage = (nextPage) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, nextPage));
    setPage(clamped);
    const firstOnPage = filteredProducts[clamped * PAGE_SIZE];
    if (firstOnPage) {
      setSelectedKey(getProductKey(firstOnPage));
    }
  };

  const selectedImages = useMemo(() => {
    if (!selectedProduct) return [];
    const key = getProductKey(selectedProduct);
    return getProductImages(selectedProduct, Boolean(brokenFallbackKeys[key]));
  }, [selectedProduct, brokenFallbackKeys]);

  const currentHeroImage =
    selectedImages[
      Math.min(activeImageIdx, Math.max(0, selectedImages.length - 1))
    ] || '';

  const upsertProduct = (updated) => {
    if (!updated) return;
    const key = getProductKey(updated);
    if (key) {
      setBrokenFallbackKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setSelectedKey(key);
    }
    setActiveImageIdx(0);
    setProducts((prev) =>
      prev.map((item) =>
        (item.sku && updated.sku && item.sku === updated.sku) ||
        (item._id && updated._id && item._id === updated._id)
          ? updated
          : item
      )
    );
  };

  const links = selectedProduct
    ? [
        { label: 'Amazon', url: selectedProduct.amazonLink },
        { label: 'Flipkart', url: selectedProduct.flipkartLink },
        { label: 'Meesho', url: selectedProduct.meshoLink },
      ].filter((item) => Boolean(item.url))
    : [];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 transition-colors dark:bg-slate-950">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Top Workspace Header & Controls */}
        <div
          className={`rounded-xl border border-slate-200 border-l-4 ${accentBorder} bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Laxmisri Products
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                SKU inspector workspace ({products.length} synced products ·{' '}
                {PAGE_SIZE} per page)
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative min-w-[240px] sm:min-w-[300px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Search SKU, name, or category..."
                  className={`w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
                />
              </div>

              <select
                aria-label="Filter by details updated status"
                value={detailsFilter}
                onChange={(e) => {
                  setDetailsFilter(e.target.value);
                  setPage(0);
                }}
                className={`rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
              >
                <option value="ALL">Details: All</option>
                <option value="UPDATED">Details Updated</option>
                <option value="PENDING">Details Pending</option>
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(0);
                }}
                className={`rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={loadProducts}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {banner && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner('')}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Loading products...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No products match your filter.
          </div>
        ) : (
          /* 3-Pane Workspace: SKU List | Images | Details */
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            {/* Pane 1: Products List with SKU */}
            <aside className="flex max-h-[calc(100vh-13rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Products List with SKU
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${accentBadge}`}
                >
                  {pageProducts.length} / {filteredProducts.length}
                </span>
              </div>

              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {pageProducts.map((product) => {
                  const key = getProductKey(product);
                  const isSelected =
                    selectedProduct && getProductKey(selectedProduct) === key;
                  const title = getDisplayTitle(product);
                  const qty = getStockCount(product);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedKey(key)}
                      className={`w-full px-4 py-3 text-left transition cursor-pointer ${
                        isSelected
                          ? `border-l-4 ${accentBorder} bg-slate-50 dark:bg-slate-800/80`
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-xs font-bold ${accentText}`}
                        >
                          {product.sku || 'NO-SKU'}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            qty === 0
                              ? 'text-red-600 dark:text-red-400'
                              : qty <= 3
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {qty} left
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-sm font-medium text-slate-900 dark:text-white">
                        {title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        ₹{Number(product.price || 0).toLocaleString('en-IN')}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Pagination Footer (< 1 2 ... >) */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/80">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Page {safePage + 1} of {totalPages}
                </span>

                <div className="inline-flex items-center overflow-hidden rounded-md border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    aria-label="Previous SKU page"
                    disabled={safePage === 0}
                    onClick={() => handleSelectPage(safePage - 1)}
                    className="flex h-7 w-7 items-center justify-center border-r border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  {pageNumbers.map((pageIdx, idx) => {
                    const prevIdx = pageNumbers[idx - 1];
                    const showEllipsis = idx > 0 && pageIdx - prevIdx > 1;
                    const isCurrent = pageIdx === safePage;

                    return (
                      <div key={pageIdx} className="inline-flex items-center">
                        {showEllipsis && (
                          <span className="flex h-7 w-6 items-center justify-center border-r border-slate-300 text-[11px] text-slate-400 dark:border-slate-700">
                            …
                          </span>
                        )}
                        <button
                          type="button"
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={() => handleSelectPage(pageIdx)}
                          className={`h-7 min-w-[28px] border-r border-slate-300 px-1.5 text-[11px] font-medium transition dark:border-slate-700 cursor-pointer ${
                            isCurrent
                              ? primaryBtn
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {pageIdx + 1}
                        </button>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    aria-label="Next SKU page"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => handleSelectPage(safePage + 1)}
                    className="flex h-7 w-7 items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </aside>

            {/* Pane 2: Products Images */}
            <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Products Images
                  </h2>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedProduct.sku} — {getDisplayTitle(selectedProduct)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!selectedProduct.sku}
                  onClick={() => setUploadingProduct(selectedProduct)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${primaryBtn}`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Manage Images
                </button>
              </div>

              <div className="relative flex min-h-[340px] sm:min-h-[420px] flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                {currentHeroImage ? (
                  <img
                    src={currentHeroImage}
                    alt={`${getDisplayTitle(selectedProduct)} view ${activeImageIdx + 1}`}
                    onError={() => {
                      const key = getProductKey(selectedProduct);
                      if (
                        !Array.isArray(selectedProduct.images) ||
                        selectedProduct.images.length === 0
                      ) {
                        setBrokenFallbackKeys((prev) => ({
                          ...prev,
                          [key]: true,
                        }));
                      }
                    }}
                    className="max-h-[460px] w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-slate-500">
                    <Package className="h-10 w-10 opacity-60" />
                    <span className="text-xs">No images assigned to this SKU</span>
                  </div>
                )}

                {selectedImages.length > 0 && (
                  <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
                    {Math.min(activeImageIdx + 1, selectedImages.length)} /{' '}
                    {selectedImages.length}
                  </span>
                )}
              </div>

              {selectedImages.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {selectedImages.map((src, idx) => {
                    const active = idx === activeImageIdx;
                    return (
                      <button
                        key={`${src}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition cursor-pointer ${
                          active
                            ? `${accentBorder} ring-2 ring-offset-1 ring-slate-300 dark:ring-slate-700 dark:ring-offset-slate-900`
                            : 'border-slate-200 opacity-70 hover:opacity-100 dark:border-slate-700'
                        }`}
                      >
                        <img
                          src={src}
                          alt={`Thumbnail ${idx + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Pane 3: Products Details */}
            <aside className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Products Details
                </h2>
                <button
                  type="button"
                  disabled={!selectedProduct.sku}
                  onClick={() => setEditingProduct(selectedProduct)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <span className={`font-mono text-xs font-bold ${accentText}`}>
                    {selectedProduct.sku || 'NO-SKU'}
                  </span>
                  <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {getDisplayTitle(selectedProduct)}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div>
                    <p className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
                      Price
                    </p>
                    <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      ₹{Number(selectedProduct.price || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
                      Stock
                    </p>
                    <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      {getStockCount(selectedProduct)} units
                    </p>
                  </div>
                </div>

                <dl className="space-y-2.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Category</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedProduct.ProductCategory ||
                        selectedProduct.category ||
                        'Uncategorized'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Sub-Category</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedProduct.subCategory || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Size / Color</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {[selectedProduct.size, selectedProduct.color]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                    <dd>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          selectedProduct.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {selectedProduct.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Details</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedProduct.detailsUpdated ? 'Updated' : 'Pending'}
                    </dd>
                  </div>
                </dl>

                {selectedProduct.description && (
                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Description
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {selectedProduct.description}
                    </p>
                  </div>
                )}

                {links.length > 0 && (
                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="mb-2 text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Storefront Links
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {links.map((item) => (
                        <a
                          key={item.label}
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {item.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>

      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onUpdated={(updated) => {
          upsertProduct(updated);
          setBanner(`Updated product ${updated?.sku || ''}.`);
        }}
      />

      <UploadImagesModal
        product={uploadingProduct}
        onClose={() => setUploadingProduct(null)}
        onUploaded={(updated, uploadedUrls) => {
          upsertProduct(updated);
          setBanner(
            `Uploaded ${uploadedUrls?.length || 0} image(s) to ${
              updated?.sku || ''
            }.`
          );
        }}
      />
    </div>
  );
}