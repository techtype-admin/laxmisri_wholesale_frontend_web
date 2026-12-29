import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Sparkles,
  User,
  MessageCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';

const DEFAULT_STORE_WHATSAPP = '919550898954'; // Replace with store WhatsApp number (country code + number)

export default function CartModal({
  isOpen,
  onClose,
  user = null,
  storePhone = DEFAULT_STORE_WHATSAPP,
}) {
  const { items, totalCount, subtotal, updateQty, removeFromCart, clearCart } =
    useCart();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleWhatsAppCheckout = () => {
    if (items.length === 0) return;

    const cleanPhone = String(storePhone).replace(/\D/g, '');
    const customerName = user?.name || 'Guest';
    const customerEmail = user?.email ? ` (${user.email})` : '';

    const itemLines = items.map((item, idx) => {
      const title = item.productName || item.name || item.sku;
      const qty = Number(item.qty || 0);
      const price = Number(item.price || 0);
      const lineTotal = price * qty;

      return `${idx + 1}. *${title}*\n   SKU: ${item.sku}\n   Qty: ${qty} × ₹${price.toLocaleString('en-IN')} = ₹${lineTotal.toLocaleString('en-IN')}`;
    });

    const message = [
      'Hello! I would like to place an order / check availability for the following jewellery:',
      '',
      `*Customer:* ${customerName}${customerEmail}`,
      `*Total Items:* ${totalCount}`,
      '',
      '*Order Details:*',
      ...itemLines,
      '',
      `*Subtotal:* ₹${Number(subtotal || 0).toLocaleString('en-IN')}`,
      '',
      'Please confirm availability and next steps.',
    ].join('\n');

    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex justify-end bg-stone-950/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart Modal"
    >
      <div
        className="flex h-full w-full max-w-md flex-col justify-between overflow-hidden border-l border-amber-900/15 bg-[#FAF7F2] text-stone-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-900/10 bg-white px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-800 ring-1 ring-amber-700/20">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-serif text-lg font-bold text-stone-900">
                Jewellery Bag
              </h2>
              <p className="text-xs text-stone-500">
                {totalCount} {totalCount === 1 ? 'piece' : 'pieces'} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart modal"
            className="shrink-0 cursor-pointer rounded-xl border border-stone-200 bg-[#FAF7F2] p-2 text-stone-600 transition hover:border-amber-600 hover:text-amber-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Buyer / Purchaser Banner */}
        <div className="flex items-center justify-between gap-2 border-b border-amber-900/10 bg-amber-50/70 px-5 py-2.5 text-xs">
          <div className="flex min-w-0 items-center gap-2 text-stone-700">
            <User className="h-3.5 w-3.5 shrink-0 text-amber-800" />
            <span className="truncate">
              {user?.name ? (
                <>
                  Purchasing as{' '}
                  <strong className="font-semibold text-stone-900">
                    {user.name}
                  </strong>
                </>
              ) : (
                <>
                  Purchasing as{' '}
                  <strong className="font-semibold text-stone-900">Guest</strong>{' '}
                  (details at checkout)
                </>
              )}
            </span>
          </div>
          {user?.email && (
            <span className="shrink-0 text-[11px] text-stone-500">
              {user.email}
            </span>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-amber-900/20 bg-white/80 p-8 text-center">
              <Sparkles className="h-8 w-8 text-amber-700/50" />
              <p className="mt-3 font-serif text-base font-semibold text-stone-800">
                Your jewellery bag is empty
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Explore pieces from the storefront to start a booking.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const title = item.productName || item.name || item.sku;
              const maxStock = Number(item.maxStock ?? item.stockQty ?? 0);
              const atMaxStock = maxStock > 0 && item.qty >= maxStock;

              return (
                <div
                  key={item.sku}
                  className="flex items-start gap-3 overflow-hidden rounded-2xl border border-amber-900/10 bg-white p-3 shadow-2xs"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F4EFE6] ring-1 ring-stone-200/70">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={title}
                        className="block h-full w-full max-w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-stone-400">
                        No Img
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-1 font-serif text-sm font-semibold text-stone-900">
                        {title}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.sku)}
                        aria-label={`Remove ${title}`}
                        className="shrink-0 cursor-pointer rounded-lg p-1 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-amber-800">
                      SKU: {item.sku}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-stone-200 bg-[#FAF7F2]">
                        <button
                          type="button"
                          onClick={() => updateQty(item.sku, item.qty - 1)}
                          aria-label="Decrease quantity"
                          className="cursor-pointer p-1.5 text-stone-700 transition hover:text-amber-800"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-semibold text-stone-900">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={atMaxStock}
                          onClick={() => updateQty(item.sku, item.qty + 1)}
                          aria-label="Increase quantity"
                          className="cursor-pointer p-1.5 text-stone-700 transition hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="shrink-0 text-sm font-bold text-stone-900">
                        ₹
                        {(
                          Number(item.price || 0) * Number(item.qty || 0)
                        ).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-amber-900/10 bg-white p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Subtotal
              </span>
              <span className="text-lg font-bold text-stone-900">
                ₹{Number(subtotal || 0).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleWhatsAppCheckout}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-emerald-700 hover:to-green-700"
              >
                <MessageCircle className="h-4 w-4" />
                Checkout with store using WhatsApp
              </button>
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="w-full cursor-pointer text-center text-xs font-medium text-stone-500 transition hover:text-rose-600"
            >
              Clear Bag
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}