import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, QrCode, Trash2, ArrowRight, CheckCircle, XCircle, Sparkles, Download, Printer, X, Mail, Phone, Search, Smartphone, ShieldCheck } from 'lucide-react';
import { getBookings, cancelBooking, isLoggedIn, lookupBooking, type Booking } from '../services/api';
import { useToast } from '../components/Toast';

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [signedIn, setSignedIn] = useState(isLoggedIn());
  const [activeTab, setActiveTab] = useState<'All' | 'Confirmed' | 'Canceled'>('All');
  const [selectedVoucher, setSelectedVoucher] = useState<Booking | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const { showToast } = useToast();

  // Reload when the session changes (sign-in/out dispatches 'storage')
  useEffect(() => {
    const load = () => {
      setSignedIn(isLoggedIn());
      getBookings()
        .then(setBookings)
        .catch(() => showToast('Could not load your bookings. Is the server running?', 'error'));
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, [showToast]);

  const handleCancel = async (id: string, ref: string) => {
    if (!window.confirm(`Are you sure you want to cancel booking ${ref}?`)) return;
    try {
      const updated = await cancelBooking(id);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      showToast(`Booking ${ref} has been canceled.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel this booking.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    // Guests aren't signed in, so ask the server: reference + booking email must both match
    if (!signedIn) {
      if (!lookupEmail.trim()) {
        showToast('Enter the email you booked with.', 'info');
        return;
      }
      try {
        const booking = await lookupBooking(searchQuery.trim(), lookupEmail.trim());
        setSelectedVoucher(booking);
        showToast(`Found booking ${booking.bookingRef}!`, 'success');
      } catch {
        showToast('No booking matches that reference and email.', 'error');
      }
      return;
    }
    
    const query = searchQuery.trim().toLowerCase();
    const found = bookings.find(
      (b) =>
        b.bookingRef.toLowerCase().includes(query) ||
        b.paymentMethod.toLowerCase().includes(query) ||
        b.guestPhone.toLowerCase().includes(query)
    );

    if (found) {
      setSelectedVoucher(found);
      showToast(`Found booking voucher for ${found.bookingRef}!`, 'success');
    } else {
      showToast('No booking found matching that TrxID or reference code.', 'error');
    }
  };

  const filtered = bookings.filter((b) => {
    if (activeTab === 'Confirmed' && b.status !== 'Confirmed') return false;
    if (activeTab === 'Canceled' && b.status !== 'Canceled') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        b.bookingRef.toLowerCase().includes(q) ||
        b.hotelName.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.guestPhone.toLowerCase().includes(q) ||
        b.paymentMethod.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
              <Ticket size={28} className="text-[#112A26] dark:text-amber-400" />
              My Bookings & Vouchers
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              View upcoming trips, download digital PDF vouchers, or manage your reservations.
            </p>
          </div>
          <Link
            to="/hotels"
            className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-5 py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-2 shadow-md"
          >
            Explore Hotels <ArrowRight size={14} />
          </Link>
        </div>

        {/* ───── Quick bKash / Nagad TrxID & Booking Lookup Widget ───── */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="flex-1 w-full relative">
              <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-500" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Lookup by bKash/Nagad TrxID, Mobile (017...), or Ref (e.g. LUM-8832)..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800 text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26]"
              />
            </div>
            {!signedIn && (
              <input
                type="email"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                placeholder="Email used for the booking"
                aria-label="Booking email"
                className="w-full sm:w-64 px-4 py-3 rounded-2xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800 text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26]"
              />
            )}
            <button
              type="submit"
              className="w-full sm:w-auto bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-6 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer shrink-0"
            >
              <Search size={15} /> Instant Voucher Lookup
            </button>
          </form>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400 pl-1">
            <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
            <span>Enter any MFS transaction code or phone number to instantly retrieve verified voucher.</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 border-b border-gray-200 dark:border-slate-800 pb-2">
          {(['All', 'Confirmed', 'Canceled'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab
                  ? 'bg-[#112A26] text-amber-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-800'
              }`}
            >
              {tab === 'All' ? 'All Bookings' : tab}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {!signedIn ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 text-gray-400 rounded-full flex items-center justify-center mx-auto">
              <Ticket size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Sign in to see your bookings</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              Your reservations and vouchers are saved to your LuminaStay account.
            </p>
            <Link to="/login?next=/my-bookings" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
              Sign In <ArrowRight size={14} />
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 text-gray-400 rounded-full flex items-center justify-center mx-auto">
              <Ticket size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">No Bookings Found</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              You haven't made any {activeTab !== 'All' ? activeTab.toLowerCase() : ''} bookings yet. Ask our AI Assistant to find your perfect stay!
            </p>
            <Link to="/ai-assistant" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
              <Sparkles size={14} /> Ask AI Assistant
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((booking) => (
              <div
                key={booking.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col md:flex-row gap-6 items-start md:items-center"
              >
                <img
                  src={booking.hotelImage}
                  alt={booking.hotelName}
                  className="w-full md:w-44 h-32 object-cover rounded-2xl shrink-0"
                />

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-500 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-500/20">
                      {booking.bookingRef}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        booking.status === 'Confirmed'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {booking.status === 'Confirmed' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{booking.hotelName}</h3>

                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <MapPin size={14} className="text-amber-500" />
                    <span>{booking.location}</span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300 pt-1">
                    <div className="flex items-center gap-1">
                      <Calendar size={13} className="text-gray-400" />
                      <span>{booking.checkIn} to {booking.checkOut}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Room:</span> {booking.roomType}
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-auto text-left md:text-right border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-6 space-y-3 shrink-0">
                  <div>
                    <span className="text-xs text-gray-400 block">Total Paid</span>
                    <span className="text-xl font-bold text-gray-900 dark:text-white">৳{booking.totalPrice.toLocaleString()}</span>
                  </div>

                  <div className="flex flex-row md:flex-col gap-2">
                    <button
                      onClick={() => setSelectedVoucher(booking)}
                      className="flex-1 md:flex-none bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-4 py-2 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Download size={14} /> Download PDF Voucher
                    </button>

                    <Link
                      to={`/booking-success?ref=${booking.bookingRef}`}
                      className="flex-1 md:flex-none bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-semibold text-center flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <QrCode size={14} /> View Details
                    </Link>

                    {booking.status === 'Confirmed' && (
                      <button
                        onClick={() => handleCancel(booking.id, booking.bookingRef)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900 transition-colors flex items-center justify-center gap-1"
                      >
                        <Trash2 size={13} /> Cancel
                      </button>
                    )}
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

        {/* PDF Voucher Download / Preview Modal */}
        {selectedVoucher && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-gray-200 dark:border-slate-800 overflow-hidden shadow-2xl relative my-8">
              
              {/* Modal Header */}
              <div className="bg-[#112A26] text-white p-6 flex items-center justify-between no-print">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-400/20 text-amber-400 rounded-xl">
                    <Ticket size={24} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">LuminaStay Hotel Booking Voucher</h2>
                    <p className="text-xs text-amber-400/80">Printable & Desk Check-In Ready</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedVoucher(null)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Voucher Content (Print Area) */}
              <div className="p-6 md:p-8 space-y-6 print:p-0">
                
                {/* Header Badge */}
                <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                      Lumina<span className="text-amber-500">Stay</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Official Check-In Desk Confirmation</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-gray-400">Booking Ref</span>
                    <div className="text-xl font-mono font-black text-amber-500">{selectedVoucher.bookingRef}</div>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full inline-block mt-1">
                      {selectedVoucher.status}
                    </span>
                  </div>
                </div>

                {/* Hotel & Guest Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                  <img
                    src={selectedVoucher.hotelImage}
                    alt={selectedVoucher.hotelName}
                    className="w-full h-28 object-cover rounded-xl sm:col-span-1"
                  />
                  <div className="sm:col-span-2 space-y-1.5">
                    <h3 className="font-bold text-gray-900 dark:text-white text-base">{selectedVoucher.hotelName}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <MapPin size={13} className="text-amber-500" /> {selectedVoucher.location}
                    </p>
                    <div className="pt-2 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-400 block text-[10px]">Check-In</span>
                        <strong className="text-gray-800 dark:text-gray-200">{selectedVoucher.checkIn} (14:00)</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px]">Check-Out</span>
                        <strong className="text-gray-800 dark:text-gray-200">{selectedVoucher.checkOut} (12:00)</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guest & Payment Specs */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Guest Information</span>
                    <p className="font-bold text-gray-900 dark:text-white">{selectedVoucher.guestName}</p>
                    <p className="text-gray-500 flex items-center gap-1"><Mail size={12} /> {selectedVoucher.guestEmail}</p>
                    <p className="text-gray-500 flex items-center gap-1"><Phone size={12} /> {selectedVoucher.guestPhone}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Payment Summary</span>
                    <p className="font-bold text-gray-900 dark:text-white text-base">৳{selectedVoucher.totalPrice.toLocaleString()}</p>
                    <p className="text-gray-500">Method: {selectedVoucher.paymentMethod}</p>
                    <p className="text-emerald-600 font-semibold">Payment Status: Paid / Verified</p>
                  </div>
                </div>

                {/* QR Code Section */}
                <div className="bg-amber-500/10 p-5 rounded-2xl border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-2xl shadow-md border border-gray-200">
                      <QrCode size={64} className="text-slate-900" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white">Desk Scan & Quick Check-In</h4>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                        Scan this QR code at the hotel reception desk for instant verification and key pickup.
                      </p>
                      <span className="inline-block mt-2 font-mono font-bold text-xs text-amber-600 dark:text-amber-400">
                        REF: {selectedVoucher.bookingRef}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Modal Footer Controls */}
              <div className="bg-slate-50 dark:bg-slate-800/80 p-4 border-t border-gray-200 dark:border-slate-800 flex justify-between items-center no-print">
                <button
                  onClick={() => setSelectedVoucher(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={handlePrint}
                  className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-colors"
                >
                  <Printer size={16} /> Save / Print PDF Voucher
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}

