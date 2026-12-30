import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Armchair,
  Clock,
  Info,
  MapPin,
  TrainFront,
  X,
} from 'lucide-react';
import {
  BookingState,
  CarriageName,
  INITIAL_BOOKING_STATE,
  PaymentMethodName,
  STATIONS,
  SeatSelection,
  extractStationCode,
  formatDateWithDay,
  formatTransactionDateStamp,
  generateBookingCode,
  getSegmentInfo,
  groupSeatsByCarriage,
  isSameSeat,
  isSeatOccupied,
  toggleSeatSelection,
} from './data/kaiData';
import {
  SavedBooking,
  computeArrivalTime,
  createSeedBookings,
  loadBookings,
  saveBookings,
} from './data/bookingsData';
import {
  DEFAULT_PROFILE,
  UserProfile,
  loadProfile,
  saveProfile,
} from './data/profileData';
import {
  Footer,
  Header,
  InfoModal,
  Stepper,
  ToastContainer,
  ToastItem,
} from './components/Layout';
import ScreenRoute from './components/ScreenRoute';
import ScreenSeats from './components/ScreenSeats';
import ScreenPayment from './components/ScreenPayment';
import ScreenSuccess from './components/ScreenSuccess';
import ScreenOrders from './components/ScreenOrders';
import ScreenCheckin from './components/ScreenCheckin';
import AccountModal from './components/AccountModal';
import QuickSearch from './components/QuickSearch';

