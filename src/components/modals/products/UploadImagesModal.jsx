import { useEffect, useMemo, useState } from 'react';
import { uploadProductImagesBySku } from '../../../services/api';
import { useTheme } from '../../../context/ThemeContext';

function buildInitialItems(product) {
  if (!product || !Array.isArray(product.images)) return [];
  return product.images.filter(Boolean).map((url, idx) => ({
    id: `existing-${idx}-${url}`,
    kind: 'existing',
    url,
  }));
}

export default function UploadImagesModal({ product, onClose, onUploaded }) {
  const { currentAccent } = useTheme() || {};

  const primaryBtn =
    currentAccent?.primary || 'bg-amber-600 hover:bg-amber-700 text-white';
  const accentBorder = currentAccent?.border || 'border-amber-500';
  const accentBadge =
    currentAccent?.badge ||
    'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';

  const [imageItems, setImageItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!product) {
      setImageItems([]);
      setError('');
      return;
    }
    setImageItems(buildInitialItems(product));
    setError('');
  }, [product]);

  // Cleanup object URLs when removed or when component unmounts
  useEffect(() => {
    return () => {
      imageItems.forEach((item) => {
        if (item.kind === 'new' && item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
    };
  }, [imageItems]);

  const hasChanges = useMemo(() => {
    if (!product) return false;
    const originalUrls = Array.isArray(product.images)
      ? product.images.filter(Boolean)
      : [];
    const hasNewFiles = imageItems.some((item) => item.kind === 'new');
    const currentExistingUrls = imageItems
      .filter((item) => item.kind === 'existing')
      .map((item) => item.url);

    if (hasNewFiles) return true;
    if (originalUrls.length !== currentExistingUrls.length) return true;
    return originalUrls.some((url, idx) => url !== currentExistingUrls[idx]);
  }, [product, imageItems]);

  if (!product) return null;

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
    if (!product.sku) {
      setError('This product has no SKU.');
      return;
    }
    if (!hasChanges) {
      setError('Select new files or reorder/remove images before saving.');
      return;
    }

    try {
      setUploading(true);
      setError('');

      const existingUrls = [];
      const newFiles = [];
      const imageOrderTokens = [];

      imageItems.forEach((item) => {
        if (item.kind === 'existing') {
          const idx = existingUrls.length;
          existingUrls.push(item.url);
          imageOrderTokens.push(`EXISTING_${idx}`);
        } else if (item.kind === 'new') {
          const idx = newFiles.length;
          newFiles.push(item.file);
          imageOrderTokens.push(`NEW_${idx}`);
        }
      });

      const payload = {
        images: JSON.stringify(existingUrls),
        imageOrder: JSON.stringify(imageOrderTokens),
      };

      const res = await uploadProductImagesBySku(product.sku, payload, newFiles);
      onUploaded?.(res.data, res.uploadedUrls);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div
          className={`flex items-center justify-between border-b border-slate-200 border-l-4 ${accentBorder} pl-3 pb-3 dark:border-slate-800`}
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Upload Product Images
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              SKU:{' '}
              <span className="font-mono font-medium">
                {product.sku || 'N/A'}
              </span>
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
          {imageItems.length > 0 ? (
            <div>
              <p className="text-xs font-medium uppercase text-slate-500 dark:text-slate-400">
                Images &amp; Order ({imageItems.length}/5 — #1 is main card image)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {imageItems.map((item, idx) => {
                  const imgSrc =
                    item.kind === 'existing' ? item.url : item.previewUrl;
                  return (
                    <div
                      key={item.id}
                      className={`relative rounded-md border p-1.5 ${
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
          ) : (
            <p className="rounded border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No images assigned. Choose files below or save to clear existing
              images.
            </p>
          )}

          <div>
            <label className="block text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              Select Images (Up to 5 total)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple
              disabled={imageItems.length >= 5}
              onChange={handleAddFiles}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-50 dark:text-slate-400 dark:file:bg-slate-800 dark:file:text-slate-200 dark:hover:file:bg-slate-700"
            />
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
              disabled={uploading}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !hasChanges}
              className={`rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed ${primaryBtn}`}
            >
              {uploading ? 'Uploading...' : 'Upload Images'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}