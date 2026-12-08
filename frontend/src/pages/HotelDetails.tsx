import { useState, useEffect } from 'react';
import { Heart, Share2, Map, Star, Sparkles, Check, ChevronLeft, ChevronRight, X, ThumbsUp, MessageSquare, Volume2, Pause, ArrowRight } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toggleWishlist, getWishlist, getHotelById, getHotelReviews, formatPrice, getCurrency, isLoggedIn, postReview, ApiError, isHotelBookable, type Hotel, type Review, type RoomOption } from '../services/api';
import { useToast } from '../components/Toast';
import { getLanguage } from '../services/language';

const DEFAULT_NIGHTS = 3;

const toISODate = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().split('T')[0];
};

const addDays = (d: Date, days: number) => {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
};

// Default stay: two weeks from today, for three nights
const getDefaultStay = () => {
  const checkIn = addDays(new Date(), 14);
  return {
    checkIn,
    checkOut: addDays(checkIn, DEFAULT_NIGHTS),
    cancelBy: addDays(checkIn, -5),
  };
};

const CATEGORY_LABELS: { key: keyof NonNullable<Hotel['categoryRatings']>; label: string; bar: string }[] = [
  { key: 'cleanliness', label: 'Cleanliness', bar: 'bg-emerald-500' },
  { key: 'location', label: 'Location', bar: 'bg-[#112A26] dark:bg-amber-400' },
  { key: 'service', label: 'Staff & Service', bar: 'bg-emerald-500' },
  { key: 'value', label: 'Value for Money', bar: 'bg-amber-500' },
];

const TRAVELER_TYPES: Review['travelerType'][] = ['Couple', 'Family', 'Solo', 'Business'];

function ReviewForm({ hotelId, onPosted, onCancel }: { hotelId: string; onPosted: (r: Review) => void; onCancel: () => void }) {
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [travelerType, setTravelerType] = useState<Review['travelerType']>('Couple');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      onPosted(await postReview(hotelId, { rating, travelerType, title: title.trim(), comment: comment.trim() }));
      showToast('Thanks! Your review is now live.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not post your review. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26] dark:focus:ring-amber-400';

  return (
    <form onSubmit={submit} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Your rating</div>
          <div className="flex" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => setRating(n)}
                className="p-0.5 text-amber-400 cursor-pointer"
              >
                <Star size={22} className={n <= rating ? 'fill-current' : 'opacity-30'} />
              </button>
            ))}
          </div>
        </div>
        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          <div className="mb-1">Trip type</div>
          <select className={field} value={travelerType} onChange={(e) => setTravelerType(e.target.value as Review['travelerType'])}>
            {TRAVELER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <input className={field} placeholder="Title, e.g. “Amazing sea view breakfast”" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
      <textarea className={`${field} min-h-24`} placeholder="What did you like? What could be better?" value={comment} onChange={(e) => setComment(e.target.value)} required />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer">Cancel</button>
        <button disabled={saving} className="px-5 py-2 rounded-xl text-xs font-bold bg-[#112A26] text-amber-400 disabled:opacity-60 cursor-pointer">
          {saving ? 'Posting…' : 'Post review'}
        </button>
      </div>
    </form>
  );
}

// Remount on id change so per-hotel state (lightbox, filters, audio) resets cleanly
export default function HotelDetails() {
  const { id = '' } = useParams();
  return <HotelDetailsView key={id} id={id} />;
}

