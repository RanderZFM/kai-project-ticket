import React from 'react';
import {
  Armchair,
  ArrowRight,
  ArrowUp,
  Check,
  Info,
  ShieldCheck,
  TrainFront,
  X,
} from 'lucide-react';
import {
  CARRIAGES,
  CarriageName,
  SeatSelection,
  formatDateWithDay,
  formatRupiah,
  getSegmentInfo,
  isSameSeat,
  isSeatOccupied,
} from '../data/kaiData';

interface ScreenSeatsProps {
  origin: string;
  destination: string;
  date: string;
  passengers: number;
  activeCarriage: CarriageName;
  selectedSeats: SeatSelection[];
  onChangeCarriage: (carriage: CarriageName) => void;
  onToggleSeat: (seat: SeatSelection) => void;
  onRemoveSeat: (seat: SeatSelection) => void;
  onContinueToPayment: () => void;
}

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const LEFT_COLS = [1, 2, 3] as const;
const RIGHT_COLS = [4, 5, 6] as const;

export default function ScreenSeats({
  origin,
  destination,
  date,
  passengers,
  activeCarriage,
  selectedSeats,
  onChangeCarriage,
  onToggleSeat,
  onRemoveSeat,
  onContinueToPayment,
}: ScreenSeatsProps) {
  const segment = getSegmentInfo(origin, destination);
  const totalFare = segment.fare * passengers;
  const isReady = selectedSeats.length === passengers;

  const renderSeatButton = (col: number, row: string) => {
    const seatId = `${col}${row}`;
    const seat = { carriage: activeCarriage, seatId };
    const isOccupied = isSeatOccupied(seat);
    const isSelected = selectedSeats.some((selected) => isSameSeat(selected, seat));

    if (isOccupied) {
      return (
        <button
          key={seatId}
          type="button"
          disabled
          aria-label={`Kursi ${seatId} terisi`}
          className="h-10 sm:h-11 w-full rounded-xl bg-[#E2E7F0] text-slate-400 text-[12px] font-semibold flex items-center justify-center select-none"
        >
          {seatId}
        </button>
      );
    }

    return (
      <button
        key={seatId}
        type="button"
        onClick={() => onToggleSeat(seat)}
        aria-pressed={isSelected}
        aria-label={`Kursi ${seatId}`}
        className={`h-10 sm:h-11 w-full rounded-xl text-[12px] font-bold flex items-center justify-center gap-1 transition-all ${
          isSelected
            ? 'bg-[#F15A24] text-white shadow-sm ring-2 ring-[#F15A24]/25'
            : 'bg-white border border-slate-200/90 text-[#1E2E68] hover:border-[#1E2E68] hover:bg-blue-50/30'
        }`}
      >
        {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
        <span>{seatId}</span>
      </button>
    );
  };

  return (
    <main className="max-w-[980px] w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
      {/* Page Heading */}
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#1E2E68] tracking-tight">
          Duduk nyaman, nikmati perjalanan
        </h1>
        <p className="text-[13.5px] text-slate-500 mt-1">
          Pilih kursi sesuai kenyamanan perjalanan Anda.
        </p>
      </div>

      {/* Route Summary Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/80 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
            <TrainFront className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-[#1E2E68]">KA Anggrek</div>
            <div className="text-[12px] text-slate-400">
              Eksekutif (EKS) · {passengers} Dewasa
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-[13.5px] font-bold text-[#1E2E68]">
          <span>{origin}</span>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{destination}</span>
        </div>

        <div className="sm:text-right">
          <div className="text-[13px] font-bold text-[#1E2E68]">
            {formatDateWithDay(date)}
          </div>
          <div className="text-[11.5px] text-slate-400">
            {segment.departureTime} · {segment.duration}
          </div>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Seat Map Card */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
          {/* Carriage Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-2">
              {CARRIAGES.map((cName) => {
                const active = activeCarriage === cName;
                return (
                  <button
                    key={cName}
                    type="button"
                    onClick={() => onChangeCarriage(cName)}
                    aria-pressed={active}
                    className={`h-10 px-4 rounded-xl border text-[12.5px] inline-flex items-center gap-2 ${
                      active
                        ? 'bg-[#1E2E68] border-[#1E2E68] text-white font-bold shadow-xs'
                        : 'bg-white border-[#CBD5E1] text-slate-700 font-medium hover:border-[#1E2E68]'
                    }`}
                  >
                    {active && <TrainFront className="w-3.5 h-3.5" />}
                    <span>{cName}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-[12px] font-medium text-slate-400">Eksekutif</span>
          </div>

          {/* Seat Legend */}
          <div className="flex flex-wrap items-center gap-6 mb-5 text-[12px] text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-[5px] bg-white border border-slate-400 inline-block" />
              <span>Tersedia</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-[5px] bg-[#F15A24] inline-block" />
              <span>Dipilih</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-[5px] bg-[#E2E7F0] inline-block" />
              <span>Terisi</span>
            </div>
          </div>

          {/* Seat Matrix Box */}
          <div className="bg-[#F4F6F9] rounded-2xl p-4 sm:p-6 border border-slate-200/60">
            <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-slate-500 mb-5">
              <ArrowUp className="w-3.5 h-3.5 text-slate-400" />
              <span>Arah perjalanan</span>
            </div>

            <div className="max-w-[460px] mx-auto">
              {/* Column Numbers Header */}
              <div className="grid grid-cols-[24px_1fr_52px_1fr] items-center gap-2 mb-2.5">
                <div />
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-400">
                  {LEFT_COLS.map((c) => (
                    <div key={c}>{c}</div>
                  ))}
                </div>
                <div />
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-400">
                  {RIGHT_COLS.map((c) => (
                    <div key={c}>{c}</div>
                  ))}
                </div>
              </div>

              {/* Seat Rows A - F */}
              <div className="space-y-2.5">
                {ROWS.map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[24px_1fr_52px_1fr] items-center gap-2"
                  >
                    <div className="text-[11.5px] font-bold text-slate-500 text-center">
                      {row}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {LEFT_COLS.map((col) => renderSeatButton(col, row))}
                    </div>

                    <div className="text-center text-[10.5px] font-medium text-slate-400 select-none">
                      {row === 'C' ? 'Lorong' : ''}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {RIGHT_COLS.map((col) => renderSeatButton(col, row))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Helper Footer Note */}
          <div className="mt-4 flex items-center gap-2 text-[12px] text-slate-500">
            <Info className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Pilih tab gerbong untuk melihat ketersediaan kursi.</span>
          </div>
        </section>

        {/* Right Selected Seats & Summary Sidebar */}
        <aside className="lg:col-span-4 space-y-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <Armchair className="w-4.5 h-4.5 text-[#1E2E68]" />
                <h2 className="text-[15.5px] font-bold text-[#1E2E68]">
                  Kursi yang Dipilih
                </h2>
              </div>
              {passengers > 1 && (
                <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-[#F4F6F9] text-[#1E2E68]">
                  {selectedSeats.length}/{passengers}
                </span>
              )}
            </div>

            {/* Selected Seat Pills */}
            <div className="space-y-2.5 mb-5" aria-live="polite">
              {selectedSeats.map((seat) => (
                <div
                  key={`${seat.carriage}-${seat.seatId}`}
                  className="rounded-xl border border-[#1E2E68]/70 bg-[#F8FAFD] p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F15A24] text-white text-[13px] font-extrabold flex items-center justify-center shrink-0">
                      {seat.seatId}
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-[#1E2E68]">
                        Kursi {seat.seatId}
                      </div>
                      <div className="text-[11.5px] text-slate-400">
                        {seat.carriage} · Eksekutif
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveSeat(seat)}
                    aria-label={`Hapus kursi ${seat.seatId} di ${seat.carriage}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {Array.from({
                length: Math.max(0, passengers - selectedSeats.length),
              }).map((_, idx) => (
                <div
                  key={`empty-slot-${idx}`}
                  className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-3.5 py-3 flex items-center justify-between text-[12px] text-slate-400"
                >
                  <span>
                    Penumpang {selectedSeats.length + idx + 1} — Belum memilih kursi
                  </span>
                  <span className="font-semibold text-[#F15A24]">Pilih di peta</span>
                </div>
              ))}
            </div>

            {/* Informasi Penting */}
            <div className="pt-4 border-t border-slate-100 mb-5">
              <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#1E2E68] mb-2.5">
                <Info className="w-3.5 h-3.5 text-[#1E2E68]" />
                <span>Informasi Penting</span>
              </div>
              <ul className="space-y-1.5 text-[12px] text-slate-500">
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>Pastikan kursi yang dipilih sudah sesuai.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>Kursi dapat diubah sebelum pembayaran.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-400 mt-2 shrink-0" />
                  <span>Kursi akan dikunci setelah pembayaran.</span>
                </li>
              </ul>
            </div>

            {/* Total Price */}
            <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between mb-4">
              <span className="text-[12px] text-slate-500">
                Total · {passengers} penumpang
              </span>
              <span className="text-[20px] font-extrabold text-[#1E2E68]">
                {formatRupiah(totalFare)}
              </span>
            </div>

            {/* Continue Button */}
            <button
              type="button"
              disabled={!isReady}
              onClick={onContinueToPayment}
              className={`w-full h-12 rounded-xl font-bold text-[13.5px] inline-flex items-center justify-center gap-2 transition-all ${
                isReady
                  ? 'bg-[#F15A24] hover:bg-[#df4e1a] text-white shadow-sm active:scale-[0.99]'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>Lanjut ke Pembayaran</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Safe Storage Badge */}
          <div className="rounded-xl bg-[#EEF2F8] px-4 py-3 flex items-center gap-2.5 text-[12px] font-semibold text-[#1E2E68]">
            <ShieldCheck className="w-4 h-4 text-[#1E2E68] shrink-0" />
            <span>Pilihan Anda tersimpan dengan aman</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
