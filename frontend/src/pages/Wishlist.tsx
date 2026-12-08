import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { getWishlist, toggleWishlist, getHotels, formatPrice, getCurrency, type Hotel } from '../services/api';
import { useToast } from '../components/Toast';

const loadSavedHotels = async (): Promise<Hotel[]> => {
  const ids = getWishlist();
  const all = await getHotels();
  return all.filter((h) => ids.includes(h.id));
};

export default function Wishlist() {
  const [savedHotels, setSavedHotels] = useState<Hotel[]>([]);
  const [, setCurr] = useState(getCurrency());
  const { showToast } = useToast();

  // Reload on wishlist or currency changes (toggleWishlist/setCurrency dispatch 'storage')
  useEffect(() => {
    const refresh = () => {
      setCurr(getCurrency());
      loadSavedHotels().then(setSavedHotels);
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const handleRemove = (hotel: Hotel) => {
    toggleWishlist(hotel.id);
    showToast(`Removed "${hotel.name}" from Wishlist.`, 'info');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
              <Heart size={28} className="text-rose-500 fill-current" />
              Saved Wishlist
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Your favorite hotels and eco-resorts saved for your next trip in Bangladesh.
            </p>
          </div>
          <span className="text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 px-3.5 py-1.5 rounded-full border border-rose-200 dark:border-rose-900">
            {savedHotels.length} Properties Saved
          </span>
        </div>

        {savedHotels.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="w-16 h-16 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-full flex items-center justify-center mx-auto">
              <Heart size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your Wishlist is Empty</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              Click the heart icon on any hotel card to save properties you want to revisit or book later.
            </p>
            <Link to="/hotels" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
              Browse Hotels <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedHotels.map((hotel) => (
              <div
                key={hotel.id}
                className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-gray-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group relative"
              >
                {/* Image */}
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={hotel.image}
                    alt={hotel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-[#112A26]/90 backdrop-blur-md text-amber-400 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-400/20">
                    <Sparkles size={10} /> {hotel.matchScore}% Match
                  </div>

                  <button
                    onClick={() => handleRemove(hotel)}
                    className="absolute top-3 right-3 bg-white/90 dark:bg-slate-900/90 p-2 rounded-full text-rose-500 hover:scale-110 transition-transform shadow-md cursor-pointer"
                    title="Remove from wishlist"
                    aria-label={`Remove ${hotel.name} from wishlist`}
                  >
                    <Heart size={16} className="fill-current" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                      <span className="flex items-center text-amber-500 font-bold">
                        <Star size={12} className="fill-current mr-0.5" /> {hotel.rating}
                      </span>
                      <span>({hotel.reviewsCount} reviews)</span>
                      <span>•</span>
                      <span className="flex items-center text-gray-500">
                        <MapPin size={12} className="mr-0.5" /> {hotel.city}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1">{hotel.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{hotel.description}</p>
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-gray-400">Starting from</span>
                      <div className="text-lg font-bold text-gray-900 dark:text-white">
                        {formatPrice(hotel.pricePerNight)} <span className="text-xs text-gray-400 font-normal">/night</span>
                      </div>
                    </div>

                    <Link
                      to={`/hotel/${hotel.id}`}
                      className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-4 py-2 rounded-xl text-xs font-bold transition-colors"
                    >
                      Book Stay
                    </Link>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