export default function App() {
  const [booking, setBooking] = useState<BookingState>(INITIAL_BOOKING_STATE);
  const [activeView, setActiveView] = useState<'booking' | 'orders' | 'checkin'>(
    'booking'
  );
  const [bookings, setBookings] = useState<SavedBooking[]>(() => loadBookings());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [checkinInitialCode, setCheckinInitialCode] = useState('');
  const [resumingPendingBooking, setResumingPendingBooking] = useState<{
    id: string;
    expiresAt: number | null;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modalInfo, setModalInfo] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const toastCounterRef = useRef(1);

  useEffect(() => {
    saveBookings(bookings);
  }, [bookings]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const addToast = useCallback((message: string, submessage?: string) => {
    const id = toastCounterRef.current++;
    setToasts((prev) => [...prev, { id, message, submessage }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeOrigin = (newOrigin: string) => {
    setBooking((prev) => {
      if (newOrigin === prev.destination) {
        return {
          ...prev,
          origin: newOrigin,
          destination: prev.origin,
        };
      }
      return { ...prev, origin: newOrigin };
    });
  };

  const handleChangeDestination = (newDestination: string) => {
    setBooking((prev) => {
      if (newDestination === prev.origin) {
        return {
          ...prev,
          destination: newDestination,
          origin: prev.destination,
        };
      }
      return { ...prev, destination: newDestination };
    });
  };

  const handleSwapStations = () => {
    setBooking((prev) => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
  };

  const handleChangeDate = (newDate: string) => {
    setBooking((prev) => ({ ...prev, date: newDate }));
  };

  const handleChangePassengers = (count: number) => {
    const safeCount = Math.max(1, Math.min(4, count));
    setBooking((prev) => ({
      ...prev,
      passengers: safeCount,
      selectedSeats: prev.selectedSeats.slice(0, safeCount),
    }));
  };

  const handleSearchTrain = () => {
    setBooking((prev) => ({ ...prev, step: 2 }));
    scrollToTop();
  };

  const handleQuickRebook = (newOrigin: string, newDestination: string) => {
    setBooking((prev) => ({
      ...prev,
      origin: newOrigin,
      destination: newDestination,
      step: 2,
    }));
    addToast(
      'Rute berhasil dimuat',
      `${newOrigin} → ${newDestination}`
    );
    scrollToTop();
  };

  const handleChangeCarriage = (activeCarriage: CarriageName) => {
    setBooking((prev) => ({ ...prev, activeCarriage }));
  };

  const handleToggleSeat = (seat: SeatSelection) => {
    if (isSeatOccupied(seat)) return;

    if (
      booking.passengers > 1 &&
      booking.selectedSeats.length >= booking.passengers &&
      !booking.selectedSeats.some((selected) => isSameSeat(selected, seat))
    ) {
      addToast(
        `Maksimal ${booking.passengers} kursi dipilih`,
        'Hapus kursi yang aktif terlebih dahulu jika ingin mengganti posisi duduk.'
      );
      return;
    }

    setBooking((prev) => ({
      ...prev,
      selectedSeats: toggleSeatSelection(prev.selectedSeats, seat, prev.passengers),
    }));
  };

  const handleRemoveSeat = (seat: SeatSelection) => {
    setBooking((prev) => ({
      ...prev,
      selectedSeats: prev.selectedSeats.filter((selected) => !isSameSeat(selected, seat)),
    }));
  };

  const handleContinueToPayment = () => {
    if (booking.selectedSeats.length !== booking.passengers) return;
    setBooking((prev) => ({ ...prev, step: 3 }));
    scrollToTop();
  };

  const handleSelectPaymentMethod = (paymentMethod: PaymentMethodName) => {
    setBooking((prev) => ({ ...prev, paymentMethod }));
  };

  const handlePayNow = () => {
    if (booking.selectedSeats.length !== booking.passengers) {
      setBooking((prev) => ({ ...prev, step: 2 }));
      return;
    }

    if (resumingPendingBooking) {
      const targetId = resumingPendingBooking.id;
      setBookings((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                status: 'active',
                expiresAt: null,
                paymentMethod: booking.paymentMethod,
              }
            : item
        )
      );
      setResumingPendingBooking(null);
      setBooking((prev) => ({ ...prev, step: 4 }));
      addToast(
        'Pembayaran berhasil diverifikasi',
        `Kode Booking Anda: ${booking.bookingCode}`
      );
      scrollToTop();
      return;
    }

    let nextCode = generateBookingCode(booking.bookingCode);
    while (bookings.some((b) => b.bookingCode === nextCode)) {
      nextCode = generateBookingCode(nextCode);
    }
    const nextTrxSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const segment = getSegmentInfo(booking.origin, booking.destination);
    const originCode = extractStationCode(booking.origin);
    const destinationCode = extractStationCode(booking.destination);
    const originStation = STATIONS.find((s) => s.code === originCode);
    const destinationStation = STATIONS.find((s) => s.code === destinationCode);
    const totalPrice = segment.fare * booking.passengers;
    const serviceFee = 5000;
    const ticketPrice = totalPrice - serviceFee;
    const groupedCarriages = groupSeatsByCarriage(booking.selectedSeats);
    const carriageLabel =
      groupedCarriages.map((g) => g.carriage).join(', ') || booking.activeCarriage;
    const departureTime = segment.departureTime.replace(/\s*WIB/i, '');
    const arrivalTime = computeArrivalTime(departureTime, segment.duration);
    const trxId = `TRX-${formatTransactionDateStamp(booking.date)}-${nextTrxSuffix}`;

    const newSavedBooking: SavedBooking = {
      id: `bk-${nextCode.toLowerCase()}-${Date.now()}`,
      bookingCode: nextCode,
      trxId,
      status: 'active',
      trainName: 'KA Anggrek',
      className: 'Eksekutif (AA)',
      origin: originStation?.name ?? booking.origin,
      originCode,
      destination: destinationStation?.name ?? booking.destination,
      destinationCode,
      departureDate: formatDateWithDay(booking.date),
      departureTime,
      arrivalTime,
      duration: segment.duration,
      passengers: booking.passengers,
      carriage: carriageLabel,
      seats: booking.selectedSeats.map((s) => s.seatId),
      passengerName: profile.name,
      passengerNik: profile.nik,
      paymentMethod: booking.paymentMethod,
      ticketPrice,
      serviceFee,
      totalPrice,
      isCheckedIn: false,
      expiresAt: null,
      cancelReason: null,
      refundAmount: null,
      createdAt: Date.now(),
    };

    setBookings((prev) =>
      prev.some((b) => b.bookingCode === nextCode)
        ? prev
        : [newSavedBooking, ...prev]
    );

    setBooking((prev) => ({
      ...prev,
      bookingCode: nextCode,
      transactionSuffix: nextTrxSuffix,
      step: 4,
    }));
    addToast(
      'Pembayaran berhasil diverifikasi',
      `Kode Booking Anda: ${nextCode}`
    );
    scrollToTop();
  };

  const handleCopyBookingCode = () => {
    addToast(
      'Kode Booking berhasil disalin!',
      `Kode ${booking.bookingCode} telah tersalin ke papan klip.`
    );
  };

  const handleDownloadPdf = () => {
    addToast(
      'E-Ticket (PDF) berhasil diunduh',
      `E-Ticket_${booking.bookingCode}_KA-Anggrek.pdf siap disimpan.`
    );
  };

  const handleResetToHome = () => {
    setBooking(INITIAL_BOOKING_STATE);
    setResumingPendingBooking(null);
    setActiveView('booking');
    addToast('Kembali ke Beranda', 'Siap untuk pemesanan perjalanan berikutnya.');
    scrollToTop();
  };

  const normalizePaymentMethod = (method: string): PaymentMethodName => {
    if (method.startsWith('Transfer Bank')) return 'Transfer Bank';
    if (method.startsWith('E-Wallet')) return 'E-Wallet';
    if (method === 'QRIS') return 'QRIS';
    if (method === 'Minimarket') return 'Minimarket';
    return 'Kartu Debit / Kredit';
  };

  const buildBookingStateFromSaved = (
    saved: SavedBooking,
    targetStep: 1 | 3 | 4
  ): BookingState => {
    const originStation = STATIONS.find((s) => s.code === saved.originCode);
    const destinationStation = STATIONS.find((s) => s.code === saved.destinationCode);
    const dateStr = saved.departureDate.includes(',')
      ? saved.departureDate.split(',')[1].trim()
      : saved.departureDate;
    const firstCarriage = (saved.carriage.split(',')[0].trim() || 'Gerbong 1') as CarriageName;
    const validCarriage: CarriageName =
      firstCarriage === 'Gerbong 1' ||
      firstCarriage === 'Gerbong 2' ||
      firstCarriage === 'Gerbong 3'
        ? firstCarriage
        : 'Gerbong 1';
    const selectedSeats: SeatSelection[] = saved.seats.map((seatId) => ({
      carriage: validCarriage,
      seatId,
    }));
    const trxParts = saved.trxId.split('-');
    const trxSuffix = trxParts[trxParts.length - 1] || '8842';

    return {
      step: targetStep,
      origin: originStation?.label ?? `${saved.origin} (${saved.originCode})`,
      destination:
        destinationStation?.label ?? `${saved.destination} (${saved.destinationCode})`,
      date: dateStr,
      passengers: saved.passengers,
      activeCarriage: validCarriage,
      selectedSeats,
      paymentMethod: normalizePaymentMethod(saved.paymentMethod),
      bookingCode: saved.bookingCode,
      transactionSuffix: trxSuffix,
    };
  };

  const handleOpenOrders = () => {
    setActiveView('orders');
    scrollToTop();
  };

  const handleOpenCheckin = () => {
    setResumingPendingBooking(null);
    setCheckinInitialCode('');
    setActiveView('checkin');
    scrollToTop();
  };

  const handleOpenCheckinWithCode = (code: string) => {
    setResumingPendingBooking(null);
    setCheckinInitialCode(code);
    setActiveView('checkin');
    scrollToTop();
  };

  const handleGoToRouteSearch = () => {
    setResumingPendingBooking(null);
    setBooking((prev) => ({ ...prev, step: 1 }));
    setActiveView('booking');
    scrollToTop();
  };

  const handleSaveProfile = (next: UserProfile) => {
    setProfile(next);
    setAccountOpen(false);
    addToast(
      'Profil berhasil disimpan',
      'Data Penumpang di Step 2 & Step 3 telah diperbarui.'
    );
  };

  const handleResetDemo = () => {
    setProfile(DEFAULT_PROFILE);
    setBookings(createSeedBookings());
    setResumingPendingBooking(null);
    setBooking(INITIAL_BOOKING_STATE);
    setAccountOpen(false);
    setSearchOpen(false);
    setActiveView('booking');
    addToast('Data demo direset', 'Profil dan Pesanan Saya kembali ke data awal.');
    scrollToTop();
  };

  const handleNavigateToStep1FromOrders = () => {
    setResumingPendingBooking(null);
    setBooking((prev) => ({ ...prev, step: 1 }));
    setActiveView('booking');
    scrollToTop();
  };

  const handleCopyOrderBookingCode = (bookingCode: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(bookingCode).catch(() => {});
    }
    addToast(
      'Kode booking disalin',
      `Kode ${bookingCode} telah tersalin ke papan klip.`
    );
  };

  const handleToggleCheckIn = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((item) => {
        if (item.id !== bookingId) return item;
        const nextCheckedIn = true; // always set to true, not toggle
        addToast(
          'Check-in Online Berhasil',
          `E-Boarding Pass untuk kode ${item.bookingCode} sudah siap digunakan.`
        );
        return { ...item, isCheckedIn: nextCheckedIn };
      })
    );
  };

  const handleViewETicketFromOrders = (saved: SavedBooking) => {
    setResumingPendingBooking(null);
    setBooking(buildBookingStateFromSaved(saved, 4));
    setActiveView('booking');
    scrollToTop();
  };

  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleBooking, setRescheduleBooking] = useState<SavedBooking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTime, setRescheduleTime] = useState<string>('08.30');

  const handleRescheduleBookingFromOrders = (saved: SavedBooking) => {
    setResumingPendingBooking(null);
    setRescheduleBooking(saved);
    setRescheduleDate(saved.departureDate);
    setRescheduleTime('08.30');
    setIsRescheduling(true);
    scrollToTop();
  };

  const handleRescheduleSave = () => {
    if (!rescheduleBooking || !rescheduleDate) return;
    const segment = getSegmentInfo(rescheduleBooking.origin, rescheduleBooking.destination);
    const depMatch = rescheduleBooking.departureTime.match(/(\d{1,2})[.:](\d{2})/);
    const depMinutes = depMatch ? parseInt(depMatch[1], 10) * 60 + parseInt(depMatch[2], 10) : 510; // 08.30 default
    const durMatch = rescheduleBooking.duration.match(/(\d+)j\s*(\d+)m/);
    const durMinutes = durMatch ? parseInt(durMatch[1], 10) * 60 + parseInt(durMatch[2], 10) : 0;
    const totalMinutes = (depMinutes + durMinutes) % (24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    const arrival = `${hh}.${mm}`;

    const newDepartureTime = rescheduleTime === '08.30' ? '08.30 WIB' : '20.30 WIB';
    const newArrivalTime = rescheduleTime === '08.30' ? arrival : '04.35'; // 20.30 + 8j05m = 04.35 next day

    setBookings((prev) =>
      prev.map((item) => {
        if (item.id !== rescheduleBooking.id) return item;
        return {
          ...item,
          departureDate: rescheduleDate,
          departureTime: newDepartureTime,
          arrivalTime: newArrivalTime,
          isCheckedIn: false, // reset check-in when schedule changes
        };
      })
    );
    setIsRescheduling(false);
    setRescheduleBooking(null);
    setRescheduleDate('');
    setRescheduleTime('08.30');
    setActiveView('booking');
    addToast(
      `Jadwal berhasil diperbarui ke ${rescheduleDate} · ${newDepartureTime}`
    );
    scrollToTop();
  };

  const handleRescheduleCancel = () => {
    setIsRescheduling(false);
    setRescheduleBooking(null);
    setRescheduleDate('');
    setRescheduleTime('08.30');
  };

  const handleCompletePendingPayment = (saved: SavedBooking) => {
    setResumingPendingBooking({ id: saved.id, expiresAt: saved.expiresAt });
    setBooking(buildBookingStateFromSaved(saved, 3));
    setActiveView('booking');
    scrollToTop();
  };

  const handleExpirePendingBookings = useCallback((bookingIds: string[]) => {
    if (bookingIds.length === 0) return;
    setBookings((prev) =>
      prev.map((item) =>
        bookingIds.includes(item.id) && item.status === 'pending'
          ? {
              ...item,
              status: 'cancelled',
              expiresAt: null,
              cancelReason: 'Batas waktu pembayaran habis',
              refundAmount: 0,
            }
          : item
      )
    );
  }, []);

  const handleCancelBooking = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((item) => {
        if (item.id !== bookingId) return item;
        addToast(
          'Pesanan Dibatalkan',
          `Tiket ${item.bookingCode} telah dibatalkan.`
        );
        return {
          ...item,
          status: 'cancelled',
          expiresAt: null,
          isCheckedIn: false,
          cancelReason: 'Dibatalkan oleh penumpang',
          refundAmount: Math.round(item.ticketPrice * 0.75),
        };
      })
    );
  };

  const handleRebookFromOrders = (originCode: string, destinationCode: string) => {
    const originStation = STATIONS.find((s) => s.code === originCode);
    const destinationStation = STATIONS.find((s) => s.code === destinationCode);
    setBooking((prev) => ({
      ...prev,
      origin: originStation?.label ?? prev.origin,
      destination: destinationStation?.label ?? prev.destination,
      step: 1,
    }));
    setActiveView('booking');
    scrollToTop();
  };

  const handleBack = () => {
    setBooking((prev) => {
      if (prev.step === 2) return { ...prev, step: 1 };
      if (prev.step === 3) return { ...prev, step: 2 };
      return prev;
    });
    scrollToTop();
  };

  useEffect(() => {
    function handleEscapeKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setIsRescheduling(false);
      setRescheduleBooking(null);
      setRescheduleDate('');
      setRescheduleTime('08.30');
      setModalInfo(null);
      setAccountOpen(false);
      setSearchOpen(false);
    }
    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, [isRescheduling, modalInfo]);

  const handleStepClick = (targetStep: 1 | 2 | 3) => {
    setBooking((prev) => {
      if (prev.step === 4 || targetStep >= prev.step) return prev;
      return { ...prev, step: targetStep };
    });
    scrollToTop();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#1E2E68]">
      <Header
        step={booking.step}
        activeView={activeView}
        onBack={booking.step === 2 || booking.step === 3 ? handleBack : undefined}
        onLogoClick={() => {
          if (activeView !== 'booking') {
            setActiveView('booking');
            setBooking((prev) => ({ ...prev, step: 1 }));
            scrollToTop();
          } else if (booking.step === 4) {
            handleResetToHome();
          } else {
            setBooking((prev) => ({ ...prev, step: 1 }));
            scrollToTop();
          }
        }}
        onOpenOrders={handleOpenOrders}
        onOpenCheckin={handleOpenCheckin}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {activeView === 'booking' && (
        <Stepper step={booking.step} onStepClick={handleStepClick} />
      )}

      <div className="flex-1 flex flex-col">
        {activeView === 'checkin' ? (
          <ScreenCheckin
            bookings={bookings}
            initialCode={checkinInitialCode}
            onCheckIn={handleToggleCheckIn}
            onCompletePendingPayment={handleCompletePendingPayment}
            onOpenOrders={handleOpenOrders}
          />
        ) : activeView === 'orders' ? (
          <ScreenOrders
            bookings={bookings}
            onNavigateToStep1={handleNavigateToStep1FromOrders}
            onCopyBookingCode={handleCopyOrderBookingCode}
            onToggleCheckIn={handleToggleCheckIn}
            onViewETicket={handleViewETicketFromOrders}
            onRescheduleBooking={handleRescheduleBookingFromOrders}
            onCompletePendingPayment={handleCompletePendingPayment}
            onExpirePendingBookings={handleExpirePendingBookings}
            onCancelBooking={handleCancelBooking}
            onRebookRoute={handleRebookFromOrders}
          />
        ) : (
          <>
        {booking.step === 1 && (
          <ScreenRoute
            origin={booking.origin}
            destination={booking.destination}
            date={booking.date}
            passengers={booking.passengers}
            onChangeOrigin={handleChangeOrigin}
            onChangeDestination={handleChangeDestination}
            onSwapStations={handleSwapStations}
            onChangeDate={handleChangeDate}
            onChangePassengers={handleChangePassengers}
            onSearchTrain={handleSearchTrain}
            onQuickRebook={handleQuickRebook}
            onOpenInfo={(title, description) =>
              setModalInfo({ title, description })
            }
          />
        )}

        {booking.step === 2 && (
          <ScreenSeats
            origin={booking.origin}
            destination={booking.destination}
            date={booking.date}
            passengers={booking.passengers}
            activeCarriage={booking.activeCarriage}
            selectedSeats={booking.selectedSeats}
            passengerName={profile.name}
            passengerNik={profile.nik}
            onChangeCarriage={handleChangeCarriage}
            onToggleSeat={handleToggleSeat}
            onRemoveSeat={handleRemoveSeat}
            onChangePassengers={handleChangePassengers}
            onContinueToPayment={handleContinueToPayment}
          />
        )}

        {booking.step === 3 && (
          <ScreenPayment
            origin={booking.origin}
            destination={booking.destination}
            date={booking.date}
            passengers={booking.passengers}
            selectedSeats={booking.selectedSeats}
            passengerName={profile.name}
            passengerNik={profile.nik}
            paymentMethod={booking.paymentMethod}
            pendingExpiresAt={resumingPendingBooking?.expiresAt ?? null}
            onSelectPaymentMethod={handleSelectPaymentMethod}
            onPayNow={handlePayNow}
            onNotify={addToast}
          />
        )}

        {booking.step === 4 && (
          <ScreenSuccess
            origin={booking.origin}
            destination={booking.destination}
            date={booking.date}
            passengers={booking.passengers}
            selectedSeats={booking.selectedSeats}
            paymentMethod={booking.paymentMethod}
            bookingCode={booking.bookingCode}
            transactionSuffix={booking.transactionSuffix}
            onCopyBookingCode={handleCopyBookingCode}
            onDownloadPdf={handleDownloadPdf}
            onBackToHome={handleResetToHome}
          />
        )}
          </>
        )}
      </div>

      <Footer
        onLinkClick={(title, description) =>
          setModalInfo({ title, description })
        }
      />

      {/* Reschedule Modal */}
      {isRescheduling && rescheduleBooking && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && handleRescheduleCancel()}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-[17px] font-bold text-[#1E2E68]">Ubah Jadwal Keberangkatan</h3>
              <button
                type="button"
                onClick={handleRescheduleCancel}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4">
              {/* Ticket Summary */}
              <div className="bg-[#F4F6F9] rounded-xl p-4 mb-5">
                <div className="flex items-center gap-3">
                  <TrainFront className="w-4.5 h-4.5 text-[#1E2E68]" />
                  <div>
                    <div className="text-[13px] font-bold text-[#1E2E68]">Kode Booking</div>
                    <div className="text-[14px] font-extrabold text-[#1E2E68]">{rescheduleBooking.bookingCode}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <MapPin className="w-3.5 h-3.5 text-[#1E2E68]" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Rute</div>
                    <div className="text-[13px] font-bold text-[#1E2E68]">
                      {rescheduleBooking.origin} → {rescheduleBooking.destination}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Armchair className="w-3.5 h-3.5 text-[#1E2E68]" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Kursi</div>
                    <div className="text-[13px] font-bold text-[#1E2E68]">
                      {rescheduleBooking.seats.length > 0 ? rescheduleBooking.seats.join(', ') : '5B'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Clock className="w-3.5 h-3.5 text-[#1E2E68]" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Jadwal Lama</div>
                    <div className="text-[13px] font-bold text-[#1E2E68]">
                      {rescheduleBooking.departureDate} · {rescheduleBooking.departureTime}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Biaya</div>
                    <div className="text-[13px] font-bold text-[#F15A24]">Rp 0 (Simulasi)</div>
                  </div>
                </div>
              </div>

              {/* Date & Time Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Tanggal Keberangkatan
                  </label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    min={new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0]}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <input
                      type="radio"
                      name="reschedule-time"
                      value="08.30"
                      checked={rescheduleTime === '08.30'}
                      onChange={(e) => setRescheduleTime(e.target.value)}
                      className="w-4 h-4 rounded border-slate-300 focus:ring-[#1E2E68]"
                    />
                    08.30 WIB
                  </label>
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <input
                      type="radio"
                      name="reschedule-time"
                      value="20.30"
                      checked={rescheduleTime === '20.30'}
                      onChange={(e) => setRescheduleTime(e.target.value)}
                      className="w-4 h-4 rounded border-slate-300 focus:ring-[#1E2E68]"
                    />
                    20.30 WIB
                  </label>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    Jam Tiba
                    <span>({rescheduleTime === '08.30' ? '16.35' : '04.35 (+1 hari)'})</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={handleRescheduleCancel}
                  className="flex-1 h-10 rounded-xl bg-slate-200 text-slate-600 text-[12px] font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batalkan
                </button>
                <button
                  type="button"
                  onClick={handleRescheduleSave}
                  className="flex-1 h-10 rounded-xl bg-[#F15A24] hover:bg-[#d94d1a] text-white text-[12px] font-bold transition-colors cursor-pointer"
                >
                  Simpan Jadwal Baru
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {accountOpen && (
        <AccountModal
          profile={profile}
          stats={{
            active: bookings.filter((b) => b.status === 'active').length,
            completed: bookings.filter((b) => b.status === 'completed').length,
            checkedIn: bookings.filter((b) => b.isCheckedIn).length,
          }}
          onSave={handleSaveProfile}
          onResetDemo={handleResetDemo}
          onClose={() => setAccountOpen(false)}
        />
      )}
      {searchOpen && (
        <QuickSearch
          bookings={bookings}
          onClose={() => setSearchOpen(false)}
          onOpenOrders={handleOpenOrders}
          onOpenCheckin={handleOpenCheckinWithCode}
          onGoToRouteSearch={handleGoToRouteSearch}
        />
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <InfoModal info={modalInfo} onClose={() => setModalInfo(null)} />
    </div>
  );
}
