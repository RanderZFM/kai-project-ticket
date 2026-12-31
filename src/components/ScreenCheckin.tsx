import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Luggage,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
  TrainFront,
  User,
} from 'lucide-react';
import { SavedBooking } from '../data/bookingsData';
import QrCodeSvg from './QrCodeSvg';

interface ScreenCheckinProps {
  bookings: SavedBooking[];
  initialCode?: string;
  onCheckIn: (bookingId: string) => void;
  onCompletePendingPayment: (booking: SavedBooking) => void;
  onOpenOrders: () => void;
}

export default function ScreenCheckin({
  bookings,
  initialCode,
  onCheckIn,
  onCompletePendingPayment,
  onOpenOrders,
}: ScreenCheckinProps) {
  const initialMatch = initialCode
    ? bookings.find(
        (item) =>
          item.bookingCode.toUpperCase() ===
          initialCode.trim().toUpperCase().replace(/\s+/g, '')
      )
    : undefined;
  const [codeInput, setCodeInput] = useState(initialMatch?.bookingCode ?? '');
  const [nikInput, setNikInput] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialMatch?.id ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmedId, setConfirmedId] = useState(false);
  const [confirmedBaggage, setConfirmedBaggage] = useState(false);

  const activeTickets = useMemo(
    () => bookings.filter((item) => item.status === 'active'),
    [bookings]
  );
  const checkedInCount = activeTickets.filter((item) => item.isCheckedIn).length;
  // Sumber data tunggal: seluruh status check-in dibaca langsung dari bookings.
  const selected = bookings.find((item) => item.id === selectedId) ?? null;

  const resetChecklist = () => {
    setConfirmedId(false);
    setConfirmedBaggage(false);
  };

  const handlePickTicket = (item: SavedBooking) => {
    setCodeInput(item.bookingCode);
    setNikInput('');
    setError(null);
    resetChecklist();
    setSelectedId(item.id);
  };

  const handleScrollToActiveTickets = () => {
    document
      .getElementById('tiket-aktif')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      setError('Masukkan kode booking terlebih dahulu.');
      setSelectedId(null);
      return;
    }

    const found = bookings.find(
      (item) => item.bookingCode.toUpperCase() === code
    );
    if (!found) {
      setError('Kode booking tidak ditemukan. Periksa kembali kode booking Anda.');
      setSelectedId(null);
      return;
    }

    const nik = nikInput.trim();
    if (nik && !found.passengerNik.includes(nik)) {
      setError('NIK tidak cocok dengan data penumpang pada tiket ini.');
      setSelectedId(null);
      return;
    }

    setError(null);
    resetChecklist();
    setSelectedId(found.id);
  };

  const handleCheckInNow = () => {
    if (!selected || selected.status !== 'active' || selected.isCheckedIn) return;
    onCheckIn(selected.id);
    resetChecklist();
  };

  const renderStatusNotice = (item: SavedBooking) => {
    if (item.status === 'pending') {
      return (
        <div className="rounded-xl border border-[#F15A24]/30 bg-[#F15A24]/10 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4.5 h-4.5 text-[#F15A24] shrink-0 mt-0.5" />
            <div>
              <div className="text-[13.5px] font-bold text-[#1E2E68]">
                Selesaikan pembayaran terlebih dahulu
              </div>
              <p className="text-[12px] text-slate-600 mt-1">
                Tiket {item.bookingCode} berstatus menunggu pembayaran. Check-in
                tersedia setelah pembayaran selesai.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCompletePendingPayment(item)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] text-white text-[12.5px] font-bold"
          >
            <span>Lanjutkan Bayar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    if (item.status === 'cancelled') {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5">
          <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-[13.5px] font-bold text-rose-700">
              Tiket dibatalkan — tidak dapat di-check-in
            </div>
            <p className="text-[12px] text-rose-700/80 mt-1">
              {item.cancelReason
                ? `Alasan: ${item.cancelReason}.`
                : 'Pesanan ini telah dibatalkan.'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-2.5">
        <AlertCircle className="w-4.5 h-4.5 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <div className="text-[13.5px] font-bold text-[#1E2E68]">
            Perjalanan sudah selesai — tidak dapat di-check-in
          </div>
          <p className="text-[12px] text-slate-600 mt-1">
            Tiket {item.bookingCode} berstatus selesai dan boarding pass tidak
            dapat diterbitkan ulang.
          </p>
        </div>
      </div>
    );
  };

  const renderBoardingPass = (item: SavedBooking) => (
    <section
      id="boarding-pass"
      className="bg-white rounded-2xl border border-[#16A34A]/30 p-5 sm:p-6 shadow-[0_2px_14px_rgba(22,163,74,0.06)] space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-slate-200">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            E-Boarding Pass
          </div>
          <div className="text-[18px] font-extrabold text-[#1E2E68] mt-0.5">
            {item.bookingCode}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16A34A]/10 border border-[#16A34A]/30 text-[#16A34A] text-[12px] font-extrabold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Sudah Check-in</span>
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="p-2.5 bg-white rounded-xl border border-slate-200 shrink-0">
          <QrCodeSvg
            value={`BOARDING|${item.bookingCode}|${item.seats.join(',')}|${item.passengerNik}`}
            size={132}
          />
        </div>
        <div className="min-w-0 w-full text-center sm:text-left">
          <div className="text-[17px] font-extrabold text-[#1E2E68]">
            {item.originCode} <ArrowRight className="w-4 h-4 inline text-[#F15A24]" />{' '}
            {item.destinationCode}
          </div>
          <div className="text-[12.5px] text-slate-500 mt-0.5">
            {item.origin} → {item.destination}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-left">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Kereta
              </div>
              <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5">
                {item.trainName}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Jadwal
              </div>
              <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5">
                {item.departureDate} · {item.departureTime}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Gerbong / Kursi
              </div>
              <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5">
                {item.carriage} · {item.seats.join(', ')}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Penumpang
              </div>
              <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5 break-words">
                {item.passengerName}
              </div>
              <div className="text-[11px] text-slate-400">NIK: {item.passengerNik}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-dashed border-slate-200 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex-1 h-11 px-4 rounded-xl bg-[#1E2E68] hover:bg-[#162352] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / Simpan Boarding Pass</span>
        </button>
        <button
          type="button"
          onClick={onOpenOrders}
          className="flex-1 h-11 px-4 rounded-xl border border-[#1E2E68]/25 text-[#1E2E68] hover:bg-[#1E2E68]/5 text-[12.5px] font-bold inline-flex items-center justify-center gap-2"
        >
          <span>Lihat di Pesanan Saya</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );

  const renderCheckinForm = (item: SavedBooking) => (
    <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Konfirmasi Check-in
          </div>
          <h2 className="text-[16px] font-bold text-[#1E2E68] mt-0.5">
            {item.bookingCode} · {item.originCode} → {item.destinationCode}
          </h2>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
          Belum Check-in
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-xl bg-[#F4F6F9] p-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <TrainFront className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Kereta & Jadwal
            </div>
            <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5 break-words">
              {item.trainName} · {item.departureDate} ·{' '}
              {item.departureTime.replace(/\s*WIB$/i, '')} WIB
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2.5 min-w-0">
          <User className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Penumpang
            </div>
            <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5 break-words">
              {item.passengerName}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {item.passengers} Dewasa
            </div>
            <div className="text-[11px] text-slate-400">NIK: {item.passengerNik}</div>
          </div>
        </div>
        <div className="sm:col-span-2 flex items-start gap-2.5 min-w-0">
          <MapPin className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Rute & Tempat Duduk
            </div>
            <div className="text-[12.5px] font-bold text-[#1E2E68] mt-0.5 break-words">
              {item.origin} → {item.destination} · {item.carriage} · Kursi{' '}
              {item.seats.join(', ')}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="text-[12.5px] font-bold text-[#1E2E68]">
          Konfirmasi ketentuan check-in
        </div>
        <label className="flex items-start gap-2.5 text-[12.5px] text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmedId}
            onChange={(e) => setConfirmedId(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#1E2E68] shrink-0"
          />
          <span>Saya membawa identitas resmi sesuai data pemesanan.</span>
        </label>
        <label className="flex items-start gap-2.5 text-[12.5px] text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmedBaggage}
            onChange={(e) => setConfirmedBaggage(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#1E2E68] shrink-0"
          />
          <span>
            Barang bawaan saya sesuai ketentuan KA Anggrek (maksimal 20 kg per
            penumpang).
          </span>
        </label>
      </div>

      <button
        type="button"
        disabled={!confirmedId || !confirmedBaggage}
        onClick={handleCheckInNow}
        className={`w-full h-12 rounded-xl text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-all ${
          confirmedId && confirmedBaggage
            ? 'bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white shadow-sm'
            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Check className="w-4 h-4" />
        <span>Check-in Sekarang</span>
      </button>
      {(!confirmedId || !confirmedBaggage) && (
        <p className="text-[11.5px] text-slate-400 text-center -mt-2">
          Centang kedua ketentuan di atas untuk menerbitkan E-Boarding Pass.
        </p>
      )}
    </section>
  );

  return (
    <main className="max-w-[980px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#1E2E68] tracking-tight">
          Check-in Online
        </h1>
        <p className="text-[13.5px] text-slate-500 mt-1">
          Masukkan kode booking untuk mengonfirmasi perjalanan dan menampilkan
          E-Boarding Pass.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-5">
          {/* Form Pencarian Tiket */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
            <h2 className="text-[15.5px] font-bold text-[#1E2E68] mb-4">
              Cari Tiket
            </h2>
            <form onSubmit={handleSearch} className="space-y-3.5">
              <div>
                <label
                  htmlFor="checkin-code"
                  className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
                >
                  Kode Booking
                </label>
                <input
                  id="checkin-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) =>
                    setCodeInput(e.target.value.toUpperCase().replace(/\s+/g, ''))
                  }
                  placeholder="Contoh: KAI92X"
                  autoComplete="off"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13.5px] font-bold uppercase tracking-wide text-[#1E2E68] placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
                />
              </div>
              <div>
                <label
                  htmlFor="checkin-nik"
                  className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
                >
                  Verifikasi NIK{' '}
                  <span className="font-medium text-slate-400">(Opsional)</span>
                </label>
                <input
                  id="checkin-nik"
                  type="text"
                  value={nikInput}
                  onChange={(e) => setNikInput(e.target.value)}
                  placeholder="Mis. 01"
                  autoComplete="off"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-semibold text-[#1E2E68] placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Cocokkan 2 digit akhir NIK yang tampil pada tiket (contoh: 01).
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-start gap-2 text-[12.5px] font-semibold text-rose-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  className="flex-1 h-11 px-4 rounded-xl bg-[#1E2E68] hover:bg-[#162352] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Cari Tiket</span>
                </button>
                <button
                  type="button"
                  onClick={handleScrollToActiveTickets}
                  className="md:hidden flex-1 h-11 px-4 rounded-xl border border-slate-200 bg-white hover:border-[#1E2E68] text-[#1E2E68] text-[12.5px] font-bold"
                >
                  Pilih dari Tiket Aktif
                </button>
              </div>
            </form>
          </section>

          {/* Hasil Pencarian */}
          {selected && selected.status !== 'active' && renderStatusNotice(selected)}
          {selected &&
            selected.status === 'active' &&
            (selected.isCheckedIn
              ? renderBoardingPass(selected)
              : renderCheckinForm(selected))}
        </div>

        {/* Panel Samping: Daftar Tiket Aktif + Ketentuan */}
        <div className="lg:col-span-4 min-w-0 space-y-5">
          <aside
            id="tiket-aktif"
            className="scroll-mt-24 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)]"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-[#1E2E68]">Tiket Aktif</h2>
                <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                  {checkedInCount}/{activeTickets.length} Sudah Check-in
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EEF2F8] text-[#1E2E68] text-[11px] font-extrabold shrink-0">
                {activeTickets.length}
              </span>
            </div>

            {activeTickets.length === 0 ? (
              <p className="text-[12.5px] text-slate-500 py-5 text-center">
                Belum ada tiket aktif. Pesan tiket baru melalui menu Beranda.
              </p>
            ) : (
              <div className="space-y-2.5 pt-4">
                {activeTickets.map((item) => {
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePickTicket(item)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all min-w-0 ${
                        isSelected
                          ? 'border-[#1E2E68] bg-[#F8FAFD] ring-2 ring-[#1E2E68]/15'
                          : 'border-slate-200 bg-white hover:border-[#1E2E68]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-extrabold text-[#1E2E68]">
                          {item.bookingCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            item.isCheckedIn
                              ? 'bg-[#16A34A]/10 text-[#16A34A]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.isCheckedIn && <CheckCircle2 className="w-3 h-3" />}
                          <span>
                            {item.isCheckedIn ? 'Sudah Check-in' : 'Belum Check-in'}
                          </span>
                        </span>
                      </div>
                      <div className="text-[12px] font-semibold text-slate-700 mt-1.5 break-words">
                        {item.originCode} → {item.destinationCode} · {item.carriage}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 break-words">
                        {item.departureDate} · {item.departureTime} · Kursi{' '}
                        {item.seats.join(', ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
            <h2 className="text-[15px] font-bold text-[#1E2E68]">
              Ketentuan Check-in
            </h2>
            <ul className="mt-4 space-y-3.5">
              <li className="flex items-start gap-2.5 min-w-0">
                <Clock className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
                <p className="text-[12px] text-slate-600 leading-relaxed min-w-0">
                  Check-in online dibuka 24 jam sebelum keberangkatan dan
                  ditutup 60 menit sebelum berangkat.
                </p>
              </li>
              <li className="flex items-start gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
                <p className="text-[12px] text-slate-600 leading-relaxed min-w-0">
                  Bawa identitas resmi (KTP/SIM/Paspor) sesuai nama pemesan.
                </p>
              </li>
              <li className="flex items-start gap-2.5 min-w-0">
                <Luggage className="w-4 h-4 text-[#1E2E68] shrink-0 mt-0.5" />
                <p className="text-[12px] text-slate-600 leading-relaxed min-w-0">
                  Bagasi maksimal 20 kg per penumpang.
                </p>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
