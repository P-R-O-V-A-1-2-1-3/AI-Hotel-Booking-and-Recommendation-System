import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Printer, Calendar, MapPin, QrCode, ArrowLeft, Sparkles, Phone, Mail } from 'lucide-react';
import { getBookings, type Booking } from '../services/api';

export default function BookingSuccess() {
  const [searchParams] = useSearchParams();
  const ref = searchParams.get('ref') ?? '';
  // undefined = loading, null = not found
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    getBookings()
      .then((list) => {
        if (!cancelled) setBooking(list.find((b) => b.bookingRef === ref) ?? null);
      })
      .catch(() => {
        if (!cancelled) setBooking(null);
      });
    return () => {
      cancelled = true;
    };
  }, [ref]);

  if (booking === undefined) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Loading your booking…</div>;
  }

  if (booking === null) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-200 dark:border-slate-800 space-y-4 max-w-md">
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Booking not found</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Sign in with the account you booked with to see {ref ? `booking ${ref}` : 'your booking'}.
          </p>
          <Link to="/my-bookings" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
            Go to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Banner */}
        <div className="bg-[#112A26] text-white rounded-3xl p-8 text-center relative overflow-hidden shadow-2xl print:hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Sparkles size={200} />
          </div>
          <div className="w-16 h-16 bg-amber-400 text-slate-950 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg animate-bounce">
            <CheckCircle2 size={36} />
          </div>
          <span className="text-amber-400 text-xs font-bold uppercase tracking-widest bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
            Booking Confirmed
          </span>
          <h1 className="text-3xl font-bold mt-2">Reservation Successful!</h1>
          <p className="text-slate-300 text-sm mt-1 max-w-md mx-auto">
            Your booking at {booking.hotelName} has been confirmed. A voucher email has been dispatched to {booking.guestEmail}.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="bg-white text-slate-900 px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-100 transition-colors flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Printer size={16} /> Print Voucher
            </button>
            <Link
              to="/my-bookings"
              className="bg-amber-400 text-slate-950 px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-amber-300 transition-colors flex items-center gap-2 shadow-md"
            >
              View in My Bookings
            </Link>
          </div>
        </div>

        {/* Digital Voucher Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xl print:shadow-none print:border-gray-300">
          
          {/* Voucher Header */}
          <div className="bg-slate-900 text-white p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight">Lumina<span className="text-amber-400">Stay</span></span>
                <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">Digital Voucher</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Official Hotel Reservation Receipt</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400">Reference Number</span>
              <div className="text-xl font-mono font-black text-amber-400 tracking-wider">{booking.bookingRef}</div>
            </div>
          </div>

          {/* Voucher Body */}
          <div className="p-6 md:p-8 space-y-6">
            
            {/* Hotel Info */}
            <div className="flex flex-col sm:flex-row gap-5 pb-6 border-b border-gray-100 dark:border-slate-800">
              <img
                src={booking.hotelImage}
                alt={booking.hotelName}
                className="w-full sm:w-36 h-28 object-cover rounded-2xl shrink-0"
              />
              <div className="flex-1 space-y-2">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{booking.hotelName}</h2>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <MapPin size={14} className="text-amber-500 shrink-0" />
                  <span>{booking.location}</span>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300 pt-1">
                  <div>
                    <span className="text-gray-400">Room Type:</span> <strong className="text-gray-900 dark:text-white">{booking.roomType}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400">Guests:</span> <strong className="text-gray-900 dark:text-white">{booking.guests}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Check-in / Check-out grid */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-400">Check-In</span>
                <div className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                  <Calendar size={15} className="text-amber-500" />
                  {booking.checkIn} (From 14:00)
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-400">Check-Out</span>
                <div className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                  <Calendar size={15} className="text-amber-500" />
                  {booking.checkOut} (Until 12:00)
                </div>
              </div>
            </div>

            {/* Guest & Payment details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2 text-xs">
                <h3 className="font-bold uppercase tracking-wider text-gray-400 text-[10px]">Primary Guest Details</h3>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{booking.guestName}</p>
                <div className="flex items-center gap-2 text-gray-500">
                  <Mail size={13} /> {booking.guestEmail}
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                  <Phone size={13} /> {booking.guestPhone}
                </div>
              </div>

              <div className="space-y-2 text-xs text-right md:text-left">
                <h3 className="font-bold uppercase tracking-wider text-gray-400 text-[10px]">Payment Summary</h3>
                <p className="text-sm font-bold text-gray-900 dark:text-white">৳{booking.totalPrice.toLocaleString()}</p>
                <p className="text-gray-500">Method: {booking.paymentMethod}</p>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">Payment Status: Paid / Guaranteed</p>
              </div>
            </div>

            {/* Simulated QR Code for check-in */}
            <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-amber-500/5 p-4 rounded-2xl border border-amber-500/20">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2.5 rounded-xl shadow-sm border border-gray-200">
                  <QrCode size={48} className="text-slate-900" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white">Fast Desk Check-In</h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Present this QR code at the hotel reception desk for instant check-in.</p>
                </div>
              </div>
              <div className="text-xs font-mono font-bold bg-[#112A26] text-amber-400 px-3 py-1.5 rounded-lg shrink-0">
                {booking.bookingRef}
              </div>
            </div>

          </div>

        </div>

        <div className="text-center print:hidden">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#112A26] dark:text-amber-400 hover:underline">
            <ArrowLeft size={16} /> Return to Home Page
          </Link>
        </div>

      </div>
    </div>
  );
}
