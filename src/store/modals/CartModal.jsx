import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Sparkles,
  User,
  MessageCircle,
  Calendar,
  Clock,
  MapPin,
  Loader2,
  Ticket,
  Copy,
  Check,
  ArrowRight,
} from 'lucide-react';
import { useCart } from '../context/CartContext';

const DEFAULT_STORE_WHATSAPP = '919550898954';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const CUSTOMER_TOKEN_KEY = 'laxmisri_customer_token';
const LOCAL_TICKET_SEQ_KEY = 'laxmisri_local_ticket_seq';

const TIME_SLOTS = [
  '11:00 AM – 12:30 PM',
  '12:30 PM – 2:00 PM',
  '3:00 PM – 4:30 PM',
  '4:30 PM – 6:00 PM',
  '6:00 PM – 7:30 PM',
];

const VISIT_MODES = [
  { id: 'STORE_PICKUP', label: 'Store Pickup' },
  { id: 'VIDEO_CALL', label: 'Video Viewing' },
  { id: 'HOME_TRIAL', label: 'Home Trial' },
];

function getTodayIsoDate() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

function buildTicketsEndpoint() {
  if (!API_BASE) return '/api/tickets';
  return API_BASE.endsWith('/api')
    ? `${API_BASE}/tickets`
    : `${API_BASE}/api/tickets`;
}

function generateFallbackTicketId() {
  try {
    const current = Number(localStorage.getItem(LOCAL_TICKET_SEQ_KEY) || 0);
    const next = current + 1;
    localStorage.setItem(LOCAL_TICKET_SEQ_KEY, String(next));
    return `LSAJTkt${String(next).padStart(6, '0')}`;
  } catch {
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `LSAJTkt${rand}`;
  }
}

function buildWhatsAppMessage({
  ticketRecord,
  customerName,
  customerEmail,
  customerPhone,
  cleanAddress,
  slotBooking,
  normalizedProducts,
  totalCount,
  subtotal,
}) {
  const itemLines = normalizedProducts.map((item, idx) => {
    const lineTotal = item.price * item.quantity;
    return `${idx + 1}. *${item.title}*\n   SKU: ${item.sku}\n   Qty: ${item.quantity} × ₹${item.price.toLocaleString('en-IN')} = ₹${lineTotal.toLocaleString('en-IN')}`;
  });

  const slotLines = slotBooking
    ? [
        '',
        '*Slot Booking:*',
        `• Mode: ${slotBooking.visitLabel}`,
        `• Date: ${slotBooking.date}`,
        `• Time: ${slotBooking.timeSlot}`,
        ...(customerPhone ? [`• Contact: ${customerPhone}`] : []),
        ...(cleanAddress ? [`• Address: ${cleanAddress}`] : []),
      ]
    : cleanAddress
    ? ['', `*Address:* ${cleanAddress}`]
    : [];

  return [
    'Hello! I would like to check availability and confirm my slot:',
    `*Ticket ID:* ${ticketRecord.ticketid}`,
    `*Status:* ${ticketRecord.status || 'OPEN'}`,
    '',
    `*Customer:* ${customerName}${customerEmail ? ` (${customerEmail})` : ''}`,
    `*Total Items:* ${totalCount}`,
    ...slotLines,
    '',
    '*Selected Jewellery:*',
    ...itemLines,
    '',
    `*Subtotal:* ₹${Number(subtotal || 0).toLocaleString('en-IN')}`,
  ].join('\n');
}

