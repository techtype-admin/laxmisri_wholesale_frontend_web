import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function CartModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { items, totalCount, subtotal, updateQty, removeFromCart, clearCart } =
    useCart();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFullCart = () => {
    onClose();
    navigate('/cart');
  };

  const handleCheckout = () => {
    onClose();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart Modal"
    >
      <div
        className="flex h-full w-full max-w-md flex-col justify-between bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Shopping Cart</h2>
            <p className="text-xs text-slate-500">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
              <p className="text-sm font-medium text-slate-700">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Add jewelry items to start a booking.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.sku}
                className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-slate-200">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                      No Img
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-semibold text-slate-900">
                      {item.productName}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.sku)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <p className="font-mono text-[11px] text-amber-700">
                    SKU: {item.sku}
                  </p>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.sku, item.qty - 1)}
                        className="px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="px-2.5 py-0.5 text-xs font-medium text-slate-900">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={
                          item.maxStock > 0 && item.qty >= item.maxStock
                        }
                        onClick={() => updateQty(item.sku, item.qty + 1)}
                        className="px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      ₹
                      {(
                        Number(item.price || 0) * Number(item.qty || 0)
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-600">Subtotal</span>
              <span className="text-base font-bold text-slate-900">
                ₹{Number(subtotal || 0).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleFullCart}
                className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={handleCheckout}
                className="flex-1 rounded bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Checkout
              </button>
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="w-full text-center text-xs text-slate-500 hover:text-slate-700"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}