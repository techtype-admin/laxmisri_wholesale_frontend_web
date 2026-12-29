import { useEffect, useMemo, useState } from 'react';
import { updateProductBySku } from '../../../services/api';
import { useTheme } from '../../../context/ThemeContext';
import { PRODUCT_TYPES } from '../../../utils/enums';

const INITIAL_FORM = {
  productName: '',
  productType: '',
  productSubType: '',
  ProductCategory: '',
  ProductSubCategory: '',
  ProductColor: '',
  ProductSize: '',
  detailsUpdated: false,
  collections: '',
  Remarks: '',
  description: '',
  amazonLink: '',
  flipkartLink: '',
  meshoLink: '',
  instagramVideUrl: '',
  youtubeVideoUrl: '',
  googledriveVideoUrl: '',
  googledriveCatalogUrl: '',
};

export default function EditProductModal({ product, onClose, onUpdated }) {
  const { currentAccent } = useTheme() || {};

  const primaryBtn =
    currentAccent?.primary || 'bg-amber-600 hover:bg-amber-700 text-white';
  const accentBorder = currentAccent?.border || 'border-amber-500';
  const accentRing = currentAccent?.ring || 'focus:ring-amber-500';
  const accentBadge =
    currentAccent?.badge ||
    'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';

  const [form, setForm] = useState(INITIAL_FORM);
  const [imageItems, setImageItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const normalizedTypes = useMemo(() => {
    const list = Array.isArray(PRODUCT_TYPES) ? PRODUCT_TYPES : [];
    return list
      .map((entry) => {
        if (typeof entry === 'string') {
          const t = entry.trim();
          return t ? { type: t, subtypes: [] } : null;
        }
        const typeName = String(entry?.type || '').trim();
        if (!typeName) return null;
        const rawSubs = Array.isArray(entry?.subtypes) ? entry.subtypes : [];
        const subtypes = [
          ...new Set(rawSubs.map((s) => String(s).trim()).filter(Boolean)),
        ];
        return { type: typeName, subtypes };
      })
      .filter(Boolean);
  }, []);

  const typeOptions = useMemo(
    () => normalizedTypes.map((entry) => entry.type),
    [normalizedTypes]
  );

  const subTypeOptions = useMemo(() => {
    const matched = normalizedTypes.find(
      (entry) =>
        entry.type.toLowerCase() === form.productType.trim().toLowerCase()
    );
    const base = matched ? matched.subtypes : [];
    if (
      form.productSubType &&
      !base.some(
        (s) => s.toLowerCase() === form.productSubType.trim().toLowerCase()
      )
    ) {
      return [form.productSubType, ...base];
    }
    return base;
  }, [normalizedTypes, form.productType, form.productSubType]);

  useEffect(() => {
    if (!product) return;
    setForm({
      productName: product.productName || product.title || '',
      productType: product.productType ? String(product.productType).trim() : '',
      productSubType: product.productSubType
        ? String(product.productSubType).trim()
        : '',
      ProductCategory: product.ProductCategory || '',
      ProductSubCategory: product.ProductSubCategory || '',
      ProductColor: product.ProductColor || '',
      ProductSize: product.ProductSize || '',
      detailsUpdated: Boolean(product.detailsUpdated),
      collections: Array.isArray(product.collections)
        ? product.collections.join(', ')
        : '',
      Remarks: product.Remarks || '',
      description: product.description || '',
      amazonLink: product.amazonLink || '',
      flipkartLink: product.flipkartLink || '',
      meshoLink: product.meshoLink || '',
      instagramVideUrl: Array.isArray(product.instagramVideUrl)
        ? product.instagramVideUrl.join(', ')
        : product.instagramVideUrl || '',
      youtubeVideoUrl: Array.isArray(product.youtubeVideoUrl)
        ? product.youtubeVideoUrl.join(', ')
        : product.youtubeVideoUrl || '',
      googledriveVideoUrl: Array.isArray(product.googledriveVideoUrl)
        ? product.googledriveVideoUrl.join(', ')
        : product.googledriveVideoUrl || '',
      googledriveCatalogUrl: Array.isArray(product.googledriveCatalogUrl)
        ? product.googledriveCatalogUrl.join(', ')
        : product.googledriveCatalogUrl || '',
    });

    const initialExisting = Array.isArray(product.images)
      ? product.images.filter(Boolean).map((url, idx) => ({
          id: `existing-${idx}-${url}`,
          kind: 'existing',
          url,
        }))
      : [];

    setImageItems(initialExisting);
    setError('');
  }, [product]);

  useEffect(() => {
    return () => {
      imageItems.forEach((item) => {
        if (item.kind === 'new' && item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
    };
  }, [imageItems]);

  if (!product) return null;

  const toArrayJson = (str) =>
    JSON.stringify(
      String(str || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      if (name === 'productType') {
        const matched = normalizedTypes.find((entry) => entry.type === value);
        const keepSub =
          matched &&
          matched.subtypes.some(
            (s) => s.toLowerCase() === prev.productSubType.toLowerCase()
          );
        return {
          ...prev,
          productType: value,
          productSubType: keepSub ? prev.productSubType : '',
        };
      }
      return {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      };
    });
  };

  const handleAddFiles = (e) => {
    setError('');
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;

    const remainingSlots = Math.max(0, 5 - imageItems.length);
    const toAdd = picked.slice(0, remainingSlots).map((file, idx) => ({
      id: `new-${Date.now()}-${idx}-${file.name}`,
      kind: 'new',
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    if (picked.length > remainingSlots) {
      setError('Maximum of 5 images allowed per product.');
    }

    setImageItems((prev) => [...prev, ...toAdd]);
    e.target.value = '';
  };

  const handleRemoveImage = (indexToRemove) => {
    setImageItems((prev) => {
      const target = prev[indexToRemove];
      if (target?.kind === 'new' && target.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, idx) => idx !== indexToRemove);
    });
  };

  const handleMoveImage = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= imageItems.length) return;
    setImageItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');

      const existingUrls = imageItems
        .filter((item) => item.kind === 'existing')
        .map((item) => item.url);

      const newFiles = imageItems
        .filter((item) => item.kind === 'new')
        .map((item) => item.file);

      const payload = {
        productName: form.productName,
        productType: form.productType,
        productSubType: form.productSubType,
        ProductCategory: form.ProductCategory,
        ProductSubCategory: form.ProductSubCategory,
        ProductColor: form.ProductColor,
        ProductSize: form.ProductSize,
        detailsUpdated: String(form.detailsUpdated),
        collections: toArrayJson(form.collections),
        Remarks: form.Remarks,
        description: form.description,
        amazonLink: form.amazonLink,
        flipkartLink: form.flipkartLink,
        meshoLink: form.meshoLink,
        instagramVideUrl: toArrayJson(form.instagramVideUrl),
        youtubeVideoUrl: toArrayJson(form.youtubeVideoUrl),
        googledriveVideoUrl: toArrayJson(form.googledriveVideoUrl),
        googledriveCatalogUrl: toArrayJson(form.googledriveCatalogUrl),
        images: JSON.stringify(existingUrls),
      };

      const res = await updateProductBySku(product.sku, payload, newFiles);
      onUpdated?.(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = `mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`;
  const readOnlyClass =
    'mt-1 rounded border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300';
  const labelClass =
    'block text-xs font-medium uppercase text-slate-600 dark:text-slate-300';
  const subLabelClass =
    'block text-[11px] font-medium text-slate-500 dark:text-slate-400';

  const ssmsStock = product.stockQty ?? product.stock ?? 0;
  const hasLegacyType =
    form.productType &&
    !typeOptions.some(
      (t) => t.toLowerCase() === form.productType.toLowerCase()
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`flex items-center justify-between border-b border-slate-200 border-l-4 ${accentBorder} pl-3 pb-3 dark:border-slate-800`}
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Edit Product Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              SKU: {product.sku} · SSMS fields are read-only
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Read-only SSMS Summary */}
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                SSMS Values (Read-Only)
              </p>
              <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                {product.isActive !== false ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div>
                <span className={subLabelClass}>SSMS Name</span>
                <p className={readOnlyClass}>{product.name || '—'}</p>
              </div>
              <div>
                <span className={subLabelClass}>Price (₹)</span>
                <p className={readOnlyClass}>
                  ₹{Number(product.price || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <span className={subLabelClass}>Stock Qty</span>
                <p className={readOnlyClass}>{ssmsStock}</p>
              </div>
              <div>
                <span className={subLabelClass}>Category / Code</span>
                <p className={readOnlyClass}>
                  {[product.category, product.catCode].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div>
                <span className={subLabelClass}>Sub-Category</span>
                <p className={readOnlyClass}>
                  {[product.subCategory, product.subCatCode].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              <div>
                <span className={subLabelClass}>Size</span>
                <p className={readOnlyClass}>{product.size || '—'}</p>
              </div>
              <div>
                <span className={subLabelClass}>Color</span>
                <p className={readOnlyClass}>
                  {[product.color, product.colourCode].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              <div>
                <span className={subLabelClass}>Last Synced</span>
                <p className={readOnlyClass}>
                  {product.lastSyncedAt
                    ? new Date(product.lastSyncedAt).toLocaleDateString('en-IN')
                    : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Core Storefront & Classification */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelClass}>Product Name</label>
              <input
                type="text"
                name="productName"
                value={form.productName}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Product Type</label>
              <select
                name="productType"
                value={form.productType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select type</option>
                {hasLegacyType && (
                  <option value={form.productType}>{form.productType}</option>
                )}
                {typeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Product Sub Type</label>
              <select
                name="productSubType"
                value={form.productSubType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select sub type</option>
                {subTypeOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 lg:mt-5 cursor-pointer">
              <input
                type="checkbox"
                name="detailsUpdated"
                checked={form.detailsUpdated}
                onChange={handleChange}
                className={`h-4 w-4 rounded border-slate-300 focus:ring-2 ${accentRing} dark:border-slate-600`}
              />
              Details Updated
            </label>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          {/* Editable MongoDB Category / Variant Overrides */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className={labelClass}>Product Category</label>
              <input
                type="text"
                name="ProductCategory"
                value={form.ProductCategory}
                onChange={handleChange}
                placeholder="e.g. Bridal, Kundan"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Product Sub-Category</label>
              <input
                type="text"
                name="ProductSubCategory"
                value={form.ProductSubCategory}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Product Color</label>
              <input
                type="text"
                name="ProductColor"
                value={form.ProductColor}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Product Size</label>
              <input
                type="text"
                name="ProductSize"
                value={form.ProductSize}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>

          {/* Collections & Remarks */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Collections (comma-separated)</label>
              <input
                type="text"
                name="collections"
                value={form.collections}
                onChange={handleChange}
                placeholder="e.g. Festive, Temple, Wedding"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Remarks</label>
              <input
                type="text"
                name="Remarks"
                value={form.Remarks}
                onChange={handleChange}
                placeholder="Internal staff notes"
                className={inputClass}
              />
            </div>
          </div>

          {/* Media & Video URLs */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Video &amp; Catalog URLs (comma-separated)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>YouTube Video URLs</label>
                <input
                  type="text"
                  name="youtubeVideoUrl"
                  value={form.youtubeVideoUrl}
                  onChange={handleChange}
                  placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Instagram Video URLs</label>
                <input
                  type="text"
                  name="instagramVideUrl"
                  value={form.instagramVideUrl}
                  onChange={handleChange}
                  placeholder="https://www.instagram.com/reel/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Google Drive Video URLs</label>
                <input
                  type="text"
                  name="googledriveVideoUrl"
                  value={form.googledriveVideoUrl}
                  onChange={handleChange}
                  placeholder="https://drive.google.com/file/d/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Google Drive Catalog URLs</label>
                <input
                  type="text"
                  name="googledriveCatalogUrl"
                  value={form.googledriveCatalogUrl}
                  onChange={handleChange}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Amazon Link</label>
              <input
                type="url"
                name="amazonLink"
                value={form.amazonLink}
                onChange={handleChange}
                placeholder="https://www.amazon.in/dp/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Flipkart Link</label>
              <input
                type="url"
                name="flipkartLink"
                value={form.flipkartLink}
                onChange={handleChange}
                placeholder="https://www.flipkart.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Meesho Link</label>
              <input
                type="url"
                name="meshoLink"
                value={form.meshoLink}
                onChange={handleChange}
                placeholder="https://www.meesho.com/..."
                className={inputClass}
              />
            </div>
          </div>

          {/* Add Images Input */}
          <div>
            <label className={labelClass}>
              Add Images ({imageItems.length}/5 used)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple
              disabled={imageItems.length >= 5}
              onChange={handleAddFiles}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-50 dark:text-slate-400 dark:file:bg-slate-800 dark:file:text-slate-200 dark:hover:bg-slate-700"
            />
          </div>

          {/* Combined Ordered Image Previews with Delete Cross & Reorder Controls */}
          {imageItems.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
                Images &amp; Order (Position #1 is main card image)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {imageItems.map((item, idx) => {
                  const imgSrc =
                    item.kind === 'existing' ? item.url : item.previewUrl;
                  return (
                    <div
                      key={item.id}
                      className={`group relative rounded-md border p-1.5 ${
                        item.kind === 'new'
                          ? `${accentBorder} bg-slate-50/70 dark:bg-slate-800/70`
                          : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between text-[10px] font-semibold">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-white dark:bg-slate-700">
                          #{idx + 1}
                        </span>
                        {item.kind === 'new' && (
                          <span
                            className={`rounded px-1.5 py-0.5 ${accentBadge}`}
                          >
                            NEW
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Remove image"
                        aria-label="Remove image"
                        className="absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white shadow transition hover:bg-red-700 cursor-pointer"
                      >
                        ×
                      </button>

                      <img
                        src={imgSrc}
                        alt={`Product image ${idx + 1}`}
                        className="h-20 w-full rounded object-cover"
                      />

                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveImage(idx, idx - 1)}
                          title="Move earlier"
                          className="flex-1 rounded border border-slate-300 bg-white py-0.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={idx === imageItems.length - 1}
                          onClick={() => handleMoveImage(idx, idx + 1)}
                          title="Move later"
                          className="flex-1 rounded border border-slate-300 bg-white py-0.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
                        >
                          →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed ${primaryBtn}`}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}