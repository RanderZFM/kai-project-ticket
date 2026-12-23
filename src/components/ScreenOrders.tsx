import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Armchair,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Ticket,
  TrainFront,
  User,
} from 'lucide-react';
import {
  BookingStatus,
  OrderSortOption,
  OrderStatusFilter,
  SavedBooking,
  parseDepartureTimestamp,
} from '../data/bookingsData';
import { formatRupiah } from '../data/kaiData';

type OpenPopover = 'origin' | 'destination' | 'date' | 'passengers' | null;

interface ScreenOrdersProps {
  bookings: SavedBooking[];
  onNavigateToStep1: () => void;
  onCopyBookingCode: (bookingCode: string) => void;
  onToggleCheckIn: (bookingId: string) => void;
  onViewETicket: (booking: SavedBooking) => void;
  onRescheduleBooking: (booking: SavedBooking) => void;
  onCompletePendingPayment: (booking: SavedBooking) => void;
  onExpirePendingBookings: (bookingIds: string[]) => void;
  onCancelBooking: (bookingId: string) => void;
  onRebookRoute: (originCode: string, destinationCode: string) => void;
}

const STATUS_BADGE_MAP: Record<
  BookingStatus,
  { label: string; className: string; stripClassName: string }
> = {
  active: {
    label: 'LUNAS / AKTIF',
    className: 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/20',
    stripClassName: 'border-l-4 border-l-[#16A34A]',
  },
  pending: {
    label: 'MENUNGGU PEMBAYARAN',
    className: 'bg-amber-50 text-[#D97706] border-amber-200',
    stripClassName: 'border-l-4 border-l-[#D97706]',
  },
  completed: {
    label: 'SELESAI',
    className: 'bg-slate-100 text-[#64748B] border-slate-200',
    stripClassName: 'border-l-4 border-l-[#64748B]',
  },
  cancelled: {
    label: 'DIBATALKAN',
    className: 'bg-red-50 text-[#DC2626] border-red-200',
    stripClassName: 'border-l-4 border-l-[#DC2626]',
  },
};

