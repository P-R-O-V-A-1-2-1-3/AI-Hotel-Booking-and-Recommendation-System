import { X, Check, ArrowRight, Star, Sparkles, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type Hotel, formatPrice } from '../services/api';

interface Props {
  hotels: Hotel[];
  onClose: () => void;
}

export default function HotelComparisonModal({ hotels, onClose }: Props) {
  if (hotels.length === 0) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-gray-200 dark:border-slate-800 overflow-hidden shadow-2xl relative my-8 text-xs">
        
        {/* Modal Header */}
        <div className="bg-[#112A26] text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-400/20 text-amber-400 rounded-xl">
              <Sparkles size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Side-by-Side AI Hotel Comparison</h3>
              <p className="text-xs text-amber-400/80">Compare prices, ratings, & amenities across selected stays</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Matrix Grid Table */}
        <div className="p-6 md:p-8 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800">
                <th className="p-3 font-bold text-gray-400 text-[11px] uppercase w-1/4">Hotel Overview</th>
                {hotels.map((h) => (
                  <th key={h.id} className="p-3 text-center w-1/3">
                    <img src={h.image} alt={h.name} className="w-full h-32 object-cover rounded-2xl mb-2 shadow-sm" />
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-1">{h.name}</h4>
                    <p className="text-[11px] text-gray-500 flex items-center justify-center gap-1 mt-0.5">
                      <MapPin size={12} className="text-amber-500" /> {h.location}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60">
              
              {/* Price Row */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Nightly Rate</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    <span className="text-base font-black text-amber-600 dark:text-amber-400">
                      {formatPrice(h.pricePerNight)}
                    </span>
                    <span className="text-[10px] text-gray-400 block">/ night</span>
                  </td>
                ))}
              </tr>

              {/* Rating Row */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Rating & Reviews</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    <div className="inline-flex items-center gap-1 font-bold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-full">
                      <Star size={13} className="fill-amber-500" /> {h.rating} / 5
                    </div>
                    <span className="text-[10px] text-gray-400 block mt-1">({h.reviewsCount} reviews)</span>
                  </td>
                ))}
              </tr>

              {/* AI Match Score */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">AI Match Score</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    <span className="inline-block px-3 py-1 bg-[#112A26] text-amber-400 font-bold rounded-xl text-xs">
                      {h.matchScore}% Match
                    </span>
                  </td>
                ))}
              </tr>

              {/* AI Sentiment Summary */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">AI Guest Sentiment</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center text-[11px] text-gray-600 dark:text-gray-300 leading-tight">
                    {h.aiSentimentSummary || "Highly rated for cleanliness & staff hospitality."}
                  </td>
                ))}
              </tr>

              {/* Free Wi-Fi */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Free Wi-Fi</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    {h.amenities.some(a => a.toLowerCase().includes('wi-fi') || a.toLowerCase().includes('wifi')) ? (
                      <Check size={18} className="text-emerald-500 mx-auto" />
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                ))}
              </tr>

              {/* Swimming Pool */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Swimming Pool</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    {h.amenities.some(a => a.toLowerCase().includes('pool')) ? (
                      <Check size={18} className="text-emerald-500 mx-auto" />
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                ))}
              </tr>

              {/* Breakfast Included */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Free Breakfast</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    {h.amenities.some(a => a.toLowerCase().includes('breakfast')) ? (
                      <Check size={18} className="text-emerald-500 mx-auto" />
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                ))}
              </tr>

              {/* Action Buttons */}
              <tr>
                <td className="p-3 font-bold text-gray-700 dark:text-gray-300">Select Stay</td>
                {hotels.map((h) => (
                  <td key={h.id} className="p-3 text-center">
                    <Link
                      to={`/checkout?hotelId=${h.id}`}
                      className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-4 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      Book Now <ArrowRight size={12} />
                    </Link>
                  </td>
                ))}
              </tr>

            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
