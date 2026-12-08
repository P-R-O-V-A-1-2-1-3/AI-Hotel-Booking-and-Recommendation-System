import { useState } from 'react';
import { Calculator, Sparkles, MapPin, ArrowRight, Wallet, Utensils, Compass, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getHotels, type Hotel, formatPrice } from '../services/api';

export default function AIBudgetPlanner() {
  const [budget, setBudget] = useState<number>(15000);
  const [days, setDays] = useState<number>(3);
  const [city, setCity] = useState<string>("Cox's Bazar");

  const hotelAllocation = Math.round(budget * 0.50);
  const perNightMax = Math.round(hotelAllocation / days);
  const diningAllocation = Math.round(budget * 0.25);
  const transportAllocation = Math.round(budget * 0.15);
  const shoppingAllocation = Math.round(budget * 0.10);

  const [hotels, setHotels] = useState<Hotel[]>([]);

  useState(() => {
    getHotels().then(res => setHotels(res));
  });

  const affordableHotels = hotels.filter(h => h.pricePerNight != null && h.pricePerNight <= perNightMax + 1500);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 md:p-8 shadow-xl space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#112A26] text-amber-400 rounded-2xl border border-amber-400/30">
            <Calculator size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              AI Trip Budget Planner <Sparkles size={18} className="text-amber-400" />
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Calculate optimal hotel, dining, & travel allocation for your trip.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-amber-500/10 text-amber-500 text-xs font-bold px-3 py-1.5 rounded-full border border-amber-500/20">
          Smart BDT Calculator
        </div>
      </div>

      {/* Input Controls Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Total Budget */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Total Budget (৳ BDT)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">৳</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              step={1000}
              min={2000}
              className="w-full pl-8 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Trip Duration (Days)</label>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white outline-none focus:border-amber-400 cursor-pointer"
          >
            {[1, 2, 3, 4, 5, 7, 10].map(d => (
              <option key={d} value={d}>{d} Day{d > 1 ? 's' : ''} ({d - 1} Night{d - 1 > 1 ? 's' : ''})</option>
            ))}
          </select>
        </div>

        {/* Destination */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Destination</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white outline-none focus:border-amber-400 cursor-pointer"
          >
            {["Cox's Bazar", "Sylhet", "Sajek Valley", "Bandarban", "Dhaka"].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

      </div>

      {/* AI Breakdown Allocation Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
        
        {/* Hotel */}
        <div className="bg-[#112A26] text-white p-4 rounded-2xl space-y-1 border border-amber-400/30">
          <div className="flex justify-between items-center text-xs text-amber-400 font-bold">
            <span className="flex items-center gap-1"><Wallet size={14} /> Hotel (50%)</span>
          </div>
          <div className="text-lg font-black">{formatPrice(hotelAllocation)}</div>
          <p className="text-[10px] text-slate-300">Max {formatPrice(perNightMax)}/night</p>
        </div>

        {/* Food */}
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl space-y-1 border border-gray-200 dark:border-slate-700">
          <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-bold">
            <span className="flex items-center gap-1"><Utensils size={14} /> Dining (25%)</span>
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">{formatPrice(diningAllocation)}</div>
          <p className="text-[10px] text-gray-400">Local seafood & meals</p>
        </div>

        {/* Transport */}
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl space-y-1 border border-gray-200 dark:border-slate-700">
          <div className="flex justify-between items-center text-xs text-blue-600 dark:text-blue-400 font-bold">
            <span className="flex items-center gap-1"><Compass size={14} /> Local Tours (15%)</span>
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">{formatPrice(transportAllocation)}</div>
          <p className="text-[10px] text-gray-400">Sightseeing & Jeep</p>
        </div>

        {/* Emergency/Shopping */}
        <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl space-y-1 border border-gray-200 dark:border-slate-700">
          <div className="flex justify-between items-center text-xs text-purple-600 dark:text-purple-400 font-bold">
            <span className="flex items-center gap-1"><ShoppingBag size={14} /> Shopping (10%)</span>
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">{formatPrice(shoppingAllocation)}</div>
          <p className="text-[10px] text-gray-400">Souvenirs & snacks</p>
        </div>

      </div>

      {/* Recommended Hotels within Budget */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Recommended Hotels Matching Your {formatPrice(perNightMax)}/Night Budget
        </h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {affordableHotels.slice(0, 2).map(hotel => (
            <div key={hotel.id} className="flex gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-gray-200 dark:border-slate-700 items-center">
              <img src={hotel.image} alt={hotel.name} className="w-20 h-20 object-cover rounded-xl shrink-0" />
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <h5 className="font-bold text-gray-900 dark:text-white truncate">{hotel.name}</h5>
                <p className="text-[11px] text-gray-500 flex items-center gap-1"><MapPin size={12} className="text-amber-500" /> {hotel.location}</p>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-bold text-amber-600 dark:text-amber-400">{formatPrice(hotel.pricePerNight)}<span className="text-[10px] font-normal text-gray-400">/night</span></span>
                  <Link to={`/hotel/${hotel.id}`} className="bg-[#112A26] text-amber-400 px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1">
                    Book <ArrowRight size={10} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