function formatCountdown(expiresAt: number | null, now: number): string {
  if (!expiresAt) return '00:00';
  const diffSec = Math.max(0, Math.floor((expiresAt - now) / 1000));
  const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function ScreenOrders({
  bookings,
  onNavigateToStep1,
  onCopyBookingCode,
  onToggleCheckIn,
  onViewETicket,
  onRescheduleBooking,
  onCompletePendingPayment,
  onExpirePendingBookings,
  onCancelBooking,
  onRebookRoute,
}: ScreenOrdersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [sortBy, setSortBy] = useState<OrderSortOption>('newest');
  const [now, setNow] = useState(() => Date.now());
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);

  const hasPending = useMemo(
    () => bookings.some((b) => b.status === 'pending' && b.expiresAt),
    [bookings]
  );

  useEffect(() => {
    if (!hasPending) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasPending]);

  useEffect(() => {
    const expiredIds = bookings
      .filter(
        (b) => b.status === 'pending' && b.expiresAt !== null && b.expiresAt <= now
      )
      .map((b) => b.id);
    if (expiredIds.length > 0) {
      onExpirePendingBookings(expiredIds);
    }
  }, [bookings, now, onExpirePendingBookings]);

  useEffect(() => {
    function handleEscapeKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setOpenPopover(null);
    }
    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, [openPopover]);

  const toggleAccordion = (bookingId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [bookingId]: !prev[bookingId],
    }));
  };

  const openRefundDetail = (bookingId: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [bookingId]: true,
    }));
  };

  const counts = useMemo(() => {
    let active = 0;
    let pending = 0;
    let completed = 0;
    let cancelled = 0;
    for (const b of bookings) {
      if (b.status === 'active') active += 1;
      else if (b.status === 'pending') pending += 1;
      else if (b.status === 'completed') completed += 1;
      else if (b.status === 'cancelled') cancelled += 1;
    }
    return {
      all: bookings.length,
      active,
      pending,
      completed,
      cancelled,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.origin.toLowerCase().includes(q) ||
        b.originCode.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.destinationCode.toLowerCase().includes(q) ||
        b.passengerName.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'nearest_departure') {
        return parseDepartureTimestamp(a) - parseDepartureTimestamp(b);
      }
      if (sortBy === 'highest_total') {
        return b.totalPrice - a.totalPrice;
      }
      return b.createdAt - a.createdAt;
    });
  }, [bookings, searchQuery, statusFilter, sortBy]);

  const filterTabs: Array<{
    id: OrderStatusFilter;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'Semua', count: counts.all },
    { id: 'active', label: 'Aktif', count: counts.active },
    { id: 'pending', label: 'Menunggu Pembayaran', count: counts.pending },
    { id: 'completed', label: 'Selesai', count: counts.completed },
    { id: 'cancelled', label: 'Dibatalkan', count: counts.cancelled },
  ];

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSortBy('newest');
  };

  return (
    <main className="flex-1 bg-[#F4F6F9] py-7 sm:py-9">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-[12px] text-slate-400 mb-2"
            >
              <button
                type="button"
                onClick={onNavigateToStep1}
                className="hover:text-[#1E2E68] font-medium transition-colors"
              >
                Beranda
              </button>
              <span>/</span>
              <span className="text-[#1E2E68] font-semibold">Pesanan Saya</span>
            </nav>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#1E2E68] tracking-tight leading-tight">
              Pesanan Saya
            </h1>
            <p className="text-[13.5px] text-slate-500 mt-1">
              Kelola tiket aktif, lanjutkan pembayaran, dan lihat riwayat perjalanan Anda
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToStep1}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[13.5px] font-semibold shadow-sm transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Pesan Tiket Baru</span>
          </button>
        </div>

        {/* 3 Compact KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 flex items-center justify-between shadow-xs">
            <div>
              <div className="text-[12px] font-semibold text-slate-500">
                Tiket Aktif
              </div>
              <div className="text-[26px] font-bold text-[#1E2E68] mt-1 leading-none">
                {counts.active}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 flex items-center justify-between shadow-xs">
            <div>
              <div className="text-[12px] font-semibold text-slate-500">
                Menunggu Pembayaran
              </div>
              <div className="text-[26px] font-bold text-[#F15A24] mt-1 leading-none">
                {counts.pending}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F15A24]/10 text-[#F15A24] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 flex items-center justify-between shadow-xs">
            <div>
              <div className="text-[12px] font-semibold text-slate-500">
                Riwayat Selesai
              </div>
              <div className="text-[26px] font-bold text-[#1E2E68] mt-1 leading-none">
                {counts.completed}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#1E2E68]/10 text-[#1E2E68] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Control Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Live Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode booking, stasiun, atau nama penumpang..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F4F6F9]/60 text-[13.5px] text-[#1E2E68] placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68] focus:bg-white transition-all"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative sm:w-56 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as OrderSortOption)}
                aria-label="Urutkan pesanan"
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68] cursor-pointer transition-all"
              >
                <option value="newest">Urutkan: Terbaru</option>
                <option value="nearest_departure">Keberangkatan Terdekat</option>
                <option value="highest_total">Total Tertinggi</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1E2E68] text-white shadow-xs'
                      : 'bg-[#F4F6F9] text-slate-600 hover:bg-slate-200/70 hover:text-[#1E2E68]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold leading-none ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#1E2E68] border border-slate-200/70'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Booking List or Empty State */}
        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-10 sm:p-14 text-center shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-[#1E2E68]/5 text-[#1E2E68] flex items-center justify-center mx-auto mb-4">
              <TrainFront className="w-8 h-8" />
            </div>
            <h2 className="text-[17px] font-bold text-[#1E2E68]">
              Tidak ada pesanan ditemukan
            </h2>
            <p className="text-[13.5px] text-slate-500 mt-1.5 max-w-md mx-auto">
              Coba ubah kata kunci pencarian atau filter status untuk melihat tiket perjalanan Anda.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-[#1E2E68] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Filter</span>
              </button>
              <button
                type="button"
                onClick={onNavigateToStep1}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <span>Cari Kereta →</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((item) => {
              const badge = STATUS_BADGE_MAP[item.status];
              const isExpanded = Boolean(expandedIds[item.id]);
              return (
                <article
                  key={item.id}
                  className={`bg-white rounded-2xl border border-slate-200/80 ${badge.stripClassName} shadow-xs hover:border-[#1E2E68]/25 transition-all overflow-hidden`}
                >
                  {/* Card Header */}
                  <div className="px-5 sm:px-6 py-4 border-b border-dashed border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F6F9] border border-slate-200/80">
                        <span className="text-[11px] font-medium text-slate-500">
                          Kode
                        </span>
                        <span className="text-[13.5px] font-extrabold tracking-wider text-[#1E2E68]">
                          {item.bookingCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyBookingCode(item.bookingCode)}
                          aria-label={`Salin kode booking ${item.bookingCode}`}
                          className="p-0.5 rounded text-slate-400 hover:text-[#1E2E68] transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wide border ${badge.className}`}
                      >
                        {badge.label}
                      </span>

                      {item.status === 'active' && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            item.isCheckedIn
                              ? 'bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/20'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {item.isCheckedIn ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Sudah Check-in</span>
                            </>
                          ) : (
                            <span>Belum Check-in</span>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-[11.5px] font-medium text-slate-400">
                      {item.trxId}
                    </div>
                  </div>

                  {/* Card Body: 3-column desktop grid */}
                  <div className="px-5 sm:px-6 py-5 border-b border-dashed border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    {/* Left: Train, Date, Passenger Chip, Seat Badge */}
                    <div className="lg:col-span-4 space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#1E2E68]/8 text-[#1E2E68] flex items-center justify-center shrink-0">
                          <TrainFront className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[14.5px] font-bold text-[#1E2E68] leading-snug">
                            {item.trainName} · Eksekutif (EKS)
                          </div>
                          <div className="flex items-center gap-1.5 text-[12px] text-slate-500 mt-0.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.departureDate}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F6F9] text-[11.5px] font-medium text-[#1E2E68]">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>
                            {item.passengerName} · {item.passengers} Dewasa
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2F8] text-[11.5px] font-bold text-[#1E2E68]">
                          <Armchair className="w-3 h-3 text-[#1E2E68]" />
                          <span>
                            {item.carriage} · Kursi {item.seats.join(', ')}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Center: Visual Horizontal Route Timeline */}
                    <div className="lg:col-span-5 flex items-center justify-between gap-3 bg-[#F4F6F9]/75 rounded-xl px-4 py-3.5 border border-slate-100">
                      <div>
                        <div className="text-[17px] font-extrabold text-[#1E2E68] leading-tight">
                          {item.originCode} {item.departureTime}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[115px] mt-0.5">
                          {item.origin}
                        </div>
                      </div>

                      <div className="flex-1 flex flex-col items-center px-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 mb-1">
                          {item.duration}
                        </span>
                        <div className="w-full flex items-center">
                          <span className="w-2 h-2 rounded-full bg-[#1E2E68] shrink-0" />
                          <div className="flex-1 h-[1.5px] bg-slate-300 mx-1" />
                          <ArrowRight className="w-3.5 h-3.5 text-[#F15A24] shrink-0" />
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[17px] font-extrabold text-[#1E2E68] leading-tight">
                          {item.destinationCode} {item.arrivalTime}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[115px] mt-0.5">
                          {item.destination}
                        </div>
                      </div>
                    </div>

                    {/* Right: Payment label, bold total, pending countdown */}
                    <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2">
                      <div className="lg:text-right">
                        <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                          <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.paymentMethod}</span>
                        </div>
                        <div className="text-[19px] font-extrabold text-[#1E2E68] mt-0.5 leading-tight">
                          {formatRupiah(item.totalPrice)}
                        </div>
                      </div>

                      {item.status === 'pending' && item.expiresAt && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold bg-[#F15A24]/10 text-[#F15A24] border border-[#F15A24]/25">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Sisa {formatCountdown(item.expiresAt, now)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expandable Rincian Transaksi Accordion */}
                  {isExpanded && (
                    <div className="px-5 sm:px-6 py-4 bg-[#F4F6F9]/60 border-b border-dashed border-slate-200">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-[12.5px]">
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">ID Transaksi</div>
                          <div className="font-semibold text-[#1E2E68]">{item.trxId}</div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">NIK Penumpang</div>
                          <div className="font-semibold text-[#1E2E68]">{item.passengerNik}</div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">Metode Pembayaran</div>
                          <div className="font-semibold text-[#1E2E68]">{item.paymentMethod}</div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">Harga Tiket</div>
                          <div className="font-semibold text-[#1E2E68]">
                            {formatRupiah(item.ticketPrice)}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">Biaya Layanan</div>
                          <div className="font-semibold text-[#1E2E68]">
                            {formatRupiah(item.serviceFee)}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <div className="text-slate-400 text-[11px]">Total Dibayar</div>
                          <div className="font-bold text-[#1E2E68]">
                            {formatRupiah(item.totalPrice)}
                          </div>
                        </div>
                        {item.status === 'cancelled' && (
                          <>
                            <div className="flex items-center justify-between sm:block">
                              <div className="text-red-500 text-[11px]">Alasan Batal</div>
                              <div className="font-semibold text-red-700">
                                {item.cancelReason ?? 'Dibatalkan'}
                              </div>
                            </div>
                            <div className="flex items-center justify-between sm:block">
                              <div className="text-red-500 text-[11px]">Estimasi Refund</div>
                              <div className="font-bold text-[#16A34A]">
                                {formatRupiah(item.refundAmount ?? 0)}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Context-Aware Action Footer */}
                  <div className="px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white">
                    <button
                      type="button"
                      onClick={() => toggleAccordion(item.id)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1E2E68] hover:text-[#F15A24] transition-colors cursor-pointer"
                    >
                      <ReceiptText className="w-4 h-4" />
                      <span>Rincian Transaksi</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {item.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onCancelBooking(item.id)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Batalkan
                          </button>
                          <button
                            type="button"
                            onClick={() => onRescheduleBooking(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-[#1E2E68] hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              item.isCheckedIn
                                ? onViewETicket(item)
                                : onToggleCheckIn(item.id)
                            }
                            className="px-3.5 py-2 rounded-xl border border-[#1E2E68]/25 text-[12.5px] font-semibold text-[#1E2E68] hover:bg-[#1E2E68]/5 transition-colors cursor-pointer"
                          >
                            {item.isCheckedIn ? 'Lihat Boarding Pass' : 'Check-in Online'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewETicket(item)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Lihat E-Ticket</span>
                          </button>
                        </>
                      )}

                      {item.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onCancelBooking(item.id)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Batalkan Pesanan
                          </button>
                          <button
                            type="button"
                            onClick={() => onCompletePendingPayment(item)}
                            className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            Lanjutkan Bayar
                          </button>
                        </>
                      )}

                      {item.status === 'completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onViewETicket(item)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-[#1E2E68] hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Lihat E-Ticket
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRebookRoute(item.originCode, item.destinationCode)
                            }
                            className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            Pesan Lagi
                          </button>
                        </>
                      )}

                      {item.status === 'cancelled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openRefundDetail(item.id)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 text-[12.5px] font-semibold text-[#1E2E68] hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            Detail Refund
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRebookRoute(item.originCode, item.destinationCode)
                            }
                            className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            Pesan Lagi
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
