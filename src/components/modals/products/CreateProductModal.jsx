import { useEffect, useState } from 'react';
import { createProduct } from '../../../services/api.js';
import { useTheme } from '../../../context/ThemeContext.jsx';

const INITIAL_FORM = {
  sku: '',
  productName: '',
  name: '',
  title: '',
  category: '',
  subCategory: '',
  price: '',
  stockQty: '',
  size: '',
  color: '',
  description: '',
  amazonLink: '',
  flipkartLink: '',
  meshoLink: '',
};

export default function CreateProductModal({ isOpen, onClose, onCreated }) {
  const { currentAccent } = useTheme() || {};

  const primaryBtn =
    currentAccent?.primary || 'bg-amber-600 hover:bg-amber-700 text-white';
  const accentRing = currentAccent?.ring || 'focus:ring-amber-500';
  const accentBorder = currentAccent?.border || 'border-amber-500';

  const [form, setForm] = useState(INITIAL_FORM);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setFiles([]);
    setPreviews([]);
    setError('');
  }, [isOpen]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFiles = (e) => {
    setError('');
    setFiles(Array.from(e.target.files || []).slice(0, 5));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.sku.trim()) {
      setError('SKU is required.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const label =
        form.productName.trim() || form.name.trim() || form.title.trim();
      const payload = {
        ...form,
        sku: form.sku.trim(),
        name: form.name.trim() || label,
        productName: form.productName.trim() || label,
        title: form.title.trim() || label,
      };
      const res = await createProduct(payload, files);
      onCreated?.(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = `mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`;
  const labelClass =
    'block text-xs font-medium uppercase text-slate-600 dark:text-slate-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`flex items-center justify-between border-b border-slate-200 border-l-4 ${accentBorder} pl-3 pb-3 dark:border-slate-800`}
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Create Product
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>SKU *</label>
              <input
                type="text"
                name="sku"
                required
                value={form.sku}
                onChange={handleChange}
                placeholder="e.g. A000002"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Product Name</label>
              <input
                type="text"
                name="productName"
                value={form.productName}
                onChange={handleChange}
                placeholder="e.g. Royal Kundan Necklace"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Category</label>
              <input
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="e.g. Kundan"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Sub-Category</label>
              <input
                type="text"
                name="subCategory"
                value={form.subCategory}
                onChange={handleChange}
                placeholder="e.g. Necklace"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Price (₹)</label>
              <input
                type="number"
                name="price"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Stock Qty</label>
              <input
                type="number"
                name="stockQty"
                min="0"
                value={form.stockQty}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              rows={2}
              value={form.description}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="url"
              name="amazonLink"
              value={form.amazonLink}
              onChange={handleChange}
              placeholder="Amazon URL"
              className={`rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
            />
            <input
              type="url"
              name="flipkartLink"
              value={form.flipkartLink}
              onChange={handleChange}
              placeholder="Flipkart URL"
              className={`rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
            />
            <input
              type="url"
              name="meshoLink"
              value={form.meshoLink}
              onChange={handleChange}
              placeholder="Meesho URL"
              className={`rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${accentRing} dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100`}
            />
          </div>

          <div>
            <label className={labelClass}>Images (up to 5)</label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFiles}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 dark:text-slate-400 dark:file:bg-slate-800 dark:file:text-slate-200 dark:hover:file:bg-slate-700"
            />
            {previews.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {previews.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`Preview ${idx + 1}`}
                    className="h-16 w-16 rounded border border-slate-200 object-cover dark:border-slate-700"
                  />
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed ${primaryBtn}`}
            >
              {submitting ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}