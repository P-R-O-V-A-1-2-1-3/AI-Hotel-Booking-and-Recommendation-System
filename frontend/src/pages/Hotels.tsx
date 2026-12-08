import { useState, useEffect } from 'react';
import { MapPin, Heart, Sparkles, Map as MapIcon, Grid, Star, Search, Bell, CheckSquare, Square, Calculator, ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getHotels, toggleWishlist, getWishlist, formatPrice, getCurrency, isHotelBookable, type Hotel } from '../services/api';
import { useToast } from '../components/Toast';
import HotelComparisonModal from '../components/HotelComparisonModal';
import AIBudgetPlanner from '../components/AIBudgetPlanner';

export default function Hotels() {
  const [searchParams] = useSearchParams();
  const cityQuery = searchParams.get('city');

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedCity, setSelectedCity] = useState<string>(cityQuery || 'All');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(18000);
  const [minMatch, setMinMatch] = useState<number>(80);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [showBudgetPlanner, setShowBudgetPlanner] = useState(false);
  const [priceAlerts, setPriceAlerts] = useState<string[]>([]);
  // Imported listings have no price yet; include them (after bookable hotels) unless the user opts out
  const [includeUnlisted, setIncludeUnlisted] = useState(true);
  const [visibleCount, setVisibleCount] = useState(24);
  const [, setCurr] = useState(getCurrency());
  const { showToast } = useToast();

  useEffect(() => {
    getHotels().then(setHotels);
    setWishlist(getWishlist());

    const handleStorageChange = () => setCurr(getCurrency());
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (cityQuery) {
      setSelectedCity(cityQuery);
    }
  }, [cityQuery]);

  const handleWishlistToggle = (e: React.MouseEvent, hotel: Hotel) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(hotel.id);
    setWishlist(getWishlist());
    showToast(
      added ? `Added "${hotel.name}" to Wishlist` : `Removed "${hotel.name}" from Wishlist`,
      added ? 'success' : 'info'
    );
  };

  const handlePriceAlertToggle = (e: React.MouseEvent, hotel: Hotel) => {
    e.preventDefault();
    e.stopPropagation();
    if (priceAlerts.includes(hotel.id)) {
      setPriceAlerts(priceAlerts.filter(id => id !== hotel.id));
      showToast(`Price alert removed for ${hotel.name}`, 'info');
    } else {
      setPriceAlerts([...priceAlerts, hotel.id]);
      showToast(`Price alert activated! We'll notify you when ${hotel.name} drops in price 🔔`, 'success');
    }
  };

  const toggleCompareHotel = (e: React.MouseEvent, hotelId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (selectedForCompare.includes(hotelId)) {
      setSelectedForCompare(selectedForCompare.filter(id => id !== hotelId));
    } else {
      if (selectedForCompare.length >= 3) {
        showToast('You can compare a maximum of 3 hotels at once.', 'info');
        return;
      }
      setSelectedForCompare([...selectedForCompare, hotelId]);
    }
  };

  const filteredHotels = hotels.filter((h) => {
    const matchesCity = selectedCity === 'All' || h.city === selectedCity;
    const listed = isHotelBookable(h) && h.pricePerNight != null;
    const matchesPrice = listed ? (h.pricePerNight ?? 0) <= maxPrice : includeUnlisted;
    const matchesMatch = h.matchScore == null ? includeUnlisted : h.matchScore >= minMatch;
    const matchesQuery = !searchQuery || h.name.toLowerCase().includes(searchQuery.toLowerCase()) || h.location.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesRegion = true;
    if (selectedRegion === 'Chittagong Coastal') matchesRegion = h.city === "Cox's Bazar";
    else if (selectedRegion === 'Sylhet Tea Belt') matchesRegion = h.city === "Sylhet";
    else if (selectedRegion === 'Hill Tracts') matchesRegion = h.city === "Sajek Valley" || h.location.includes("Bandarban");
    else if (selectedRegion === 'Dhaka Hub') matchesRegion = h.city === "Dhaka";

    return matchesCity && matchesPrice && matchesMatch && matchesQuery && matchesRegion;
  });

  const [mapType, setMapType] = useState<'m' | 'k'>('m');
  const [selectedHotelPin, setSelectedHotelPin] = useState<Hotel | null>(null);

  const CITY_COORDS: Record<string, { lat: number; lng: number; zoom: number }> = {
    "Cox's Bazar": { lat: 21.4272, lng: 91.9704, zoom: 13 },
    "Sylhet": { lat: 24.8949, lng: 91.8687, zoom: 13 },
    "Sajek Valley": { lat: 23.3820, lng: 92.2938, zoom: 13 },
    "Dhaka": { lat: 23.7389, lng: 90.3958, zoom: 12 },
    "All": { lat: 23.6850, lng: 90.3563, zoom: 7 }
  };

  const compareHotelsList = hotels.filter(h => selectedForCompare.includes(h.id));

  return (
    <div className="min-h-screen pt-6 px-4 pb-20 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header Banner with Budget Planner Toggle */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#112A26] text-white p-6 rounded-3xl shadow-xl border border-amber-400/20">
          <div>
            <span className="text-amber-400 text-xs font-bold uppercase tracking-wider bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
              Smart Bangladesh Stays
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold mt-1">Verified Hotels & Resorts</h1>
            <p className="text-xs text-slate-300 mt-0.5">Book verified properties with live weather insights and price drop protection.</p>
          </div>

          <button
            onClick={() => setShowBudgetPlanner(!showBudgetPlanner)}
            className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all shadow-md cursor-pointer shrink-0"
          >
            <Calculator size={16} />
            <span>{showBudgetPlanner ? 'Hide Budget Calculator' : 'AI Trip Budget Calculator'}</span>
          </button>
        </div>

        {/* AI Budget Planner Section (Toggleable) */}
        {showBudgetPlanner && (
          <div className="animate-fadeIn">
            <AIBudgetPlanner />
          </div>
        )}

        {/* Regional Bangladesh Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide text-xs font-bold">
          {[
            { id: 'All', label: '🇧🇩 All Bangladesh' },
            { id: 'Chittagong Coastal', label: '🏖️ Coastal Sea Belt (Cox\'s Bazar)' },
            { id: 'Sylhet Tea Belt', label: '🍃 Tea Estates (Sylhet)' },
            { id: 'Hill Tracts', label: '⛰️ Cloud Peaks (Sajek & Bandarban)' },
            { id: 'Dhaka Hub', label: '🏙️ Dhaka Capital Hub' }
          ].map(reg => (
            <button
              key={reg.id}
              onClick={() => setSelectedRegion(reg.id)}
              className={`px-4 py-2 rounded-2xl transition-all shrink-0 cursor-pointer ${
                selectedRegion === reg.id
                  ? 'bg-[#112A26] text-amber-400 shadow-md border border-amber-400/30'
                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800'
              }`}
            >
              {reg.label}
            </button>
          ))}
        </div>

        {/* Top search & filter bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto flex-1">
            <div className="bg-[#112A26] text-amber-400 p-2.5 rounded-xl">
              <Search size={20} />
            </div>
            <input
              type="text"
              placeholder="Search by hotel name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-gray-900 dark:text-white outline-none"
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto shrink-0 overflow-x-auto pb-1 md:pb-0">
            {/* City Selector */}
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl outline-none cursor-pointer"
            >
              <option value="All">All Bangladesh Cities</option>
              <option value="Cox's Bazar">Cox's Bazar</option>
              <option value="Sylhet">Sylhet</option>
              <option value="Sajek Valley">Sajek Valley</option>
              <option value="Dhaka">Dhaka</option>
            </select>

            {/* Grid vs Map Toggle */}
            <div className="bg-gray-100 dark:bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-gray-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-[#112A26] dark:text-amber-400 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Grid size={16} /> Grid
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-white dark:bg-slate-900 text-[#112A26] dark:text-amber-400 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <MapIcon size={16} /> Google Map View
              </button>
            </div>
          </div>
        </div>

        {/* Filter Slider Pill Row */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-6 text-xs">
          
          <div className="flex items-center gap-4 flex-1 min-w-[240px]">
            <span className="font-semibold text-gray-700 dark:text-gray-300 shrink-0">Max Price: {formatPrice(maxPrice)}</span>
            <input
              type="range"
              min="4000"
              max="20000"
              step="500"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#112A26] dark:accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-4 flex-1 min-w-[240px]">
            <span className="font-semibold text-gray-700 dark:text-gray-300 shrink-0">Min AI Match: {minMatch}%</span>
            <input
              type="range"
              min="70"
              max="98"
              step="2"
              value={minMatch}
              onChange={(e) => setMinMatch(Number(e.target.value))}
              className="w-full accent-[#112A26] dark:accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="text-gray-500 font-medium">
            Showing <strong className="text-gray-900 dark:text-white font-bold">{filteredHotels.length}</strong> matching properties
            <label className="ml-3 inline-flex items-center gap-1.5 cursor-pointer text-xs">
              <input type="checkbox" checked={includeUnlisted} onChange={(e) => setIncludeUnlisted(e.target.checked)} className="accent-[#112A26]" />
              Include hotels not yet bookable
            </label>
          </div>
        </div>

        {/* Main Content Layout (Grid or Split Map) */}
        <div className={`grid gap-8 ${viewMode === 'map' ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
          
          {/* Hotel Cards List Column */}
          <div className={`space-y-6 ${viewMode === 'map' ? 'lg:col-span-7' : ''}`}>
            
            {hotels.length > 0 && filteredHotels.length === 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-200 dark:border-slate-800 space-y-3">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">No hotels match these filters</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedCity !== 'All' ? `We don't have stays in ${selectedCity} that fit yet. ` : ''}Try widening your budget or clearing the filters.
                </p>
                <button
                  onClick={() => {
                    setSelectedCity('All');
                    setSelectedRegion('All');
                    setSearchQuery('');
                    setMaxPrice(Math.max(18000, ...hotels.map((h) => h.pricePerNight ?? 0)));
                    setIncludeUnlisted(true);
                    setMinMatch(0);
                  }}
                  className="bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            )}

            {filteredHotels.slice(0, visibleCount).map((hotel) => {
              const isWishlisted = wishlist.includes(hotel.id);
              const isAlertActive = priceAlerts.includes(hotel.id);
              const isSelectedForCompare = selectedForCompare.includes(hotel.id);

              return (
                <div
                  key={hotel.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-gray-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col md:flex-row group relative"
                >
                  <div className="relative h-56 md:h-auto md:w-64 overflow-hidden shrink-0">
                    <img
                      src={hotel.image}
                      alt={hotel.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 bg-[#112A26]/90 backdrop-blur-md text-amber-400 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-400/20">
                      <Sparkles size={10} /> {hotel.matchScore}% AI Match
                    </div>

                    {/* Action Icon Buttons */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {/* Price Alert Bell */}
                      <button
                        onClick={(e) => handlePriceAlertToggle(e, hotel)}
                        title={isAlertActive ? "Price Alert Active" : "Set Price Alert"}
                        className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                          isAlertActive
                            ? 'bg-amber-400 text-slate-950 shadow-md animate-bounce'
                            : 'bg-white/80 dark:bg-slate-900/80 text-gray-600 dark:text-gray-300 hover:text-amber-500'
                        }`}
                      >
                        <Bell size={15} className={isAlertActive ? 'fill-current' : ''} />
                      </button>

                      {/* Wishlist Heart */}
                      <button
                        onClick={(e) => handleWishlistToggle(e, hotel)}
                        className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                          isWishlisted
                            ? 'bg-rose-500 text-white shadow-md'
                            : 'bg-white/80 dark:bg-slate-900/80 text-gray-600 dark:text-gray-300 hover:text-rose-500'
                        }`}
                      >
                        <Heart size={15} className={isWishlisted ? 'fill-current' : ''} />
                      </button>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{hotel.name}</h2>
                        <div className="bg-[#112A26] text-amber-400 font-bold text-xs px-2 py-0.5 rounded flex items-center gap-1">
                          <Star size={11} className="fill-current" /> {hotel.rating}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-3">
                        <MapPin size={13} className="text-amber-500 shrink-0" />
                        <span>{hotel.location}</span>
                      </div>

                      {hotel.aiReasoning && (
                        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs p-3 rounded-xl flex items-start gap-2">
                          <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
                          <span>{hotel.aiReasoning}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      
                      {/* Compare Selection Checkbox */}
                      <button
                        onClick={(e) => toggleCompareHotel(e, hotel.id)}
                        className={`text-xs font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                          isSelectedForCompare
                            ? 'bg-[#112A26] text-amber-400 border-amber-400/40'
                            : 'bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700'
                        }`}
                      >
                        {isSelectedForCompare ? <CheckSquare size={14} className="text-amber-400" /> : <Square size={14} />}
                        <span>{isSelectedForCompare ? 'Selected to Compare' : 'Compare'}</span>
                      </button>

                      <div className="text-right">
                        {hotel.originalPrice && (
                          <span className="text-xs text-gray-400 line-through block">{formatPrice(hotel.originalPrice)}</span>
                        )}
                        <span className="text-xl font-bold text-gray-900 dark:text-white">{formatPrice(hotel.pricePerNight)}</span>
                        <span className="text-xs text-gray-400"> / night</span>
                      </div>

                      <Link
                        to={`/hotel/${hotel.id}`}
                        className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-md shrink-0"
                      >
                        View Deal & Book
                      </Link>
                    </div>

                  </div>
                </div>
              );
            })}

            {filteredHotels.length > visibleCount && (
              <button
                onClick={() => setVisibleCount((n) => n + 24)}
                className="w-full py-3 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Show more ({filteredHotels.length - visibleCount} more)
              </button>
            )}

          </div>

          {/* Realistic Google Maps Interactive Column */}
          {viewMode === 'map' && (
            <div className="lg:col-span-5 h-[650px] sticky top-24 rounded-3xl overflow-hidden border border-gray-200 dark:border-slate-800 bg-slate-900 relative shadow-2xl flex flex-col">
              
              {/* Top Google Map Control Bar */}
              <div className="bg-slate-900/90 backdrop-blur-md px-4 py-2.5 border-b border-slate-800 flex items-center justify-between z-10 text-xs text-white">
                <div className="flex items-center gap-2 font-bold text-amber-400">
                  <MapIcon size={15} /> Google Map View ({selectedCity})
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setMapType('m')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      mapType === 'm' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Roadmap
                  </button>
                  <button
                    onClick={() => setMapType('k')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      mapType === 'k' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Satellite
                  </button>
                </div>
              </div>

              {/* Real Google Maps Embedded Renderer */}
              <div className="relative flex-1 w-full h-full">
                <iframe
                  title="Google Maps Bangladesh View"
                  width="100%"
                  height="100%"
                  className="w-full h-full border-0 filter grayscale-[10%] contrast-[105%]"
                  loading="lazy"
                  allowFullScreen
                  src={`https://maps.google.com/maps?q=${
                    CITY_COORDS[selectedCity]?.lat || 23.6850
                  },${
                    CITY_COORDS[selectedCity]?.lng || 90.3563
                  }&z=${CITY_COORDS[selectedCity]?.zoom || 8}&t=${mapType}&output=embed`}
                />

                {/* Floating Interactive Hotel Pins overlayed on the Map */}
                <div className="absolute inset-0 pointer-events-none p-6">
                  {filteredHotels.slice(0, visibleCount).map((h, i) => (
                    <div
                      key={h.id}
                      className="absolute pointer-events-auto transition-transform hover:scale-110 cursor-pointer"
                      style={{
                        top: `${20 + (i % 3) * 25}%`,
                        left: `${20 + ((i * 2) % 4) * 20}%`
                      }}
                      onClick={() => setSelectedHotelPin(h)}
                    >
                      <div className="bg-[#112A26] text-amber-400 border border-amber-400/60 text-xs font-bold px-3 py-1.5 rounded-full shadow-2xl flex items-center gap-1.5 hover:bg-amber-400 hover:text-[#112A26] transition-colors">
                        <Sparkles size={11} /> {formatPrice(h.pricePerNight)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Interactive Hotel InfoWindow Card Popup when a Pin is clicked */}
                {selectedHotelPin && (
                  <div className="absolute bottom-4 left-4 right-4 bg-white dark:bg-slate-900 border border-amber-400/30 p-4 rounded-2xl shadow-2xl z-20 flex gap-3 animate-fadeIn">
                    <img src={selectedHotelPin.image} alt={selectedHotelPin.name} className="w-20 h-20 object-cover rounded-xl shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{selectedHotelPin.name}</h4>
                        <button
                          onClick={() => setSelectedHotelPin(null)}
                          className="text-gray-400 hover:text-gray-600 dark:hover:text-white text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-500 truncate flex items-center gap-1 mt-0.5">
                        <MapPin size={11} className="text-amber-500" /> {selectedHotelPin.location}
                      </p>
                      <div className="mt-2 pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="font-bold text-xs text-gray-900 dark:text-white">{formatPrice(selectedHotelPin.pricePerNight)}<span className="text-[10px] text-gray-400">/night</span></span>
                        <Link
                          to={`/hotel/${selectedHotelPin.id}`}
                          className="bg-[#112A26] text-amber-400 px-3 py-1 rounded-lg font-bold text-[11px]"
                        >
                          View Hotel
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Floating Bottom Comparison Drawer Bar */}
        {selectedForCompare.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#112A26] text-white px-6 py-3 rounded-2xl shadow-2xl border border-amber-400/40 z-40 flex items-center gap-4 text-xs animate-fadeIn">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400 animate-pulse" />
              <span>Comparing <strong className="text-amber-400">{selectedForCompare.length}</strong> property items</span>
            </div>
            
            <button
              onClick={() => setIsCompareOpen(true)}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              Compare Side-by-Side <ArrowRight size={14} />
            </button>

            <button
              onClick={() => setSelectedForCompare([])}
              className="text-gray-400 hover:text-white underline cursor-pointer text-[11px]"
            >
              Clear
            </button>
          </div>
        )}

        {/* Side-by-Side Comparison Modal */}
        {isCompareOpen && (
          <HotelComparisonModal
            hotels={compareHotelsList}
            onClose={() => setIsCompareOpen(false)}
          />
        )}

      </div>
    </div>
  );
}