function HotelDetailsView({ id }: { id: string }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [hotel, setHotel] = useState<Hotel | null | undefined>(undefined);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  // Arriving via a "Leave review" link (#reviews-section) opens the form straight away
  const [showReviewForm, setShowReviewForm] = useState(() => isLoggedIn() && window.location.hash === '#reviews-section');
  const [filterType, setFilterType] = useState<string>('All');
  const [, setCurr] = useState(getCurrency());
  const [helpfulCounts, setHelpfulCounts] = useState<Record<string, number>>({});
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [stay] = useState(getDefaultStay);

  useEffect(() => {
    let cancelled = false;

    getHotelById(id).then((res) => {
      if (cancelled) return;
      setHotel(res ?? null);
      setIsWishlisted(getWishlist().includes(id));
    });
    getHotelReviews(id).then((res) => {
      if (cancelled) return;
      setReviews(res);
      const counts: Record<string, number> = {};
      res.forEach((r) => (counts[r.id] = r.helpfulCount));
      setHelpfulCounts(counts);
    });

    const handleStorageChange = () => {
      setCurr(getCurrency());
      setIsWishlisted(getWishlist().includes(id));
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', handleStorageChange);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [id]);

  const gallery = hotel ? (hotel.gallery.length > 0 ? hotel.gallery : [hotel.image]) : [];

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const count = gallery.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') setLightboxIndex((prev) => (prev === null ? 0 : (prev - 1 + count) % count));
      if (e.key === 'ArrowRight') setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % count));
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIndex, gallery.length]);

  if (hotel === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 max-w-7xl mx-auto px-4 py-10 space-y-6 animate-pulse">
        <div className="h-8 w-2/3 sm:w-1/3 bg-gray-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-[260px] sm:h-[320px] md:h-[400px] bg-gray-200 dark:bg-slate-800 rounded-3xl" />
        <div className="h-24 bg-gray-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (hotel === null) {
    return (
      <div className="min-h-[70vh] bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-200 dark:border-slate-800 space-y-4 max-w-md">
          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/40 text-amber-500 rounded-full flex items-center justify-center mx-auto">
            <Map size={30} />
          </div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Hotel not found</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This property may have been removed or the link is incorrect.
          </p>
          <Link to="/hotels" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
            Browse Hotels <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const roomType = hotel.roomType ?? 'Deluxe Room';
  const bookable = isHotelBookable(hotel);
  const discountPct = hotel.originalPrice && hotel.pricePerNight
    ? Math.round((1 - hotel.pricePerNight / hotel.originalPrice) * 100)
    : 0;
  const hasBreakfast = hotel.amenities.some((a) => a.toLowerCase().includes('breakfast'));
  // Rooms come from the API; offline demo data only has a single room name to show
  const roomOptions: RoomOption[] = hotel.rooms?.length
    ? hotel.rooms
    : hotel.pricePerNight == null ? [] : [{
        id: 0, name: roomType, pricePerNight: hotel.pricePerNight, originalPrice: hotel.originalPrice ?? null,
        capacity: 2, sizeSqm: 32, bedType: '1 King Bed', breakfastIncluded: hasBreakfast,
      }];
  const sideImages = gallery.slice(1, 5);
  const checkInISO = toISODate(stay.checkIn);
  const checkOutISO = toISODate(stay.checkOut);
  const cancelByLabel = stay.cancelBy.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  const handleToggleAudio = () => {
    if (!('speechSynthesis' in window)) {
      showToast('Speech Synthesis is not supported in this browser.', 'error');
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      showToast('Audio summary paused.', 'info');
      return;
    }

    const lang = getLanguage();
    const bn = (n: number) => n.toLocaleString('bn-BD');
    const englishText =
      `Welcome to ${hotel.name}, ${hotel.location}. ${hotel.matchScore ? `LuminaStay AI rates this property with a ${hotel.matchScore}% Match score. ` : ''}` +
      `Highlights include ${hotel.amenities.slice(0, 3).join(', ')}. Guest rating is ${hotel.rating} out of 5 stars.` +
      (discountPct > 0 ? ` Prices are currently ${discountPct}% below the usual rate.` : '');
    const banglaText =
      `${hotel.name}, ${hotel.city}-এ আপনাকে স্বাগতম। ` +
      (hotel.matchScore ? `লুমিনাস্টে এআই এটিকে ${bn(hotel.matchScore)}% ম্যাচ স্কোর প্রদান করেছে। ` : '') +
      `ইউজার রেটিং ${bn(hotel.rating)}।` +
      (discountPct > 0 ? ` বর্তমানে মূল্য ${bn(discountPct)}% কম।` : '');

    const utterance = new SpeechSynthesisUtterance(lang === 'BN' ? banglaText : englishText);
    utterance.lang = lang === 'BN' ? 'bn-BD' : 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsPlayingAudio(false);
    };

    utterance.onerror = () => {
      setIsPlayingAudio(false);
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsPlayingAudio(true);
    showToast('Playing 1-Minute AI Voice Summary...', 'info');
  };

  const handleWishlistToggle = () => {
    const added = toggleWishlist(hotel.id);
    setIsWishlisted(added);
    showToast(
      added ? `Saved ${hotel.name} to Wishlist!` : 'Removed from Wishlist.',
      added ? 'success' : 'info'
    );
  };

  const handleShare = () => {
    if (!navigator.clipboard) {
      showToast('Copying links is not supported in this browser.', 'error');
      return;
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => showToast('Hotel link copied to clipboard!', 'info'))
      .catch(() => showToast('Could not copy the link.', 'error'));
  };

  const handleBookNow = (room?: RoomOption) => {
    const selected = room ?? hotel.rooms?.[0];
    const params = new URLSearchParams({
      hotelId: hotel.id,
      ...(selected ? { roomId: String(selected.id) } : {}),
      hotel: hotel.name,
      room: selected?.name ?? roomType,
      price: String(selected?.pricePerNight ?? hotel.pricePerNight),
      checkIn: checkInISO,
      checkOut: checkOutISO,
      guests: '2 Adults, 1 Room',
    });
    navigate(`/checkout?${params.toString()}`);
  };

  const handleHelpfulClick = (revId: string) => {
    setHelpfulCounts((prev) => ({
      ...prev,
      [revId]: (prev[revId] || 0) + 1
    }));
    showToast('Marked review as helpful!', 'success');
  };

  const filteredReviews = reviews.filter(
    (r) => filterType === 'All' || r.travelerType === filterType
  );

  const showPrev = () => setLightboxIndex((prev) => (prev === null ? 0 : (prev - 1 + gallery.length) % gallery.length));
  const showNext = () => setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % gallery.length));

  return (
    <div className="min-h-screen pb-20 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto px-4 py-4 text-sm text-gray-500 truncate">
        <Link to="/" className="hover:text-amber-500 transition-colors">Home</Link>
        <span className="mx-2">/</span>
        <Link to={`/hotels?city=${encodeURIComponent(hotel.city)}`} className="hover:text-amber-500 transition-colors">{hotel.city}</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 dark:text-gray-200 font-medium">{hotel.name}</span>
      </nav>

      <div className="max-w-7xl mx-auto px-4 flex flex-col lg:flex-row gap-8">

        {/* Main Content */}
        <div className="flex-1 min-w-0">

          {/* Header & Title */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold dark:text-white">{hotel.name}</h1>
                {hotel.matchScore != null && (
                  <div className="bg-[#112A26] text-amber-400 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-amber-400/20 shrink-0">
                    <Sparkles size={12} /> {hotel.matchScore}% AI Match
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                <div className="flex items-center text-amber-400 shrink-0" aria-label={`${hotel.rating} out of 5 stars`}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className={i < Math.round(hotel.rating) ? 'fill-current' : 'opacity-30'} />
                  ))}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="bg-[#112A26] text-amber-400 text-xs font-bold px-1.5 py-0.5 rounded">{hotel.rating}</span>
                  <a href="#reviews-section" className="underline hover:text-amber-500 cursor-pointer">{hotel.reviewsCount.toLocaleString()} reviews</a>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Map size={14} className="text-amber-500 shrink-0" />
                  <span className="whitespace-normal">{hotel.location}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleWishlistToggle}
                className={`p-2 border rounded-full transition-all cursor-pointer ${
                  isWishlisted
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
                title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
                aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
                aria-pressed={isWishlisted}
              >
                <Heart size={18} className={isWishlisted ? 'fill-current' : ''} />
              </button>
              <button
                onClick={handleShare}
                className="p-2 border border-gray-200 dark:border-gray-700 rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300 cursor-pointer"
                title="Share Hotel"
                aria-label="Share Hotel"
              >
                <Share2 size={18} />
              </button>
            </div>
          </div>

          {/* Interactive Image Gallery (adapts to the number of photos) */}
          <div className="flex gap-2 h-[260px] sm:h-[320px] md:h-[400px] mb-8 rounded-2xl md:rounded-3xl overflow-hidden shadow-md">
            <button
              type="button"
              className="flex-[2] min-w-0 bg-gray-200 relative group cursor-pointer"
              onClick={() => setLightboxIndex(0)}
              aria-label="Open photo gallery"
            >
              <img src={gallery[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={hotel.name} />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
            </button>

            {sideImages.length > 0 && (
              <div className={`flex-1 min-w-0 grid gap-2 ${sideImages.length >= 4 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                {sideImages.map((img, i) => {
                  const index = i + 1;
                  const isLast = i === sideImages.length - 1;
                  return (
                    <button
                      type="button"
                      key={img + index}
                      className={`bg-gray-200 relative group cursor-pointer overflow-hidden min-h-0 ${i >= 2 ? 'hidden md:block' : ''}`}
                      onClick={() => setLightboxIndex(index)}
                      aria-label={`Open photo ${index + 1}`}
                    >
                      <img src={img} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={`${hotel.name} photo ${index + 1}`} />
                      {isLast && gallery.length > 2 && (
                        <div className="absolute inset-0 bg-black/50 group-hover:bg-black/40 flex items-center justify-center transition-colors">
                          <span className="text-white font-bold text-xs sm:text-sm border border-white/30 px-3 py-1.5 rounded-full backdrop-blur-md">
                            View all {gallery.length}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Banner & 1-Minute Voice Overview Player */}
          <div className="bg-[#112A26] border border-amber-400/20 text-white rounded-2xl p-5 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
            <div className="flex gap-4 items-start">
              <div className="bg-amber-400 text-slate-950 shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-bold">
                <Sparkles size={20} />
              </div>
              <div>
                <h3 className="font-bold text-amber-400 mb-1 flex items-center gap-2">
                  <span>Why LuminaStay AI recommends this hotel</span>
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                  {hotel.aiReasoning ?? hotel.description}
                  {discountPct > 0 && ` Prices are currently ${discountPct}% below the usual rate.`}
                </p>
              </div>
            </div>

            {/* Audio Summary Trigger Button */}
            <button
              onClick={handleToggleAudio}
              className={`shrink-0 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all shadow-md cursor-pointer border ${
                isPlayingAudio
                  ? 'bg-amber-400 text-slate-950 border-amber-300 animate-pulse'
                  : 'bg-white/10 text-amber-400 border-amber-400/30 hover:bg-white/20'
              }`}
            >
              {isPlayingAudio ? (
                <>
                  <Pause size={16} />
                  <span>Pause Audio Overview</span>
                  <div className="flex items-end gap-0.5 h-3 ml-1">
                    <span className="w-0.5 h-full bg-slate-950 animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <span className="w-0.5 h-2/3 bg-slate-950 animate-bounce" style={{ animationDelay: '0.3s' }} />
                    <span className="w-0.5 h-full bg-slate-950 animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </>
              ) : (
                <>
                  <Volume2 size={16} />
                  <span>🔊 1-Min AI Voice Summary</span>
                </>
              )}
            </button>
          </div>

          {/* About */}
          <div className="mb-10">
            <h2 className="text-xl font-bold mb-4 dark:text-white">About this hotel</h2>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm">
              {hotel.description}
            </p>
          </div>

          {/* Amenities */}
          <div className="mb-10">
            <h2 className="text-xl font-bold mb-4 dark:text-white">Popular amenities</h2>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {hotel.amenities.map((amenity) => (
                <li
                  key={amenity}
                  className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-3 py-2.5"
                >
                  <Check size={14} className="text-emerald-500 shrink-0" />
                  <span className="truncate">{amenity}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Imported listing: no rooms/prices on LuminaStay yet */}
          {!bookable && (
            <div className="mb-10 rounded-2xl border border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-5 space-y-2 text-sm text-amber-900 dark:text-amber-200">
              <p className="font-bold">Not bookable on LuminaStay yet</p>
              <p>
                Prices, rooms and online booking will appear once this hotel's owner joins LuminaStay.
                {hotel.phone && <> Meanwhile you can contact the hotel directly on <a className="font-semibold underline" href={`tel:${hotel.phone}`}>{hotel.phone}</a>.</>}
              </p>
              {hotel.isClaimable && (
                <Link to={`/owner/properties?claim=${hotel.id}`} className="inline-flex font-bold text-[#112A26] dark:text-amber-400 hover:underline">
                  Own or manage this hotel? Claim it →
                </Link>
              )}
              {hotel.source === 'osm' && (
                <p className="text-[11px] opacity-80">
                  Listing data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>
                </p>
              )}
            </div>
          )}

          {/* Room Selection */}
          <div className={`mb-10 ${bookable ? '' : 'hidden'}`}>
            <h2 className="text-xl font-bold mb-4 dark:text-white">Choose your room</h2>

            <div className="flex flex-col gap-4">
              {roomOptions.map((room, i) => (
                <div key={room.id} className="border border-gray-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 bg-white dark:bg-slate-900">
                  <img src={gallery[i + 1] ?? gallery[0]} className="w-full sm:w-32 h-40 sm:h-24 object-cover rounded-xl shrink-0" alt={room.name} />
                  <div className="flex-1">
                    <div className="flex justify-between items-start gap-3">
                      <h3 className="font-bold dark:text-white text-base">{room.name}</h3>
                      <div className="text-right shrink-0">
                        {room.originalPrice && (
                          <div className="text-gray-400 line-through text-xs">{formatPrice(room.originalPrice)}</div>
                        )}
                        <div className="font-bold text-lg dark:text-white">{formatPrice(room.pricePerNight)}</div>
                        <div className="text-xs text-gray-500">per night</div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 flex flex-wrap gap-2 mt-1 mb-2">
                      {room.sizeSqm && <span>{room.sizeSqm} m²</span>}
                      {room.bedType && <span>• {room.bedType}</span>}
                      <span>• Sleeps {room.capacity}</span>
                      {room.breakfastIncluded && <span>• Breakfast incl.</span>}
                    </div>
                    <div className="flex justify-between items-end gap-3 mt-2">
                      <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded">
                        Free cancellation before {cancelByLabel}
                      </div>
                      <button
                        onClick={() => handleBookNow(hotel.rooms ? room : undefined)}
                        className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-6 py-2 rounded-xl text-xs font-bold transition-colors shadow-md cursor-pointer shrink-0"
                      >
                        Select Room
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ───── Guest Reviews & AI Sentiment Breakdown Section ───── */}
          <div id="reviews-section" className="mb-10 pt-6 border-t border-gray-200 dark:border-slate-800 scroll-mt-24">

            <div className="flex items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
                  <MessageSquare className="text-amber-500" size={20} /> Guest Reviews & AI Rating
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Verified guest feedback analyzed by LuminaStay AI
                </p>
              </div>
              <div className="bg-[#112A26] text-amber-400 px-3 py-1.5 rounded-2xl text-xs font-bold flex items-center gap-1 border border-amber-400/20 shrink-0">
                <Star size={14} className="fill-current" /> {hotel.rating.toFixed(1)} / 5.0
              </div>
            </div>

            {/* Category Ratings Grid */}
            {hotel.categoryRatings && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CATEGORY_LABELS.map(({ key, label, bar }) => {
                  const score = hotel.categoryRatings![key];
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-xs font-semibold mb-1 dark:text-gray-200">
                        <span>{label}</span>
                        <span>{score.toFixed(1)} / 5.0</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${bar}`} style={{ width: `${(score / 5) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* AI Sentiment Summary Box */}
            {hotel.aiSentimentSummary && (
              <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl mb-6 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
                <Sparkles size={18} className="text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block mb-1">LuminaStay AI Review Analysis Summary:</span>
                  <p className="leading-relaxed opacity-90">{hotel.aiSentimentSummary}</p>
                </div>
              </div>
            )}

            {/* Write a review */}
            <div className="mb-6">
              {!isLoggedIn() ? (
                <Link
                  to={`/login?next=${encodeURIComponent(`/hotel/${hotel.id}#reviews-section`)}`}
                  className="inline-flex text-xs font-bold text-[#112A26] dark:text-amber-400 hover:underline"
                >
                  Sign in to write a review →
                </Link>
              ) : showReviewForm ? (
                <ReviewForm
                  hotelId={hotel.id}
                  onCancel={() => setShowReviewForm(false)}
                  onPosted={(review) => {
                    setReviews((prev) => [review, ...prev]);
                    setHelpfulCounts((prev) => ({ ...prev, [review.id]: review.helpfulCount }));
                    setFilterType('All');
                    setShowReviewForm(false);
                  }}
                />
              ) : (
                <button
                  onClick={() => setShowReviewForm(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#112A26] text-amber-400 cursor-pointer"
                >
                  Write a review
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 text-xs">
              <span className="font-semibold text-gray-500 shrink-0">Filter Reviews:</span>
              {['All', 'Couple', 'Family', 'Solo', 'Business'].map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  aria-pressed={filterType === t}
                  className={`px-3 py-1.5 rounded-full font-bold transition-all cursor-pointer border shrink-0 ${
                    filterType === t
                      ? 'bg-[#112A26] text-amber-400 border-amber-400/30 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {filteredReviews.length === 0 && (
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 text-center text-xs text-gray-500 dark:text-gray-400">
                  {reviews.length === 0
                    ? 'No written reviews yet for this property.'
                    : `No ${filterType.toLowerCase()} traveler reviews yet.`}
                </div>
              )}
              {filteredReviews.map((rev) => (
                <div key={rev.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-3">
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                        {rev.authorAvatar || rev.author[0]}
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm dark:text-white flex items-center gap-2">
                          {rev.author}
                          <span className="text-[10px] font-semibold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">
                            {rev.travelerType}
                          </span>
                        </div>
                        <span className="text-[11px] text-gray-400">{rev.date}</span>
                      </div>
                    </div>

                    <div className="flex text-amber-400" aria-label={`${rev.rating} out of 5 stars`}>
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} size={13} className="fill-current" />
                      ))}
                    </div>
                  </div>

                  <h4 className="font-bold text-sm text-gray-900 dark:text-white">{rev.title}</h4>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{rev.comment}</p>

                  {/* Photo attachments */}
                  {rev.photos && rev.photos.length > 0 && (
                    <div className="flex gap-2 pt-1">
                      {rev.photos.map((p, idx) => (
                        <img key={idx} src={p} alt={`Photo from ${rev.author}`} loading="lazy" className="w-16 h-16 object-cover rounded-xl border border-gray-200 dark:border-slate-700" />
                      ))}
                    </div>
                  )}

                  <div className="pt-2 flex justify-between items-center text-xs text-gray-400">
                    <button
                      onClick={() => handleHelpfulClick(rev.id)}
                      className="flex items-center gap-1 hover:text-amber-500 transition-colors cursor-pointer"
                    >
                      <ThumbsUp size={13} />
                      <span>Helpful ({helpfulCounts[rev.id] || rev.helpfulCount})</span>
                    </button>
                    {rev.verifiedStay && (
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <Check size={12} /> Verified Stay
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>

        </div>

        {/* Sticky Booking Panel */}
        <div className="w-full lg:w-[380px] shrink-0">
          <div className="sticky top-24 flex flex-col gap-4">

            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl">
              <div className="flex justify-between items-start mb-6">
                <div>
                  {hotel.originalPrice && (
                    <div className="text-gray-400 line-through text-xs">{formatPrice(hotel.originalPrice)}</div>
                  )}
                  <div className="text-3xl font-bold dark:text-white">{formatPrice(hotel.pricePerNight)}</div>
                  <div className="text-xs text-gray-500">per night, incl. taxes</div>
                </div>
                {discountPct > 0 && (
                  <div className="bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <Check size={12} /> {discountPct}% off
                  </div>
                )}
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-2xl mb-6 overflow-hidden text-xs">
                <div className="flex border-b border-gray-200 dark:border-slate-800">
                  <div className="flex-1 p-3 border-r border-gray-200 dark:border-slate-800">
                    <div className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">Check-in</div>
                    <div className="font-semibold dark:text-white">{checkInISO}</div>
                  </div>
                  <div className="flex-1 p-3">
                    <div className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">Check-out</div>
                    <div className="font-semibold dark:text-white">{checkOutISO}</div>
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">Guests</div>
                  <div className="font-semibold dark:text-white">2 Adults, 1 Room</div>
                </div>
              </div>

              {bookable ? (
                <button
                  onClick={() => handleBookNow()}
                  className="w-full bg-[#112A26] hover:bg-[#0D221E] text-amber-400 py-3.5 rounded-2xl font-bold text-base transition-colors shadow-lg shadow-[#112A26]/20 cursor-pointer"
                >
                  Continue to Book
                </button>
              ) : (
                <div className="w-full text-center bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-gray-400 py-3.5 rounded-2xl font-bold text-sm">
                  Not bookable online yet
                </div>
              )}

              <div className="text-center text-[11px] text-gray-500 mt-3">
                No payment charged until final confirmation step
              </div>
            </div>

            <Link
              to="/ai-assistant"
              className="bg-[#112A26] rounded-2xl p-4 flex items-center justify-between text-white hover:bg-[#0D221E] transition-colors shadow-lg border border-amber-400/20"
            >
              <div className="flex items-center gap-3">
                <div className="bg-amber-400 text-slate-950 p-2 rounded-xl">
                  <Sparkles size={18} />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">Have questions about this hotel?</div>
                  <div className="text-xs text-amber-400">Ask LuminaStay AI Assistant</div>
                </div>
              </div>
              <span className="text-amber-400 font-bold">→</span>
            </Link>

          </div>
        </div>

      </div>

      {/* ───── Full-Screen Image Lightbox Modal ───── */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${hotel.name} photo gallery`}
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col justify-between p-4 animate-fadeIn"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 text-white max-w-7xl mx-auto w-full px-4 pt-2">
            <span className="text-sm font-semibold text-gray-300 truncate">
              {hotel.name} ({lightboxIndex + 1} of {gallery.length})
            </span>
            <button
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery"
              autoFocus
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            >
              <X size={22} />
            </button>
          </div>

          {/* Main Photo View */}
          <div className="flex-1 flex items-center justify-between max-w-6xl mx-auto w-full relative px-2">
            {gallery.length > 1 && (
              <button
                onClick={showPrev}
                aria-label="Previous photo"
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer z-10"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <div className="max-h-[75vh] max-w-full flex-1 flex items-center justify-center p-2">
              <img
                src={gallery[lightboxIndex]}
                alt={`${hotel.name} photo ${lightboxIndex + 1}`}
                className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl"
              />
            </div>

            {gallery.length > 1 && (
              <button
                onClick={showNext}
                aria-label="Next photo"
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer z-10"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails */}
          <div className="max-w-4xl mx-auto w-full flex justify-center gap-2 overflow-x-auto pb-2">
            {gallery.map((img, i) => (
              <button
                key={img + i}
                onClick={() => setLightboxIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                className={`w-16 h-12 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                  lightboxIndex === i ? 'border-amber-400 scale-105' : 'border-transparent opacity-50 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