export default function CartModal({
  isOpen,
  onClose,
  user = null,
  storePhone = DEFAULT_STORE_WHATSAPP,
  onTicketCreated,
  onNotify,
}) {
  const { items, totalCount, subtotal, updateQty, removeFromCart, clearCart } =
    useCart();

  const minDate = useMemo(() => getTodayIsoDate(), []);

  const [slotEnabled, setSlotEnabled] = useState(true);
  const [visitMode, setVisitMode] = useState('VIDEO_CALL');
  const [slotDate, setSlotDate] = useState(() => getTodayIsoDate());
  const [slotTime, setSlotTime] = useState(TIME_SLOTS[0]);
  const [guestPhone, setGuestPhone] = useState('');
  const [address, setAddress] = useState(() => user?.address || '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Dedicated confirmation modal state (shown after CartModal closes)
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [copiedTicket, setCopiedTicket] = useState(false);

  useEffect(() => {
    if (!isOpen && !ticketModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        if (ticketModalOpen) setTicketModalOpen(false);
        else onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, ticketModalOpen, onClose, submitting]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setCopiedTicket(false);
      if (user?.address && !address) {
        setAddress(user.address);
      }
    }
  }, [isOpen, user?.address, address]);

  if (typeof document === 'undefined') return null;

  const selectedVisitLabel =
    VISIT_MODES.find((m) => m.id === visitMode)?.label || 'Video Viewing';

  const handleCopyTicket = async (ticketId) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedTicket(true);
      onNotify?.(`Copied ticket ${ticketId}`);
      window.setTimeout(() => setCopiedTicket(false), 1600);
    } catch {
      onNotify?.(ticketId);
    }
  };

  const handleCheckWithStore = async () => {
    if (items.length === 0 || submitting) return;

    setErrorMsg('');

    if (slotEnabled && !slotDate) {
      setErrorMsg('Please select a preferred date for your slot booking.');
      return;
    }

    const cleanPhone = String(storePhone).replace(/\D/g, '');
    const customerName = user?.name || 'Guest';
    const customerEmail = user?.email || '';
    const customerPhone = (user?.phone || guestPhone || '').trim();
    const cleanAddress = String(address || '').trim();

    const normalizedProducts = items.map((item) => ({
      sku: item.sku,
      title: item.productName || item.name || item.sku,
      quantity: Number(item.qty || 1),
      price: Number(item.price || 0),
    }));

    const slotBooking = slotEnabled
      ? {
          visitMode,
          visitLabel: selectedVisitLabel,
          date: slotDate,
          timeSlot: slotTime,
        }
      : null;

    setSubmitting(true);

    let ticketRecord = {
      ticketid: generateFallbackTicketId(),
      status: 'OPEN',
      slotBooking,
      totalAmount: Number(subtotal || 0),
      isLocalFallback: true,
    };

    try {
      let token = '';
      try {
        token = localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
      } catch {
        // ignore storage errors
      }

      const res = await fetch(buildTicketsEndpoint(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userId: user?._id || user?.id || undefined,
          guestInfo: {
            name: customerName,
            email: customerEmail || undefined,
            phone: customerPhone || undefined,
          },
          products: normalizedProducts,
          totalAmount: Number(subtotal || 0),
          address: cleanAddress,
          slotBooking,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false || !data?.ticket) {
        throw new Error(data?.message || 'Could not save ticket on server.');
      }

      ticketRecord = { ...data.ticket, isLocalFallback: false };
      onTicketCreated?.(data.ticket);
    } catch (err) {
      onNotify?.(
        `${err?.message || 'Ticket API unavailable.'} Using ticket ${ticketRecord.ticketid}.`
      );
    } finally {
      setSubmitting(false);
    }

    const message = buildWhatsAppMessage({
      ticketRecord,
      customerName,
      customerEmail,
      customerPhone,
      cleanAddress,
      slotBooking,
      normalizedProducts,
      totalCount,
      subtotal,
    });
    const nextWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    setCreatedTicket(ticketRecord);
    setWhatsappUrl(nextWaUrl);
    setCopiedTicket(false);

    clearCart();
    onClose();
    setTicketModalOpen(true);
    window.open(nextWaUrl, '_blank', 'noopener,noreferrer');
  };

  const ticketStatusUrl = createdTicket?.ticketid
    ? `/tickets?ticket=${encodeURIComponent(createdTicket.ticketid)}`
    : '/tickets';

  return createPortal(
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-[9999] flex justify-end bg-black/75 backdrop-blur-xs"
          onClick={() => {
            if (!submitting) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart Modal"
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between overflow-hidden border-l border-slate-800/90 bg-[#050811] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#0B1221] px-5 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-300">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-serif text-lg font-bold text-slate-100">
                    Jewellery Bag
                  </h2>
                  <p className="text-xs text-slate-400">
                    {totalCount} {totalCount === 1 ? 'piece' : 'pieces'} selected
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                aria-label="Close cart modal"
                className="shrink-0 cursor-pointer rounded-xl border border-slate-700/80 bg-[#050811] p-2 text-slate-300 transition hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Buyer Banner */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0A101E] px-5 py-2.5 text-xs">
              <div className="flex min-w-0 items-center gap-2 text-slate-300">
                <User className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate">
                  {user?.name ? (
                    <>
                      Purchasing as{' '}
                      <strong className="font-semibold text-amber-300">
                        {user.name}
                      </strong>
                    </>
                  ) : (
                    <>
                      Purchasing as{' '}
                      <strong className="font-semibold text-amber-300">
                        Guest
                      </strong>
                    </>
                  )}
                </span>
              </div>
              {user?.email && (
                <span className="shrink-0 text-[11px] text-slate-400">
                  {user.email}
                </span>
              )}
            </div>

            {/* Items */}
            <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/80 bg-[#0B1221] p-8 text-center">
                  <Sparkles className="h-8 w-8 text-amber-400/60" />
                  <p className="mt-3 font-serif text-base font-semibold text-slate-100">
                    Your jewellery bag is empty
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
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
                      className="flex items-start gap-3 overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B1221] p-3 shadow-sm"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0F172A]">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={title}
                            className="block h-full w-full max-w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-slate-500">
                            No Img
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-1 font-serif text-sm font-semibold text-slate-100">
                            {title}
                          </p>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => removeFromCart(item.sku)}
                            aria-label={`Remove ${title}`}
                            className="shrink-0 cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-amber-400">
                          SKU: {item.sku}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-xl border border-slate-700/80 bg-[#050811]">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => updateQty(item.sku, item.qty - 1)}
                              aria-label="Decrease quantity"
                              className="cursor-pointer p-1.5 text-slate-300 transition hover:text-amber-300 disabled:opacity-40"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-semibold text-slate-100">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={atMaxStock || submitting}
                              onClick={() => updateQty(item.sku, item.qty + 1)}
                              aria-label="Increase quantity"
                              className="cursor-pointer p-1.5 text-slate-300 transition hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="shrink-0 text-sm font-bold text-amber-300">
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

            {/* Slot Booking + Footer */}
            {items.length > 0 && (
              <div className="space-y-3 border-t border-slate-800/90 bg-[#0B1221] p-4 sm:p-5">
                <div className="rounded-2xl border border-slate-800/90 bg-[#050811] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-300">
                      <Calendar className="h-3.5 w-3.5 text-amber-400" />
                      Slot Booking
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setSlotEnabled((v) => !v)}
                      className="cursor-pointer text-[11px] font-semibold text-amber-400 underline underline-offset-2 hover:text-amber-300 disabled:opacity-50"
                    >
                      {slotEnabled ? 'Skip slot' : 'Add slot'}
                    </button>
                  </div>

                  {slotEnabled && (
                    <div className="mt-2.5 space-y-2.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        {VISIT_MODES.map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            disabled={submitting}
                            onClick={() => setVisitMode(mode.id)}
                            className={`cursor-pointer rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                              visitMode === mode.id
                                ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-sm'
                                : 'border-slate-700/80 bg-[#0B1221] text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            <MapPin className="h-3 w-3 text-amber-400" />
                            Date
                          </span>
                          <input
                            type="date"
                            min={minDate}
                            value={slotDate}
                            disabled={submitting}
                            onChange={(e) => setSlotDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-700/80 bg-[#0B1221] px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            <Clock className="h-3 w-3 text-amber-400" />
                            Time Slot
                          </span>
                          <select
                            value={slotTime}
                            disabled={submitting}
                            onChange={(e) => setSlotTime(e.target.value)}
                            className="w-full rounded-xl border border-slate-700/80 bg-[#0B1221] px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
                          >
                            {TIME_SLOTS.map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      {!user?.phone && (
                        <input
                          type="tel"
                          value={guestPhone}
                          disabled={submitting}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="Contact phone for slot confirmation (optional)"
                          className="w-full rounded-xl border border-slate-700/80 bg-[#0B1221] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      )}

                      <input
                        type="text"
                        value={address}
                        disabled={submitting}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Address (for home trial / pickup notes)"
                        className="w-full rounded-xl border border-slate-700/80 bg-[#0B1221] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <p className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs font-medium text-rose-200">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Subtotal
                  </span>
                  <span className="text-lg font-bold text-amber-300">
                    ₹{Number(subtotal || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckWithStore}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-emerald-500 hover:to-green-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating ticket &amp; opening WhatsApp...
                      </>
                    ) : (
                      <>
                        <MessageCircle className="h-4 w-4" />
                        Check with store
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={clearCart}
                  className="w-full cursor-pointer text-center text-xs font-medium text-slate-400 transition hover:text-rose-400 disabled:opacity-40"
                >
                  Clear Bag
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Ticket Created Modal */}
      {ticketModalOpen && createdTicket && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setTicketModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Ticket Created Modal"
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-700/90 bg-[#0B1221] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-800/90 bg-[#050811] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                  <Ticket className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-100">
                    Ticket has been created
                  </h3>
                  <p className="text-xs text-slate-400">
                    Your slot request is ready for store review.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTicketModalOpen(false)}
                aria-label="Close ticket modal"
                className="cursor-pointer rounded-xl border border-slate-700/80 bg-[#0B1221] p-1.5 text-slate-300 transition hover:border-amber-400/60 hover:text-amber-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Ticket ID
                    </p>
                    <p className="font-mono text-base font-bold text-white">
                      {createdTicket.ticketid}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyTicket(createdTicket.ticketid)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-400/40 bg-[#050811] px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    {copiedTicket ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedTicket ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-emerald-200">
                  <span className="rounded-full border border-emerald-400/30 bg-[#050811] px-2 py-0.5 font-semibold">
                    Status: {createdTicket.status || 'OPEN'}
                  </span>
                  {createdTicket.slotBooking?.date && (
                    <span>
                      {createdTicket.slotBooking.date}
                      {createdTicket.slotBooking.timeSlot
                        ? ` • ${createdTicket.slotBooking.timeSlot}`
                        : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Link
                  to={ticketStatusUrl}
                  onClick={() => setTicketModalOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.2)] transition hover:bg-amber-300"
                >
                  Check your ticket status
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:from-emerald-500 hover:to-green-500"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Open WhatsApp again
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}