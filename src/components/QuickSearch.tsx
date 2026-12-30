import React, { useState } from 'react';
import { ArrowRight, Search, Ticket, X } from 'lucide-react';
import { SavedBooking } from '../data/bookingsData';

interface QuickSearchProps {
  bookings: SavedBooking[];
  onClose: () => void;
  onOpenOrders: () => void;
  onOpenCheckin: (code: string) => void;
  onGoToRouteSearch: () => void;
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-[#16A34A]/10 text-[#16A34A]',
  pending: 'bg-[#F15A24]/10 text-[#F15A24]',
  cancelled: 'bg-rose-50 text-rose-600',
  completed: 'bg-slate-100 text-slate-500',
};

export default function QuickSearch({
  bookings,
  onClose,
  onOpenOrders,
  onOpenCheckin,
  onGoToRouteSearch,
}: QuickSearchProps) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toUpperCase().replace(/\s+/g, '');
  const matches = normalized
    ? bookings
        .filter((item) => item.bookingCode.toUpperCase().includes(normalized))
        .slice(0, 5)
    : [];

  return (
    <div
      className="fixed inset-0 z-40"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian Cepat KAI"
    >
      <div
        className="absolute top-[76px] right-4 left-4 sm:left-auto sm:w-[380px] bg-white rounded-2xl border border-slate-200 shadow-[0_14px_40px_rgba(30,46,104,0.18)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#1E2E68]">
            <Search className="w-4 h-4" />
            <span className="text-[13.5px] font-bold">Pencarian Cepat</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E2E68] hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase().replace(/\s+/g, ''))}
            placeholder="Cari kode booking, mis. KAI92X"
            aria-label="Cari kode booking"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-bold uppercase tracking-wide text-[#1E2E68] placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
          />

          {normalized && matches.length === 0 && (
            <p className="text-[12px] text-slate-500">
              Kode booking tidak ditemukan di Pesanan Saya.
            </p>
          )}

          {matches.length > 0 && (
            <div className="space-y-2">
              {matches.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Ticket className="w-3.5 h-3.5 text-[#1E2E68] shrink-0" />
                      <span className="text-[13px] font-extrabold text-[#1E2E68]">
                        {item.bookingCode}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                        STATUS_BADGE[item.status] ?? 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.status === 'active'
                        ? item.isCheckedIn
                          ? 'Sudah Check-in'
                          : 'Aktif'
                        : item.status === 'pending'
                        ? 'Pending'
                        : item.status === 'completed'
                        ? 'Selesai'
                        : 'Batal'}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-slate-500 break-words">
                    {item.originCode} → {item.destinationCode} · {item.departureDate}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOrders();
                      }}
                      className="h-9 rounded-lg border border-slate-200 text-[#1E2E68] text-[11.5px] font-bold hover:bg-slate-50"
                    >
                      Pesanan Saya
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCheckin(item.bookingCode);
                      }}
                      className="h-9 rounded-lg bg-[#1E2E68] hover:bg-[#162352] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1"
                    >
                      <span>Check-in</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToRouteSearch();
            }}
            className="w-full h-10 rounded-xl bg-[#F15A24]/10 border border-[#F15A24]/30 text-[#1E2E68] text-[12.5px] font-bold inline-flex items-center justify-center gap-2 hover:bg-[#F15A24]/15"
          >
            <Search className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Cari Rute Baru</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
