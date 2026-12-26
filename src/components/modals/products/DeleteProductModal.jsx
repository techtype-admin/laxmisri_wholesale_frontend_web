import { useState } from 'react';
import { deleteProductBySku } from '../../../services/api.js';

export default function DeleteProductModal({ product, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!product) return null;

  const title =
    product.productName || product.title || product.name || product.sku;

  const handleDelete = async () => {
    try {
      setDeleting(true);
      setError('');
      await deleteProductBySku(product.sku);
      onDeleted?.(product.sku);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          Delete Product
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Delete <span className="font-semibold text-slate-900">{title}</span>
          {product.sku ? (
            <span className="ml-1 font-mono text-xs text-slate-500">
              ({product.sku})
            </span>
          ) : null}
          ? This cannot be undone.
        </p>

        {error && (
          <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}