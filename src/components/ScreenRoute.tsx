import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  TrainFront,
  User,
} from 'lucide-react';
import {
  STATIONS,
  formatRupiah,
  formatShortDate,
  getSegmentInfo,
  parseIndonesianDate,
} from '../data/kaiData';

interface ScreenRouteProps {
  origin: string;
  destination: string;
  date: string;
  passengers: number;
  onChangeOrigin: (stationLabel: string) => void;
  onChangeDestination: (stationLabel: string) => void;
  onSwapStations: () => void;
  onChangeDate: (newDate: string) => void;
  onChangePassengers: (count: number) => void;
  onSearchTrain: () => void;
  onQuickRebook: (newOrigin: string, newDestination: string) => void;
  onOpenInfo: (title: string, description: string) => void;
}

type OpenPopover = 'origin' | 'destination' | 'date' | 'passengers' | null;

const MONTH_NAMES_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function ScreenRoute({
  origin,
  destination,
  date,
  passengers,
  onChangeOrigin,
  onChangeDestination,
  onSwapStations,
  onChangeDate,
  onChangePassengers,
  onSearchTrain,
  onQuickRebook,
  onOpenInfo,
}: ScreenRouteProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [swapRotated, setSwapRotated] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedSelectedDate = parseIndonesianDate(date);
  const [viewYear, setViewYear] = useState<number>(parsedSelectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(parsedSelectedDate.getMonth());

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const originOptions = STATIONS.filter((s) => s.label !== destination);
  const destinationOptions = STATIONS.filter((s) => s.label !== origin);
  const activeSegment = getSegmentInfo(origin, destination);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const calendarCells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(d);
  }

  const handleSwapClick = () => {
    setSwapRotated((prev) => !prev);
    onSwapStations();
  };

  return (
    <main className="max-w-[980px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1E2E68] via-[#22357A] to-[#2B4192] text-white px-6 sm:px-9 py-7 sm:py-8 shadow-sm">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] uppercase text-blue-100/90 mb-2.5">
              <TrainFront className="w-3.5 h-3.5" />
              <span>PERJALANAN ANDA DIMULAI DI SINI</span>
            </div>
            <h1 className="text-[26px] sm:text-[31px] font-extrabold tracking-tight text-white leading-tight">
              Pesan tiket kereta api
            </h1>
            <p className="text-[13.5px] text-blue-100/85 mt-1.5">
              Cepat, mudah, dan nyaman. Temukan perjalanan terbaik Anda bersama KAI.
            </p>
          </div>

          <div className="shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/8 border border-white/20 text-[12px] font-semibold text-white/95">
              <ShieldCheck className="w-4 h-4 text-blue-200" />
              <span>Layanan resmi KAI</span>
            </div>
          </div>
        </div>
      </section>

      {/* Search Card */}
      <section
        ref={containerRef}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(30,46,104,0.04)] p-5 sm:p-7"
      >
        <h2 className="text-[16px] font-bold text-[#1E2E68] mb-4">Mau ke mana hari ini?</h2>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          {/* Origin Dropdown */}
          <div className="relative flex-1 min-w-0">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((cur) => (cur === 'origin' ? null : 'origin'))
              }
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all ${
                openPopover === 'origin'
                  ? 'border-[#1E2E68] ring-2 ring-[#1E2E68]/10 bg-slate-50/40'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 mb-1">
                <span>Stasiun asal</span>
                <ChevronDown className="w-3 h-3" />
              </div>
              <div className="flex items-center gap-2">
                <TrainFront className="w-4 h-4 text-[#1E2E68] shrink-0" />
                <span className="text-[13.5px] font-bold text-[#1E2E68] truncate">
                  {origin}
                </span>
              </div>
            </button>

            {openPopover === 'origin' && (
              <div className="absolute left-0 top-full mt-2 w-full sm:w-72 bg-white rounded-xl border border-slate-200 shadow-xl z-30 py-1.5">
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pilih Stasiun Keberangkatan
                </div>
                {originOptions.map((st) => {
                  const selected = st.label === origin;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => {
                        onChangeOrigin(st.label);
                        setOpenPopover(null);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors ${
                        selected ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-bold text-[#1E2E68]">
                          {st.label}
                        </div>
                        <div className="text-[11px] text-slate-400">{st.city}</div>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[#F15A24]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Swap Button */}
          <div className="flex items-center justify-center shrink-0 self-center">
            <button
              type="button"
              onClick={handleSwapClick}
              aria-label="Tukar stasiun asal dan tujuan"
              title="Tukar stasiun"
              className="w-9 h-9 rounded-full border border-slate-200 bg-white text-[#1E2E68] hover:border-[#1E2E68] hover:bg-slate-50 flex items-center justify-center transition-all shadow-2xs"
            >
              <ArrowLeftRight
                className={`w-4 h-4 transition-transform duration-200 ${
                  swapRotated ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Destination Dropdown */}
          <div className="relative flex-[1.15] min-w-0">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((cur) =>
                  cur === 'destination' ? null : 'destination'
                )
              }
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all ${
                openPopover === 'destination'
                  ? 'border-[#1E2E68] ring-2 ring-[#1E2E68]/10 bg-slate-50/40'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 mb-1">
                <span>Stasiun tujuan</span>
                <ChevronDown className="w-3 h-3" />
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1E2E68] shrink-0" />
                <span className="text-[13.5px] font-bold text-[#1E2E68] truncate">
                  {destination}
                </span>
              </div>
            </button>

            {openPopover === 'destination' && (
              <div className="absolute left-0 top-full mt-2 w-full sm:w-72 bg-white rounded-xl border border-slate-200 shadow-xl z-30 py-1.5">
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pilih Stasiun Tujuan
                </div>
                {destinationOptions.map((st) => {
                  const selected = st.label === destination;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => {
                        onChangeDestination(st.label);
                        setOpenPopover(null);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors ${
                        selected ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-bold text-[#1E2E68]">
                          {st.label}
                        </div>
                        <div className="text-[11px] text-slate-400">{st.city}</div>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[#F15A24]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Departure Date Picker */}
          <div className="relative lg:w-[156px] shrink-0">
            <button
              type="button"
              onClick={() => {
                const d = parseIndonesianDate(date);
                setViewYear(d.getFullYear());
                setViewMonth(d.getMonth());
                setOpenPopover((cur) => (cur === 'date' ? null : 'date'));
              }}
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all ${
                openPopover === 'date'
                  ? 'border-[#1E2E68] ring-2 ring-[#1E2E68]/10 bg-slate-50/40'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-400 mb-1">
                Tanggal berangkat
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#1E2E68] shrink-0" />
                <span className="text-[13.5px] font-bold text-[#1E2E68] whitespace-nowrap">
                  {date}
                </span>
              </div>
            </button>

            {openPopover === 'date' && (
              <div className="absolute left-0 lg:right-0 lg:left-auto top-full mt-2 w-72 bg-white rounded-xl border border-slate-200 shadow-xl z-30 p-4">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-[#1E2E68]"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-[13px] font-bold text-[#1E2E68]">
                    {MONTH_NAMES_FULL[viewMonth]} {viewYear}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-[#1E2E68]"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                  {DAY_HEADERS.map((dh) => (
                    <div
                      key={dh}
                      className="text-[10.5px] font-semibold text-slate-400 py-1"
                    >
                      {dh}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((dayNum, idx) => {
                    if (dayNum === null) {
                      return <div key={`empty-${idx}`} className="h-8" />;
                    }
                    const candidate = new Date(viewYear, viewMonth, dayNum);
                    const formatted = formatShortDate(candidate);
                    const isSelected = formatted === date;
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => {
                          onChangeDate(formatted);
                          setOpenPopover(null);
                        }}
                        className={`h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#F15A24] text-white shadow-xs'
                            : 'text-[#1E2E68] hover:bg-slate-100'
                        }`}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Passenger Stepper */}
          <div className="relative lg:w-[144px] shrink-0">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((cur) =>
                  cur === 'passengers' ? null : 'passengers'
                )
              }
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all ${
                openPopover === 'passengers'
                  ? 'border-[#1E2E68] ring-2 ring-[#1E2E68]/10 bg-slate-50/40'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-400 mb-1 whitespace-nowrap">
                Jumlah penumpang
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#1E2E68] shrink-0" />
                <span className="text-[13.5px] font-bold text-[#1E2E68] whitespace-nowrap">
                  {passengers} Dewasa
                </span>
              </div>
            </button>

            {openPopover === 'passengers' && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-xl z-30 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[13px] font-bold text-[#1E2E68]">Dewasa</div>
                    <div className="text-[11px] text-slate-400">Usia 3 tahun ke atas</div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={passengers <= 1}
                      onClick={() => onChangePassengers(Math.max(1, passengers - 1))}
                      aria-label="Kurangi penumpang"
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-[#1E2E68] hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center text-[14px] font-bold text-[#1E2E68]">
                      {passengers}
                    </span>
                    <button
                      type="button"
                      disabled={passengers >= 4}
                      onClick={() => onChangePassengers(Math.min(4, passengers + 1))}
                      aria-label="Tambah penumpang"
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-[#1E2E68] hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-400">
                  Maksimal 4 penumpang dewasa per transaksi pemesanan.
                </div>
              </div>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onSearchTrain}
            className="lg:w-[178px] shrink-0 h-[58px] rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white font-bold text-[14px] px-5 inline-flex items-center justify-center gap-2.5 shadow-sm transition-all"
          >
            <span>Cari Kereta</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Train Class & Dynamic Segment Preview */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-500">
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#1E2E68]" />
            <span>KA Anggrek · Eksekutif (EKS) · Lintas Utara PP</span>
          </div>
          <div className="text-[12px] text-slate-400 font-medium">
            Estimasi {activeSegment.duration} ·{' '}
            <span className="font-bold text-[#1E2E68]">
              {formatRupiah(activeSegment.fare)}
            </span>
            /org
          </div>
        </div>
      </section>

      {/* Rute Terakhir */}
      <section className="space-y-3.5 pt-1">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#1E2E68]" />
          <h2 className="text-[15px] font-bold text-[#1E2E68]">Rute Terakhir</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Recent Route 1 */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between gap-4 hover:border-slate-300 transition-all">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
                <TrainFront className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] font-bold text-[#1E2E68] leading-snug">
                  Gambir (GMR) →
                </div>
                <div className="text-[13.5px] font-bold text-[#1E2E68] leading-snug">
                  Surabaya Pasarturi (SBI)
                </div>
                <div className="text-[11.5px] text-slate-400 mt-1">
                  KA Anggrek · 8j 05m · Rp 750.000
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onQuickRebook('Gambir (GMR)', 'Surabaya Pasarturi (SBI)')
              }
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-[12.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68] hover:bg-slate-50 transition-all"
            >
              <span>Pesan Ulang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Recent Route 2 */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between gap-4 hover:border-slate-300 transition-all">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
                <TrainFront className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] font-bold text-[#1E2E68] leading-snug">
                  Surabaya Pasarturi (SBI) →
                </div>
                <div className="text-[13.5px] font-bold text-[#1E2E68] leading-snug">
                  Semarang Tawang (SMT)
                </div>
                <div className="text-[11.5px] text-slate-400 mt-1">
                  KA Anggrek · 2j 35m · Rp 340.000
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onQuickRebook(
                  'Surabaya Pasarturi (SBI)',
                  'Semarang Tawang (SMT)'
                )
              }
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-[12.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68] hover:bg-slate-50 transition-all"
            >
              <span>Pesan Ulang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Info Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
            <TrainFront className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-[14.5px] font-bold text-[#1E2E68]">Info Perjalanan</h3>
            <p className="text-[12.5px] text-slate-400 mt-1">
              Informasi terbaru seputar perjalanan kereta api Anda.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenInfo(
                  'Info Perjalanan KA Anggrek',
                  'KA Anggrek (Eksekutif Lintas Utara PP) melayani rute Gambir — Cirebon — Semarang Tawang — Surabaya Pasarturi dengan fasilitas kursi ergonomis, stopkontak di setiap kursi, dan kereta makan.'
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#1E2E68] hover:text-[#F15A24] transition-colors"
            >
              <span>Lihat informasi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
            <Ticket className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-[14.5px] font-bold text-[#1E2E68]">
              Refund & Reschedule
            </h3>
            <p className="text-[12.5px] text-slate-400 mt-1">
              Panduan lengkap pengembalian dana dan ubah jadwal.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenInfo(
                  'Kebijakan Refund & Reschedule',
                  'Pembatalan tiket dan perubahan jadwal dapat dilakukan melalui aplikasi maupun loket stasiun selambat-lambatnya 1 jam sebelum jadwal keberangkatan KA Anggrek.'
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#1E2E68] hover:text-[#F15A24] transition-colors"
            >
              <span>Pelajari panduan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
