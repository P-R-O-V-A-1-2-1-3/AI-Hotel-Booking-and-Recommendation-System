import { Search, MapPin, Calendar, Users, Sparkles, ShieldCheck, CreditCard, Heart, Navigation } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice, getCurrency, getHotels, getPicks, getWishlist, toggleWishlist, type Hotel, type HotelPick } from '../services/api';
import { useToast } from '../components/Toast';
import { getLanguage, t, type LanguageCode } from '../services/language';

export default function Home() {
  const [destination, setDestination] = useState("Cox's Bazar");
  const [checkIn, setCheckIn] = useState("2026-12-12");
  const [checkOut, setCheckOut] = useState("2026-12-15");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [isGuestOpen, setIsGuestOpen] = useState(false);
  const [isDestOpen, setIsDestOpen] = useState(false);
  const [, setCurr] = useState(getCurrency());
  const [lang, setLangState] = useState<LanguageCode>(getLanguage());
  const [picks, setPicks] = useState<HotelPick[]>([]);
  const [featured, setFeatured] = useState<Hotel[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(getWishlist);
  const { showToast } = useToast();

  useEffect(() => {
    getPicks().then((res) => setPicks(res.picks.slice(0, 2))).catch(() => setPicks([]));
    getHotels()
      .then((hotels) =>
        setFeatured([...hotels].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false)).slice(0, 4)),
      )
      .catch(() => setFeatured([]));
  }, []);

  const handleSave = (id: string, name: string) => {
    const added = toggleWishlist(id);
    showToast(added ? `Saved ${name} to your wishlist.` : `Removed ${name} from your wishlist.`, added ? 'success' : 'info');
  };

  useEffect(() => {
    const handleStorageChange = () => {
      setCurr(getCurrency());
      setLangState(getLanguage());
      setWishlist(getWishlist());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const CITIES = ["Cox's Bazar", "Sylhet", "Sajek Valley", "Dhaka", "Bandarban"];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative w-full min-h-[560px] flex items-center justify-center pt-10 pb-16">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/10070972/pexels-photo-10070972.jpeg?auto=compress&cs=tinysrgb&w=2000')] bg-cover bg-center transition-transform duration-1000 hover:scale-105">
            <div className="absolute inset-0 bg-black/40 dark:bg-dark-bg/85"></div>
          </div>
        </div>
        
        <div className="relative z-20 w-full max-w-5xl mx-auto px-4 flex flex-col gap-6 pt-6">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 w-fit text-white text-xs font-semibold">
            <Sparkles size={14} className="text-accent animate-pulse" />
            {t('hero_ai_badge', lang)}
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-tight">
            {t('hero_title', lang)}
          </h1>
          <p className="text-base md:text-lg text-gray-200 max-w-xl">
            {t('hero_sub', lang)}
          </p>
          
          {/* Search Bar Container */}
          <div className="mt-4 bg-slate-900/90 dark:bg-dark-card/95 backdrop-blur-xl text-white rounded-2xl p-3 shadow-2xl flex flex-col md:flex-row gap-2 md:items-center border border-white/15 relative z-40">
            
            {/* 1. Destination Field with Auto-Suggestion Dropdown */}
            <div className="relative flex-1">
              <div 
                onClick={() => setIsDestOpen(!isDestOpen)}
                className="flex items-center gap-3 px-4 py-2 hover:bg-white/10 dark:hover:bg-gray-800 rounded-xl cursor-pointer transition-colors group"
              >
                <MapPin className="text-amber-400 shrink-0" size={20} />
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-[10px] text-gray-300 font-bold uppercase tracking-wider">{t('search_dest', lang)}</span>
                  <input 
                    type="text"
                    value={destination}
                    onChange={(e) => {
                      setDestination(e.target.value);
                      setIsDestOpen(true);
                    }}
                    className="bg-transparent text-white font-bold outline-none text-sm placeholder:text-gray-400 w-full truncate"
                    placeholder="Where to?"
                  />
                </div>
              </div>

              {/* Destination Dropdown */}
              {isDestOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 p-2 z-50 animate-fadeIn">
                  <span className="text-[10px] font-bold uppercase text-gray-400 px-3 py-1 block">Popular Bangladesh Cities</span>
                  {CITIES.map((city) => (
                    <button
                      key={city}
                      onClick={() => {
                        setDestination(city);
                        setIsDestOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-slate-800 rounded-xl flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin size={13} className="text-amber-400" /> {city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden md:block w-[1px] h-10 bg-white/20"></div>

            {/* 2. Interactive Dates Field */}
            <div className="flex-1 flex items-center gap-3 px-4 py-2 hover:bg-white/10 dark:hover:bg-gray-800 rounded-xl cursor-pointer transition-colors group">
              <Calendar className="text-amber-400 shrink-0" size={20} />
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-[10px] text-gray-300 font-bold uppercase tracking-wider">{t('search_dates', lang)}</span>
                <div className="flex items-center gap-1 text-xs font-bold text-white">
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="bg-transparent outline-none cursor-pointer text-white font-mono text-xs"
                  />
                  <span className="text-gray-400">-</span>
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="bg-transparent outline-none cursor-pointer text-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="hidden md:block w-[1px] h-10 bg-white/20"></div>

            {/* 3. Interactive Guests & Rooms Counter Popover */}
            <div className="relative flex-1">
              <div
                onClick={() => setIsGuestOpen(!isGuestOpen)}
                className="flex items-center gap-3 px-4 py-2 hover:bg-white/10 dark:hover:bg-gray-800 rounded-xl cursor-pointer transition-colors group"
              >
                <Users className="text-amber-400 shrink-0" size={20} />
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-[10px] text-gray-300 font-bold uppercase tracking-wider">{t('search_guests', lang)}</span>
                  <span className="text-white font-bold text-sm truncate">
                    {adults} Adult{adults > 1 ? 's' : ''}{children > 0 ? `, ${children} Child` : ''}, {rooms} Room
                  </span>
                </div>
              </div>

              {/* Guest Picker Popover */}
              {isGuestOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 p-4 space-y-4 z-50 animate-fadeIn text-xs">
                  {/* Adults */}
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-bold text-white">Adults</div>
                      <div className="text-[10px] text-gray-400">Ages 13 or above</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setAdults(Math.max(1, adults - 1))}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm text-white">{adults}</span>
                      <button
                        onClick={() => setAdults(adults + 1)}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Children */}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                    <div>
                      <div className="font-bold text-white">Children</div>
                      <div className="text-[10px] text-gray-400">Ages 0 to 12</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setChildren(Math.max(0, children - 1))}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm text-white">{children}</span>
                      <button
                        onClick={() => setChildren(children + 1)}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Rooms */}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-800">
                    <div>
                      <div className="font-bold text-white">Rooms</div>
                      <div className="text-[10px] text-gray-400">Number of rooms</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setRooms(Math.max(1, rooms - 1))}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold text-sm text-white">{rooms}</span>
                      <button
                        onClick={() => setRooms(rooms + 1)}
                        className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsGuestOpen(false)}
                    className="w-full bg-emerald-700 hover:bg-emerald-600 text-white py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>

            {/* Search Button Link */}
            <Link
              to={`/hotels?city=${encodeURIComponent(destination)}`}
              className="bg-emerald-800 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-lg text-sm shrink-0"
            >
              <Search size={18} />
              {t('search_btn', lang)}
            </Link>
          </div>
          
          <Link to="/ai-picks" className="bg-[#112A26]/90 backdrop-blur-md rounded-xl p-3 flex justify-between items-center text-white cursor-pointer hover:bg-[#112A26] transition-colors border border-white/10 group text-sm z-10">
            <span className="flex items-center gap-2 font-medium"><Sparkles className="text-accent" size={16}/> {t('ask_ai_banner', lang)}</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        </div>
      </section>

      {/* Verified Hotels & Mobile Payments Banner */}
      <section className="max-w-7xl mx-auto px-4 mt-8 flex flex-wrap gap-4">
        <div className="flex items-center gap-2.5 bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-800 px-4 py-2 rounded-full shadow-sm">
          <ShieldCheck size={18} className="text-[#112A26] dark:text-accent" />
          <span className="text-sm font-semibold dark:text-white">Verified Hotels</span>
        </div>
        <div className="flex items-center gap-2.5 bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-800 px-4 py-2 rounded-full shadow-sm">
          <CreditCard size={18} className="text-[#112A26] dark:text-accent" />
          <span className="text-sm font-semibold dark:text-white">bKash & Nagad</span>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold mb-8 dark:text-white">Popular destinations</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
           <Link to="/hotels?city=Cox's%20Bazar" className="relative rounded-2xl overflow-hidden aspect-[4/5] group cursor-pointer shadow-sm">
             <img src="https://images.pexels.com/photos/1450360/pexels-photo-1450360.jpeg?auto=compress&cs=tinysrgb&w=1000" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Cox's Bazar" />
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                <h3 className="text-white font-bold text-xl">Cox's Bazar</h3>
                <span className="text-gray-300 text-xs mt-1">128 hotels</span>
             </div>
           </Link>
           
           <Link to="/hotels?city=Sylhet" className="relative rounded-2xl overflow-hidden aspect-[4/5] group cursor-pointer shadow-sm">
             <img src="https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg?auto=compress&cs=tinysrgb&w=1000" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Sylhet" />
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                <h3 className="text-white font-bold text-xl">Sylhet</h3>
                <span className="text-gray-300 text-xs mt-1">64 hotels</span>
             </div>
           </Link>

           <Link to="/hotels?city=Sajek%20Valley" className="relative rounded-2xl overflow-hidden aspect-[4/5] group cursor-pointer shadow-sm">
             <img src="https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=1000" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Sajek" />
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                <h3 className="text-white font-bold text-xl">Sajek Valley</h3>
                <span className="text-gray-300 text-xs mt-1">38 hotels</span>
             </div>
           </Link>

           <Link to="/hotels?city=Bandarban" className="relative rounded-2xl overflow-hidden aspect-[4/5] group cursor-pointer shadow-sm">
             <img src="https://images.pexels.com/photos/346885/pexels-photo-346885.jpeg?auto=compress&cs=tinysrgb&w=1000" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Bandarban" />
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                <h3 className="text-white font-bold text-xl">Bandarban</h3>
                <span className="text-gray-300 text-xs mt-1">45 hotels</span>
             </div>
           </Link>
        </div>
      </section>

      {/* AI Recommendations for You - Dark Green Container in Light Theme */}
      <section className="bg-[#112A26] py-16 text-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-accent/20 text-accent text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                  Personalized for you
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold">AI recommendations for you</h2>
            </div>
            <Link to="/ai-picks" className="text-accent hover:underline text-sm font-semibold flex items-center gap-1">
              View all <Navigation size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {picks.map((pick) => (
              <div key={pick.id} className="bg-white dark:bg-dark-card text-slate-800 dark:text-white rounded-2xl overflow-hidden shadow-lg border border-white/10 flex flex-col sm:flex-row h-full">
                <img src={pick.image} className="w-full sm:w-48 h-48 sm:h-auto object-cover" alt={pick.name} loading="lazy" />
                <div className="p-5 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <span className="bg-[#112A26] dark:bg-primary-dark text-accent text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {pick.match}% Match
                      </span>
                      <button
                        onClick={() => handleSave(pick.id, pick.name)}
                        aria-label={wishlist.includes(pick.id) ? `Remove ${pick.name} from wishlist` : `Save ${pick.name}`}
                        aria-pressed={wishlist.includes(pick.id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Heart size={18} className={wishlist.includes(pick.id) ? 'fill-current text-rose-500' : ''} />
                      </button>
                    </div>
                    <h3 className="font-bold text-lg dark:text-white">{pick.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {pick.location}
                    </p>
                    {pick.reasons[0] && <p className="text-xs text-gray-600 dark:text-gray-300 mt-2">✓ {pick.reasons[0]}</p>}
                  </div>

                  <div className="flex justify-between items-end mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <div>
                      {pick.originalPrice && pick.originalPrice > pick.priceNum && (
                        <span className="text-xs text-gray-400 line-through">{formatPrice(pick.originalPrice)}</span>
                      )}
                      <div className="font-bold text-lg">{formatPrice(pick.priceNum)}<span className="text-xs font-normal text-gray-500">/night</span></div>
                    </div>
                    <Link to={`/hotel/${pick.id}`} className="bg-[#112A26] hover:bg-[#0D221E] text-white px-4 py-2 rounded-lg text-xs font-semibold">
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold mb-8 dark:text-white">Featured hotels</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {featured.map((hotel, i) => (
            <Link
              key={hotel.id}
              to={`/hotel/${hotel.id}`}
              className="bg-white/80 dark:bg-dark-card/90 backdrop-blur-md rounded-2xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-800 hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div className="relative h-48">
                <img src={hotel.image} className="w-full h-full object-cover" alt={hotel.name} loading="lazy" />
                {i === 0 && (
                  <span className="absolute top-3 left-3 bg-[#eab308] text-[#112A26] text-[10px] font-bold px-2 py-0.5 rounded-full">Top pick</span>
                )}
                {i > 0 && hotel.originalPrice && hotel.pricePerNight && hotel.originalPrice > hotel.pricePerNight && (
                  <span className="absolute top-3 left-3 bg-[#112A26] text-accent text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {Math.round((1 - (hotel.pricePerNight ?? 0) / hotel.originalPrice) * 100)}% off
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-base dark:text-white">{hotel.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{hotel.location}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
                  <span className="font-bold text-sm dark:text-white">{formatPrice(hotel.pricePerNight)}<span className="text-[10px] font-normal text-gray-500">/night</span></span>
                  <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-1.5 py-0.5 rounded font-medium">{hotel.rating.toFixed(1)} ★</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
