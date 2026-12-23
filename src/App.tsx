import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  loadBookings,
  saveBookings,
} from './data/bookingsData';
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

export default function App() {
  const [booking, setBooking] = useState<BookingState>(INITIAL_BOOKING_STATE);
  const [activeView, setActiveView] = useState<'booking' | 'orders'>('booking');
  const [bookings, setBookings] = useState<SavedBooking[]>(() => loadBookings());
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
    const ticketPrice = segment.fare * booking.passengers;
    const serviceFee = 5000;
    const totalPrice = ticketPrice + serviceFee;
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
      passengerName: 'Fathur Syarif',
      passengerNik: '32************01',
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
        const nextCheckedIn = !item.isCheckedIn;
        addToast(
          nextCheckedIn ? 'Check-in Online Berhasil' : 'Status Check-in Diperbarui',
          `E-Boarding Pass untuk kode ${item.bookingCode} ${
            nextCheckedIn ? 'sudah siap digunakan.' : 'dibatalkan.'
          }`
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

  const handleRescheduleBookingFromOrders = (saved: SavedBooking) => {
    setResumingPendingBooking(null);
    setBooking(buildBookingStateFromSaved(saved, 1));
    setActiveView('booking');
    addToast(
      `Reschedule Tiket ${saved.bookingCode}`,
      'Pilih tanggal keberangkatan baru lalu lanjutkan pemilihan kursi.'
    );
    scrollToTop();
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
          if (activeView === 'orders') {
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
        onNavNotice={(title, description) => setModalInfo({ title, description })}
      />

      {activeView === 'booking' && (
        <Stepper step={booking.step} onStepClick={handleStepClick} />
      )}

      <div className="flex-1 flex flex-col">
        {activeView === 'orders' ? (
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
            onChangeCarriage={handleChangeCarriage}
            onToggleSeat={handleToggleSeat}
            onRemoveSeat={handleRemoveSeat}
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

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <InfoModal info={modalInfo} onClose={() => setModalInfo(null)} />
    </div>
  );
}
