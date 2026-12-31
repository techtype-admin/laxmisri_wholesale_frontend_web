import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gem,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Ticket,
  User,
  X,
} from 'lucide-react';
import LaxmiLoader from '../components/LaxmiLoader.jsx';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const CUSTOMER_TOKEN_KEY = 'laxmisri_customer_token';
const DEFAULT_STORE_WHATSAPP = '919550898954';

const STATUS_FILTERS = [
  'ALL',
  'OPEN',
  'CHECKING',
  'WAITING',
  'COMPLETED',
  'CANCELLED',
];

const STATUS_STYLES = {
  OPEN: 'bg-amber-50 text-amber-900 ring-amber-600/25',
  CHECKING: 'bg-sky-50 text-sky-900 ring-sky-600/25',
  WAITING: 'bg-violet-50 text-violet-900 ring-violet-600/25',
  COMPLETED: 'bg-emerald-50 text-emerald-900 ring-emerald-600/25',
  CANCELLED: 'bg-rose-50 text-rose-900 ring-rose-600/25',
};

function buildTicketsEndpoint(path = '') {
  const base = !API_BASE
    ? '/api/tickets'
    : API_BASE.endsWith('/api')
    ? `${API_BASE}/tickets`
    : `${API_BASE}/api/tickets`;
  return path ? `${base}${path}` : base;
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatVisitMode(slotBooking) {
  if (!slotBooking) return 'No slot booked';
  if (slotBooking.visitLabel) return slotBooking.visitLabel;
  switch (slotBooking.visitMode) {
    case 'VIDEO_CALL':
      return 'Video Viewing';
    case 'HOME_TRIAL':
      return 'Home Trial';
    case 'STORE_PICKUP':
    default:
      return 'Store Pickup';
  }
}

function buildWhatsAppTicketUrl(ticket, storePhone = DEFAULT_STORE_WHATSAPP) {
  const cleanPhone = String(storePhone).replace(/\D/g, '');
  const products = Array.isArray(ticket?.products) ? ticket.products : [];
  const itemLines = products.map((item, idx) => {
    const qty = Number(item.quantity || 1);
    const price = Number(item.price || 0);
    return `${idx + 1}. *${item.title || item.sku}* (SKU: ${item.sku}) × ${qty} = ₹${(
      qty * price
    ).toLocaleString('en-IN')}`;
  });

  const slot = ticket?.slotBooking;
  const slotLines =
    slot && (slot.date || slot.timeSlot || slot.visitMode)
      ? [
          '',
          '*Slot Booking:*',
          `• Mode: ${formatVisitMode(slot)}`,
          ...(slot.date ? [`• Date: ${slot.date}`] : []),
          ...(slot.timeSlot ? [`• Time: ${slot.timeSlot}`] : []),
        ]
      : [];

  const text = [
    'Hello! Following up on my jewellery slot ticket:',
    `*Ticket ID:* ${ticket.ticketid}`,
    `*Status:* ${ticket.status || 'OPEN'}`,
    ...slotLines,
    ...(itemLines.length ? ['', '*Items:*', ...itemLines] : []),
    '',
    `*Total:* ₹${Number(ticket.totalAmount || 0).toLocaleString('en-IN')}`,
  ].join('\n');

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export default function Tickets({
  user = null,
  storePhone = DEFAULT_STORE_WHATSAPP,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTicketParam = (searchParams.get('ticket') || '').trim();

  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [scope, setScope] = useState('all'); // 'all' | 'mine'
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const getAuthHeaders = useCallback(() => {
    let token = '';
    try {
      token = localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
    } catch {
      // ignore storage errors
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const fetchTickets = useCallback(
    async ({
      status = statusFilter,
      search = searchQuery,
      currentScope = scope,
      highlightTicket = initialTicketParam,
    } = {}) => {
      try {
        setLoading(true);
        setError('');

        const params = new URLSearchParams();
        if (status && status !== 'ALL') params.set('status', status);
        if (search && search.trim()) params.set('search', search.trim());

        const userId = user?._id || user?.id;
        if (currentScope === 'mine' && userId) {
          params.set('userId', String(userId));
        }

        const qs = params.toString();
        const url = qs
          ? `${buildTicketsEndpoint()}?${qs}`
          : buildTicketsEndpoint();

        const res = await fetch(url, {
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.success === false) {
          throw new Error(data?.message || 'Failed to load tickets.');
        }

        const list = Array.isArray(data?.tickets) ? data.tickets : [];
        setTickets(list);

        if (list.length === 0) {
          setSelectedTicket(null);
        } else {
          const targetId = String(highlightTicket || '')
            .trim()
            .toLowerCase();
          const matched =
            (targetId &&
              list.find(
                (t) =>
                  String(t.ticketid || '').toLowerCase() === targetId ||
                  String(t._id || '').toLowerCase() === targetId
              )) ||
            list.find((t) => t._id === selectedTicket?._id) ||
            list[0];
          setSelectedTicket(matched);
        }
      } catch (err) {
        setError(err?.message || 'Unable to fetch tickets.');
        setTickets([]);
        setSelectedTicket(null);
      } finally {
        setLoading(false);
      }
    },
    [
      getAuthHeaders,
      initialTicketParam,
      scope,
      searchQuery,
      selectedTicket?._id,
      statusFilter,
      user?._id,
      user?.id,
    ]
  );

  useEffect(() => {
    document.title = 'My Tickets — Laxmisri Jewels';
  }, []);

  useEffect(() => {
    fetchTickets({
      status: statusFilter,
      search: searchQuery,
      currentScope: scope,
      highlightTicket: initialTicketParam,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, scope]);

  const handleSelectTicket = async (ticket) => {
    if (!ticket) return;
    setSelectedTicket(ticket);

    const identifier = ticket.ticketid || ticket._id;
    if (identifier) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('ticket', identifier);
        return next;
      });
    }

    try {
      setDetailLoading(true);
      const res = await fetch(
        buildTicketsEndpoint(`/${encodeURIComponent(identifier)}`),
        {
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ticket) {
        setSelectedTicket(data.ticket);
      }
    } catch {
      // keep list item if detail refresh fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTickets({
      status: statusFilter,
      search: searchQuery,
      currentScope: scope,
      highlightTicket: searchQuery,
    });
  };

  const handleCopy = async (ticketId) => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopiedId(ticketId);
      window.setTimeout(() => setCopiedId(''), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const summary = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) =>
        ['OPEN', 'CHECKING', 'WAITING'].includes(t.status)
      ).length,
      completed: tickets.filter((t) => t.status === 'COMPLETED').length,
    };
  }, [tickets]);

  const hasUserId = Boolean(user?._id || user?.id);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-900/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-600/20">
            <Ticket className="h-3.5 w-3.5 text-amber-700" />
            Slot Booking Tickets
          </div>
          <h1 className="font-serif text-2xl font-bold text-stone-900 sm:text-3xl">
            My Tickets
          </h1>
          <p className="text-xs text-stone-500 sm:text-sm">
            Track your jewellery viewing slots, SKUs, and store confirmation status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasUserId && (
            <div className="inline-flex rounded-xl border border-stone-200 bg-[#FAF7F2] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                  scope === 'all'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                All Tickets
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                  scope === 'mine'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                My Account
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              fetchTickets({
                status: statusFilter,
                search: searchQuery,
                currentScope: scope,
              })
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-700 to-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-amber-800 hover:to-amber-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Store
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-amber-900/10 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'bg-stone-900 text-amber-50'
                  : 'bg-[#FAF7F2] text-stone-700 hover:bg-amber-50 hover:text-amber-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 lg:w-80">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search LSAJTkt... or SKU"
              className="w-full rounded-xl border border-stone-200 bg-[#FAF7F2] py-2 pl-8 pr-8 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  fetchTickets({
                    status: statusFilter,
                    search: '',
                    currentScope: scope,
                    highlightTicket: '',
                  });
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
          >
            Find
          </button>
        </form>
      </div>

      {/* Mini Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-amber-900/10 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Showing
          </p>
          <p className="mt-0.5 font-serif text-xl font-bold text-stone-900">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-amber-900/10 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Active
          </p>
          <p className="mt-0.5 font-serif text-xl font-bold text-amber-800">
            {summary.open}
          </p>
        </div>
        <div className="rounded-xl border border-amber-900/10 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Completed
          </p>
          <p className="mt-0.5 font-serif text-xl font-bold text-emerald-700">
            {summary.completed}
          </p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-amber-900/10 bg-white py-12 shadow-sm">
          <LaxmiLoader
            src="/logo.png"
            label="Loading your tickets..."
            variant="halo"
          />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <p className="font-serif text-base font-semibold text-rose-900">
            {error}
          </p>
          <button
            type="button"
            onClick={() =>
              fetchTickets({
                status: statusFilter,
                search: searchQuery,
                currentScope: scope,
              })
            }
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Try Again
          </button>
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-900/20 bg-white p-10 text-center shadow-sm">
          <Gem className="mx-auto h-8 w-8 text-amber-700/50" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-stone-900">
            No tickets found
          </h2>
          <p className="mt-1 text-xs text-stone-500 sm:text-sm">
            Add jewellery to your bag and click &ldquo;Check with store&rdquo; to
            create a booking ticket.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Browse Store
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Ticket List */}
          <div className="space-y-2.5 lg:col-span-5">
            {tickets.map((ticket) => {
              const isSelected = selectedTicket?._id === ticket._id;
              const badgeClass =
                STATUS_STYLES[ticket.status] || STATUS_STYLES.OPEN;
              const productCount = Array.isArray(ticket.products)
                ? ticket.products.reduce(
                    (sum, p) => sum + Number(p.quantity || 1),
                    0
                  )
                : 0;

              return (
                <button
                  key={ticket._id || ticket.ticketid}
                  type="button"
                  onClick={() => handleSelectTicket(ticket)}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-amber-700 bg-white shadow-sm ring-2 ring-amber-500/20'
                      : 'border-amber-900/10 bg-white/85 hover:border-amber-500 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-stone-900">
                      {ticket.ticketid}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ${badgeClass}`}
                    >
                      {ticket.status || 'OPEN'}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-amber-700" />
                      {ticket.slotBooking?.date || 'Flexible date'}
                    </span>
                    {ticket.slotBooking?.timeSlot && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-amber-700" />
                        {ticket.slotBooking.timeSlot}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs">
                    <span className="text-stone-500">
                      {productCount} {productCount === 1 ? 'piece' : 'pieces'} •{' '}
                      {formatVisitMode(ticket.slotBooking)}
                    </span>
                    <span className="font-bold text-stone-900">
                      ₹{Number(ticket.totalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ticket Detail Panel */}
          <div className="lg:col-span-7">
            {selectedTicket ? (
              <div className="space-y-5 rounded-2xl border border-amber-900/10 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-mono text-xl font-bold text-stone-900">
                        {selectedTicket.ticketid}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-bold ring-1 ${
                          STATUS_STYLES[selectedTicket.status] ||
                          STATUS_STYLES.OPEN
                        }`}
                      >
                        {selectedTicket.status || 'OPEN'}
                      </span>
                      {detailLoading && (
                        <span className="text-xs text-stone-400">
                          Updating...
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Created {formatDateTime(selectedTicket.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedTicket.ticketid)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-amber-600 hover:text-amber-900"
                    >
                      {copiedId === selectedTicket.ticketid ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === selectedTicket.ticketid ? 'Copied' : 'Copy ID'}
                    </button>

                    <a
                      href={buildWhatsAppTicketUrl(selectedTicket, storePhone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-emerald-700 hover:to-green-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Store
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Slot & Customer Info */}
                <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-amber-900/10 bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-stone-500">
                      <Calendar className="h-3.5 w-3.5 text-amber-700" />
                      Slot Booking
                    </dt>
                    <dd className="mt-1 font-semibold text-stone-900">
                      {formatVisitMode(selectedTicket.slotBooking)}
                    </dd>
                    <dd className="text-stone-600">
                      {selectedTicket.slotBooking?.date || 'Date TBD'}
                      {selectedTicket.slotBooking?.timeSlot
                        ? ` • ${selectedTicket.slotBooking.timeSlot}`
                        : ''}
                    </dd>
                  </div>

                  <div>
                    <dt className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-stone-500">
                      <User className="h-3.5 w-3.5 text-amber-700" />
                      Customer
                    </dt>
                    <dd className="mt-1 font-semibold text-stone-900">
                      {selectedTicket.userId?.name ||
                        selectedTicket.guestInfo?.name ||
                        'Guest'}
                    </dd>
                    <dd className="flex flex-wrap items-center gap-2 text-stone-600">
                      {(selectedTicket.userId?.phone ||
                        selectedTicket.guestInfo?.phone) && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-amber-700" />
                          {selectedTicket.userId?.phone ||
                            selectedTicket.guestInfo?.phone}
                        </span>
                      )}
                      {(selectedTicket.userId?.email ||
                        selectedTicket.guestInfo?.email) && (
                        <span>
                          {selectedTicket.userId?.email ||
                            selectedTicket.guestInfo?.email}
                        </span>
                      )}
                    </dd>
                  </div>

                  {selectedTicket.address && (
                    <div className="sm:col-span-2">
                      <dt className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-stone-500">
                        <MapPin className="h-3.5 w-3.5 text-amber-700" />
                        Address / Notes
                      </dt>
                      <dd className="mt-1 text-stone-800">
                        {selectedTicket.address}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Products Breakdown */}
                <div className="space-y-2.5">
                  <h3 className="font-serif text-base font-bold text-stone-900">
                    Jewellery Pieces
                  </h3>

                  <div className="divide-y divide-stone-100 rounded-2xl border border-amber-900/10 bg-[#FAF7F2]/50">
                    {(selectedTicket.products || []).map((item, idx) => {
                      const qty = Number(item.quantity || 1);
                      const price = Number(item.price || 0);
                      return (
                        <div
                          key={`${item.sku}-${idx}`}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-serif font-semibold text-stone-900">
                              {item.title || item.sku}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                              <Link
                                to={`/product/${encodeURIComponent(item.sku)}`}
                                className="font-mono font-semibold text-amber-800 hover:underline"
                              >
                                SKU: {item.sku}
                              </Link>
                              <span>• Qty: {qty}</span>
                              <span>• ₹{price.toLocaleString('en-IN')} each</span>
                            </div>
                          </div>

                          <span className="shrink-0 font-bold text-stone-900">
                            ₹{(qty * price).toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Total Footer */}
                <div className="flex items-baseline justify-between border-t border-stone-100 pt-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Total Amount
                  </span>
                  <span className="text-2xl font-bold text-stone-900">
                    ₹
                    {Number(selectedTicket.totalAmount || 0).toLocaleString(
                      'en-IN'
                    )}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}