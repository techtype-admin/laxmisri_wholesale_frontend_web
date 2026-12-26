import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Package,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getAllProducts } from '../services/api';
import { useTheme } from '../context/ThemeContext';

const PAGE_SIZE = 15;

const getStockCount = (product) =>
  typeof product.stockQty === 'number'
    ? product.stockQty
    : Number(product.stock ?? 0);

const getDisplayTitle = (product) =>
  product.productName ||
  product.title ||
  product.name ||
  product.sku ||
  'Untitled Product';

const getCategoryValue = (product) =>
  (product.ProductCategory || product.category || '').trim();

const getSubCategoryValue = (product) =>
  (product.subCategory || product.SubCategory || '').trim();

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function Dashboard() {
  const { currentAccent } = useTheme() || {};
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [subCategoryFilter, setSubCategoryFilter] = useState('ALL');
  const [priceFilter, setPriceFilter] = useState('ALL');
  const [page, setPage] = useState(0);

  const primaryBtn =
    currentAccent?.primary || 'bg-amber-600 hover:bg-amber-700 text-white';
  const accentText =
    currentAccent?.text || 'text-amber-600 dark:text-amber-400';
  const accentBorder = currentAccent?.border || 'border-amber-500';
  const accentRing = currentAccent?.ring || 'focus:ring-amber-500';
  const accentBadge =
    currentAccent?.badge ||
    'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';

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
    } catch (err) {
      setError(err?.message || 'Failed to load dashboard products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => {
    const unique = new Set(products.map(getCategoryValue).filter(Boolean));
    return ['ALL', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const subCategories = useMemo(() => {
    const unique = new Set(
      products
        .filter((p) => {
          if (categoryFilter === 'ALL') return true;
          return (
            getCategoryValue(p).toLowerCase() === categoryFilter.toLowerCase()
          );
        })
        .map(getSubCategoryValue)
        .filter(Boolean)
    );
    return ['ALL', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [products, categoryFilter]);

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalStock = products.reduce(
      (sum, p) => sum + Math.max(0, getStockCount(p)),
      0
    );
    const updatedCount = products.filter((p) => Boolean(p.detailsUpdated)).length;
    const lowStockCount = products.filter((p) => {
      const qty = getStockCount(p);
      return qty > 0 && qty <= 3;
    }).length;

    return { totalProducts, totalStock, updatedCount, lowStockCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    return products.filter((p) => {
      const qty = getStockCount(p);
      if (activeFilter === 'UPDATED' && !p.detailsUpdated) return false;
      if (activeFilter === 'LOW' && !(qty > 0 && qty <= 3)) return false;

      const cat = getCategoryValue(p);
      if (
        categoryFilter !== 'ALL' &&
        cat.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }

      const subCat = getSubCategoryValue(p);
      if (
        subCategoryFilter !== 'ALL' &&
        subCat.toLowerCase() !== subCategoryFilter.toLowerCase()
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
      const title = getDisplayTitle(p).toLowerCase();
      const sku = String(p.sku || '').toLowerCase();
      return (
        title.includes(q) ||
        sku.includes(q) ||
        cat.toLowerCase().includes(q) ||
        subCat.toLowerCase().includes(q)
      );
    });
  }, [
    products,
    activeFilter,
    categoryFilter,
    subCategoryFilter,
    priceFilter,
    search,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filteredProducts.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    const pages = new Set([0, totalPages - 1, safePage, safePage - 1, safePage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 0 && p < totalPages)
      .sort((a, b) => a - b);
  }, [totalPages, safePage]);

  const selectFilter = (nextFilter) => {
    setActiveFilter(nextFilter);
    setPage(0);
  };

  const hasRowFilters =
    search.trim() !== '' ||
    categoryFilter !== 'ALL' ||
    subCategoryFilter !== 'ALL' ||
    priceFilter !== 'ALL';

  const resetRowFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setSubCategoryFilter('ALL');
    setPriceFilter('ALL');
    setPage(0);
  };

  const kpiCards = [
    {
      key: 'ALL',
      label: 'Total Products',
      value: stats.totalProducts,
      sub: `${stats.totalStock} units in stock`,
      icon: Package,
      accent: accentBadge,
      activeRing: `${accentBorder} ring-1 ring-current`,
    },
    {
      key: 'UPDATED',
      label: 'Updated Products',
      value: stats.updatedCount,
      sub: 'Details completed',
      icon: CheckCircle2,
      accent:
        'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/40 dark:text-emerald-300',
      activeRing: 'border-emerald-600 ring-1 ring-emerald-600',
    },
    {
      key: 'LOW',
      label: 'Low Stock',
      value: stats.lowStockCount,
      sub: '1 – 3 units left',
      icon: AlertTriangle,
      accent:
        'text-amber-700 bg-amber-50 dark:bg-amber-900/40 dark:text-amber-300',
      activeRing: 'border-amber-600 ring-1 ring-amber-600',
    },
  ];

  const filterLabel = {
    ALL: 'All Products',
    UPDATED: 'Updated Products',
    LOW: 'Low Stock Products',
  }[activeFilter];

  const selectClass = `rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`;

  return (
    <div className="min-h-screen bg-slate-50 p-6 transition-colors dark:bg-slate-950">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header Bar */}
        <div
          className={`flex flex-col justify-between gap-4 border-l-4 ${accentBorder} bg-white p-5 shadow-sm dark:bg-slate-900 sm:flex-row sm:items-center`}
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Dashboard
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Inventory overview, stock alerts, and product update status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadProducts}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <Link
              to="/products"
              className={`rounded px-3.5 py-2 text-sm font-medium transition ${primaryBtn}`}
            >
              Manage Products
            </Link>
            <Link
              to="/store"
              className="rounded border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              View Store
            </Link>
          </div>
        </div>

        {/* 3 Summary KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            const isSelected = activeFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => selectFilter(card.key)}
                className={`flex items-center justify-between rounded-lg border bg-white p-5 text-left shadow-sm transition dark:bg-slate-900 cursor-pointer ${
                  isSelected
                    ? card.activeRing
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
                    {loading ? '—' : card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {card.sub}
                  </p>
                </div>
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${card.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Product Details Table Panel */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {filterLabel}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {pageItems.length} of {filteredProducts.length} item(s) ·{' '}
                {PAGE_SIZE} per page
              </p>
            </div>
            <div className="flex items-center gap-3">
              {hasRowFilters && (
                <button
                  type="button"
                  onClick={resetRowFilters}
                  className="text-xs font-medium text-slate-500 hover:underline dark:text-slate-400 cursor-pointer"
                >
                  Reset filters
                </button>
              )}
              {activeFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => selectFilter('ALL')}
                  className={`text-xs font-medium hover:underline cursor-pointer ${accentText}`}
                >
                  Clear KPI filter
                </button>
              )}
            </div>
          </div>

          {/* Search Bar + Category, SubCategory & Price Filter Row */}
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search by SKU, product name, category, or sub-category..."
                className={`w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
              <select
                aria-label="Filter by Category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setSubCategoryFilter('ALL');
                  setPage(0);
                }}
                className={selectClass}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'Category: All' : cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by SubCategory"
                value={subCategoryFilter}
                onChange={(e) => {
                  setSubCategoryFilter(e.target.value);
                  setPage(0);
                }}
                className={selectClass}
              >
                {subCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub === 'ALL' ? 'SubCategory: All' : sub}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Price"
                value={priceFilter}
                onChange={(e) => {
                  setPriceFilter(e.target.value);
                  setPage(0);
                }}
                className={selectClass}
              >
                <option value="ALL">Price: All</option>
                <option value="UNDER_1000">Under ₹1,000</option>
                <option value="1000_3000">₹1,000 – ₹3,000</option>
                <option value="3000_5000">₹3,000 – ₹5,000</option>
                <option value="ABOVE_5000">Above ₹5,000</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              Loading inventory from backend...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 sm:flex-row">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadProducts}
                className="rounded border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/40 dark:text-red-200 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : pageItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              No products match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Image</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Created At</th>
                    <th className="px-4 py-3">Updated At</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pageItems.map((product) => {
                    const title = getDisplayTitle(product);
                    const qty = getStockCount(product);
                    const category = getCategoryValue(product) || 'Uncategorized';
                    const subCategory = getSubCategoryValue(product);
                    const isUpdated = Boolean(product.detailsUpdated);
                    const thumb =
                      Array.isArray(product.images) && product.images[0]
                        ? product.images[0]
                        : '';
                    const createdAt = product.createdAt || product.created_at;
                    const updatedAt = product.updatedAt || product.updated_at;

                    return (
                      <tr
                        key={product._id || product.sku}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-100 text-[10px] text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              'No Img'
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                          <span className={accentText}>{product.sku}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {title}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          <div>{category}</div>
                          {subCategory && (
                            <div className="text-xs text-slate-400 dark:text-slate-500">
                              {subCategory}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          ₹{Number(product.price || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              qty === 0
                                ? 'text-red-600 dark:text-red-400'
                                : qty <= 3
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {qty === 0 ? 'Out of stock' : `${qty} in stock`}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isUpdated
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {isUpdated ? 'Updated' : 'Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(createdAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(updatedAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/product/${encodeURIComponent(product.sku)}`}
                            className="inline-block rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination (< 1 2 ... >) */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Page {safePage + 1} of {totalPages}
            </span>

            <div className="inline-flex items-center overflow-hidden rounded-md border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                aria-label="Previous page"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="flex h-8 w-9 items-center justify-center border-r border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {pageNumbers.map((pageIdx, idx) => {
                const prevIdx = pageNumbers[idx - 1];
                const showEllipsis = idx > 0 && pageIdx - prevIdx > 1;
                const isCurrent = pageIdx === safePage;

                return (
                  <div key={pageIdx} className="inline-flex items-center">
                    {showEllipsis && (
                      <span className="flex h-8 w-8 items-center justify-center border-r border-slate-300 text-xs text-slate-400 dark:border-slate-700">
                        …
                      </span>
                    )}
                    <button
                      type="button"
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => setPage(pageIdx)}
                      className={`h-8 min-w-[36px] border-r border-slate-300 px-2.5 text-xs font-medium transition dark:border-slate-700 cursor-pointer ${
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
                aria-label="Next page"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="flex h-8 w-9 items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}