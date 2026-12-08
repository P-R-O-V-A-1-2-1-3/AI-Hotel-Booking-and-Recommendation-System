import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, CreditCard, Check, Lock, ChevronRight, Smartphone, KeyRound, AlertCircle, X } from 'lucide-react';
import { createBooking, getHotelById, getCurrentUser, getDisplayName, isLoggedIn } from '../services/api';
import { useToast } from '../components/Toast';

// Fallback stay when the page is opened without dates: two weeks out, three nights
const defaultDates = () => {
  const toISO = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(end.getDate() + 3);
  return { checkIn: toISO(start), checkOut: toISO(end) };
};

export default function Checkout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [fallbackDates] = useState(defaultDates);
  const [currentUser] = useState(getCurrentUser);

  const hotelId = searchParams.get('hotelId') || '1';
  const roomIdParam = searchParams.get('roomId');
  const hotelName = searchParams.get('hotel') || "Sea Pearl Beach Resort & Spa";
  const roomType = searchParams.get('room') || "Deluxe Sea View Room";
  const basePrice = parseInt(searchParams.get('price') || "7650");
  const checkIn = searchParams.get('checkIn') || fallbackDates.checkIn;
  const checkOut = searchParams.get('checkOut') || fallbackDates.checkOut;
  const guests = searchParams.get('guests') || "2 Adults, 1 Room";

  const [selectedAddons, setSelectedAddons] = useState<string[]>(['transfer']);

  const ADDON_PRICES: Record<string, number> = {
    transfer: 1200,
    jeep: 4500,
    tour: 800,
    spa: 1500,
  };

  const addonsTotal = selectedAddons.reduce((sum, id) => sum + (ADDON_PRICES[id] || 0), 0);

  const stayMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  const nights = Number.isFinite(stayMs) && stayMs > 0 ? Math.round(stayMs / 86400000) : 1;
  const roomTotal = basePrice * nights;
  const tax = Math.round(roomTotal * 0.12);
  const aiDiscount = 1500;
  const grandTotal = roomTotal + tax + addonsTotal - aiDiscount;

  // Form State
  const [guestName, setGuestName] = useState(currentUser ? getDisplayName(currentUser) : '');
  const [guestEmail, setGuestEmail] = useState(currentUser?.email ?? '');
  const [guestPhone, setGuestPhone] = useState(currentUser?.phone ?? '');
  const [specialRequest, setSpecialRequest] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad' | 'Card' | 'PayAtHotel'>('bKash');
  const [mfsNumber, setMfsNumber] = useState(currentUser?.phone.replace(/\D/g, '').replace(/^880/, '') ?? '');
  const [coupon, setCoupon] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Realistic MFS Gateway Modal State
  const [isMfsModalOpen, setIsMfsModalOpen] = useState(false);
  const [mfsStep, setMfsStep] = useState<1 | 2 | 3>(1); // 1: Mobile No, 2: OTP, 3: PIN
  const [otpInput, setOtpInput] = useState('948201');
  const [pinInput, setPinInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const finalAmount = discountApplied ? Math.round(grandTotal * 0.9) : grandTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (coupon.trim().toUpperCase() === 'LUMINA20') {
      setDiscountApplied(true);
      showToast('Coupon LUMINA20 applied! Extra 10% discount added.', 'success');
    } else {
      showToast('Invalid coupon code. Try "LUMINA20"', 'error');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn()) {
      showToast('Please sign in to complete your booking.', 'info');
      navigate(`/login?next=${encodeURIComponent(`/checkout?${searchParams.toString()}`)}`);
      return;
    }
    if (paymentMethod === 'bKash' || paymentMethod === 'Nagad') {
      setMfsStep(1);
      setIsMfsModalOpen(true);
    } else {
      processFinalBooking();
    }
  };

  const resolveRoomId = async (): Promise<number | undefined> => {
    if (roomIdParam && /^\d+$/.test(roomIdParam)) return Number(roomIdParam);
    const hotel = await getHotelById(hotelId);
    return hotel?.rooms?.find((r) => r.name === roomType)?.id ?? hotel?.rooms?.[0]?.id;
  };

  const processFinalBooking = async () => {
    setIsSubmitting(true);
    try {
      const roomId = await resolveRoomId();
      if (roomId === undefined) throw new Error('This room is no longer available. Please choose another.');

      const newBooking = await createBooking({
        roomId,
        checkIn,
        checkOut,
        adults: parseInt(guests, 10) || 2,
        addons: selectedAddons,
        coupon: discountApplied ? 'LUMINA20' : '',
        guestName,
        guestEmail,
        guestPhone,
        specialRequest,
        paymentMethod,
        paymentAccount: paymentMethod === 'bKash' || paymentMethod === 'Nagad' ? mfsNumber : '',
      });

      setIsMfsModalOpen(false);
      showToast('Booking successfully confirmed!', 'success');
      navigate(`/booking-success?ref=${newBooking.bookingRef}`);
    } catch (err) {
      setIsMfsModalOpen(false);
      showToast(err instanceof Error ? err.message : 'Booking failed. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMfsProceed = () => {
    if (mfsStep === 1) {
      if (!mfsNumber || mfsNumber.length < 11) {
        showToast('Please enter a valid 11-digit mobile number', 'error');
        return;
      }
      setIsVerifying(true);
      setTimeout(() => {
        setIsVerifying(false);
        setMfsStep(2);
        showToast(`Verification OTP sent to ${mfsNumber}`, 'info');
      }, 800);
    } else if (mfsStep === 2) {
      if (otpInput.length < 6) {
        showToast('Please enter 6-digit OTP code', 'error');
        return;
      }
      setIsVerifying(true);
      setTimeout(() => {
        setIsVerifying(false);
        setMfsStep(3);
      }, 800);
    } else if (mfsStep === 3) {
      if (!pinInput || pinInput.length < 4) {
        showToast('Please enter your account PIN', 'error');
        return;
      }
      setIsVerifying(true);
      setTimeout(() => {
        setIsVerifying(false);
        processFinalBooking();
      }, 1000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 sm:py-10 px-3 sm:px-4 w-full max-w-full overflow-hidden">
      <div className="max-w-6xl mx-auto w-full max-w-full overflow-hidden">
        
        {/* Breadcrumb Header */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500 mb-4">
          <Link to="/" className="hover:text-[#112A26] dark:hover:text-amber-400">Home</Link>
          <ChevronRight size={13} />
          <Link to="/hotels" className="hover:text-[#112A26] dark:hover:text-amber-400">Hotels</Link>
          <ChevronRight size={13} />
          <span className="text-gray-900 dark:text-white font-semibold">Secure Checkout</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2.5">
          <Lock size={24} className="text-[#112A26] dark:text-amber-400 shrink-0" />
          <span>Complete Your Reservation</span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleFormSubmit} className="space-y-6">
              
              {/* Step 1: Guest Information */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div className="w-8 h-8 rounded-full bg-[#112A26] text-amber-400 font-bold flex items-center justify-center text-sm">1</div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Guest Information</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Please enter your primary contact details for the booking voucher</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-[#112A26] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-[#112A26] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">Phone Number (BD)</label>
                    <input
                      type="tel"
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-[#112A26] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">Special Requests (Optional)</label>
                    <input
                      type="text"
                      value={specialRequest}
                      onChange={(e) => setSpecialRequest(e.target.value)}
                      placeholder="e.g. Quiet room, early check-in"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-[#112A26] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Add-on Experiences & Airport Transfers */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div className="w-8 h-8 rounded-full bg-[#112A26] text-amber-400 font-bold flex items-center justify-center text-sm">2</div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add-on Experiences & Transfers</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Enhance your trip with official transfer and excursion packages</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'transfer', title: 'Airport Pickup & Drop Transfer', desc: "Private AC Car pickup from Cox's Bazar / Airport", price: 1200 },
                    { id: 'jeep', title: 'Sajek 4x4 Jeep Experience', desc: 'Full day Chander Gari tour for Helipad & Ruilui Para', price: 4500 },
                    { id: 'tour', title: 'Guided Tea Estate Tour', desc: 'Local guide & tea tasting at Sreemangal tea garden', price: 800 },
                    { id: 'spa', title: 'Aromatherapy Spa Pass', desc: '60-min herbal massage & sauna access at resort', price: 1500 },
                  ].map((item) => {
                    const isChecked = selectedAddons.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        onClick={() => toggleAddon(item.id)}
                        className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                          isChecked
                            ? 'border-amber-500 bg-amber-500/10 text-gray-900 dark:text-white ring-2 ring-amber-500/20'
                            : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-1 accent-[#112A26] rounded shrink-0"
                        />
                        <div className="flex-1 text-xs">
                          <div className="font-bold flex justify-between items-center text-gray-900 dark:text-white">
                            <span>{item.title}</span>
                            <span className="text-amber-600 dark:text-amber-400 font-extrabold">+৳{item.price.toLocaleString()}</span>
                          </div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{item.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Payment Method */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-slate-800">
                  <div className="w-8 h-8 rounded-full bg-[#112A26] text-amber-400 font-bold flex items-center justify-center text-sm">3</div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Payment Method</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Select your preferred payment option in Bangladesh</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                  
                  {/* bKash option */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bKash')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      paymentMethod === 'bKash'
                        ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 font-bold ring-2 ring-pink-500/20'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className="text-lg font-black tracking-wider text-pink-600">bKash</span>
                    <span className="text-[11px] font-normal">MFS Instant</span>
                  </button>

                  {/* Nagad option */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Nagad')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      paymentMethod === 'Nagad'
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 font-bold ring-2 ring-orange-500/20'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className="text-lg font-black tracking-wider text-orange-600">Nagad</span>
                    <span className="text-[11px] font-normal">Mobile Wallet</span>
                  </button>

                  {/* Card option */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Card')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      paymentMethod === 'Card'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-bold ring-2 ring-blue-500/20'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <CreditCard size={24} className="text-blue-600" />
                    <span className="text-[11px] font-normal">Card Payment</span>
                  </button>

                  {/* Pay at Hotel */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('PayAtHotel')}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                      paymentMethod === 'PayAtHotel'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-bold ring-2 ring-emerald-500/20'
                        : 'border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <ShieldCheck size={24} className="text-emerald-600" />
                    <span className="text-[11px] font-normal">Pay at Hotel</span>
                  </button>

                </div>

                {/* Conditional MFS info text */}
                {(paymentMethod === 'bKash' || paymentMethod === 'Nagad') && (
                  <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-200 dark:border-slate-700 flex items-center gap-3">
                    <Smartphone className={paymentMethod === 'bKash' ? 'text-pink-500' : 'text-orange-500'} size={24} />
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                      <span className="font-bold text-gray-900 dark:text-white block">Official {paymentMethod} Merchant Gateway</span>
                      Clicking confirm will launch the interactive {paymentMethod} OTP & PIN verification modal.
                    </div>
                  </div>
                )}

              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#112A26] hover:bg-[#0D221E] text-amber-400 py-4 rounded-xl font-bold text-lg transition-all shadow-xl shadow-[#112A26]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">Processing Reservation...</span>
                ) : (
                  <>
                    <Check size={20} /> Confirm & Pay ৳{finalAmount.toLocaleString()}
                  </>
                )}
              </button>

              <div className="text-center text-xs text-gray-500 flex items-center justify-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-500" />
                256-Bit SSL Encrypted & Instant Confirmation
              </div>

            </form>
          </div>

          {/* Right Summary Sidebar */}
          <div className="space-y-6">
            
            {/* Hotel Summary Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
              <h3 className="font-bold text-gray-900 dark:text-white text-base mb-4 pb-3 border-b border-gray-100 dark:border-slate-800">
                Reservation Summary
              </h3>

              <div className="flex gap-3 mb-4">
                <img
                  src="https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=300"
                  alt={hotelName}
                  className="w-20 h-20 object-cover rounded-xl shrink-0"
                />
                <div>
                  <h4 className="font-bold text-sm text-gray-900 dark:text-white">{hotelName}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Kolatoli Beach, Cox's Bazar</p>
                  <span className="inline-flex items-center gap-1 bg-[#112A26] text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full mt-2">
                    <Sparkles size={10} /> 96% AI Match
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs text-gray-600 dark:text-gray-300 py-3 border-y border-gray-100 dark:border-slate-800 mb-4">
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-500">Dates:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{checkIn} to {checkOut} ({nights} nights)</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-500">Room Type:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{roomType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-500">Occupancy:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{guests}</span>
                </div>
              </div>

              {/* Promo Code Input */}
              <form onSubmit={handleApplyCoupon} className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 mb-1">Promo Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Try LUMINA20"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white outline-none"
                  />
                  <button type="submit" className="bg-gray-900 dark:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-black transition-colors cursor-pointer">
                    Apply
                  </button>
                </div>
              </form>

              {/* Price Calculation */}
              <div className="space-y-2 text-xs text-gray-600 dark:text-gray-400">
                <div className="flex justify-between">
                  <span>৳{basePrice.toLocaleString()} × {nights} nights</span>
                  <span>৳{roomTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxes & Service Fee (12%)</span>
                  <span>৳{tax.toLocaleString()}</span>
                </div>
                {addonsTotal > 0 && (
                  <div className="flex justify-between font-semibold text-[#112A26] dark:text-amber-400">
                    <span>Selected Add-ons & Transfers</span>
                    <span>+৳{addonsTotal.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                  <span className="flex items-center gap-1"><Sparkles size={12} /> AI Early-Bird Savings</span>
                  <span>-৳{aiDiscount.toLocaleString()}</span>
                </div>
                {discountApplied && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>LUMINA20 Promo (10%)</span>
                    <span>-৳{Math.round(grandTotal * 0.1).toLocaleString()}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 dark:border-slate-800 pt-3 mt-4 flex justify-between items-center">
                <span className="font-bold text-gray-900 dark:text-white text-base">Total Price</span>
                <span className="font-bold text-xl text-[#112A26] dark:text-amber-400">
                  ৳{finalAmount.toLocaleString()}
                </span>
              </div>

            </div>

          </div>

        </div>

      </div>

      {/* ───── Realistic bKash / Nagad Mobile Banking Payment Gateway Modal ───── */}
      {isMfsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl max-w-md w-full border border-gray-200 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className={`p-6 text-white flex justify-between items-center ${
              paymentMethod === 'bKash' ? 'bg-[#E2136E]' : 'bg-[#F7921E]'
            }`}>
              <div>
                <div className="text-2xl font-black tracking-wider uppercase flex items-center gap-2">
                  <Smartphone size={24} /> {paymentMethod} Payment
                </div>
                <div className="text-xs text-white/90 font-medium">LuminaStay Hotel Booking Merchant</div>
              </div>
              <button
                onClick={() => setIsMfsModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              
              {/* Invoice Summary Pill */}
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl flex justify-between items-center text-xs">
                <div>
                  <span className="text-gray-500 block">Merchant: LuminaStay Ltd</span>
                  <span className="font-bold text-gray-900 dark:text-white">{hotelName}</span>
                </div>
                <div className="text-right font-bold text-base text-gray-900 dark:text-white">
                  ৳{finalAmount.toLocaleString()}
                </div>
              </div>

              {/* Step 1: Mobile Account Verification */}
              {mfsStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Your {paymentMethod} Account Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={mfsNumber}
                      onChange={(e) => setMfsNumber(e.target.value)}
                      placeholder="e.g. 01712345678"
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white text-base font-bold outline-none"
                    />
                  </div>
                  <div className="text-[11px] text-gray-500 leading-relaxed">
                    By clicking Confirm, you agree to the Terms & Conditions of {paymentMethod} Mobile Financial Services.
                  </div>
                </div>
              )}

              {/* Step 2: OTP Verification */}
              {mfsStep === 2 && (
                <div className="space-y-4">
                  <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>OTP code sent via SMS to <strong>{mfsNumber}</strong></span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Enter 6-Digit SMS Verification OTP Code
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="948201"
                      className="w-full text-center tracking-widest text-2xl font-mono font-black py-3 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Step 3: PIN Entry */}
              {mfsStep === 3 && (
                <div className="space-y-4">
                  <div className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-1.5 font-bold">
                    <KeyRound size={16} className="text-amber-500" /> Enter {paymentMethod} Account PIN Code
                  </div>
                  <div>
                    <input
                      type="password"
                      maxLength={5}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="•••••"
                      className="w-full text-center tracking-widest text-3xl font-mono font-black py-3 rounded-xl border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white outline-none"
                    />
                  </div>
                  <div className="text-[11px] text-gray-400 text-center">
                    🔒 PIN is processed through 256-bit encrypted MFS session
                  </div>
                </div>
              )}

              {/* Modal Action Button */}
              <button
                onClick={handleMfsProceed}
                disabled={isVerifying}
                className={`w-full py-3.5 rounded-2xl font-bold text-white text-base shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 ${
                  paymentMethod === 'bKash' ? 'bg-[#E2136E] hover:bg-[#c20f5c]' : 'bg-[#F7921E] hover:bg-[#d67b14]'
                }`}
              >
                {isVerifying ? (
                  <span>Authorizing {paymentMethod}...</span>
                ) : (
                  <span>{mfsStep === 1 ? 'Confirm Account' : mfsStep === 2 ? 'Verify OTP' : `Pay ৳${finalAmount.toLocaleString()}`}</span>
                )}
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
