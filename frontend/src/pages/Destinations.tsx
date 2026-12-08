import { useState } from 'react';
import { MapPin, ArrowRight, CloudSun, Wind, Sparkles, Shirt } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Destination {
  id: number;
  name: string;
  image: string;
  description: string;
  hotels: number;
  weather: {
    temp: number;
    condition: string;
    icon: string;
    humidity: number;
    windSpeed: string;
    tag: 'Sunny' | 'Rainy' | 'Cloudy' | 'Breeze';
  };
  aiPackingTip: string;
}

const destinations: Destination[] = [
  {
    id: 1,
    name: "Cox's Bazar",
    image: "https://images.pexels.com/photos/1450360/pexels-photo-1450360.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "The world's longest natural sea beach, offering stunning sunsets and fresh seafood.",
    hotels: 128,
    weather: {
      temp: 28,
      condition: "Clear Sea Breeze",
      icon: "☀️",
      humidity: 72,
      windSpeed: "14 km/h",
      tag: "Sunny"
    },
    aiPackingTip: "Light cottons, flip-flops, UV sunglasses & high-SPF sunscreen"
  },
  {
    id: 2,
    name: "Sylhet",
    image: "https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "Famous for its sprawling tea gardens, shrines, and beautiful waterfalls.",
    hotels: 84,
    weather: {
      temp: 25,
      condition: "Light Tea Drizzle",
      icon: "🌦️",
      humidity: 85,
      windSpeed: "9 km/h",
      tag: "Rainy"
    },
    aiPackingTip: "Compact umbrella, waterproof trek boots & quick-dry clothing"
  },
  {
    id: 3,
    name: "Sajek Valley",
    image: "https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "Known as the roof of Rangamati, featuring endless rolling hills and cloud seas.",
    hotels: 38,
    weather: {
      temp: 22,
      condition: "Cloud Sea ⛅",
      icon: "⛅",
      humidity: 68,
      windSpeed: "18 km/h",
      tag: "Breeze"
    },
    aiPackingTip: "Light windbreaker jacket, camera gear & cozy evening socks"
  },
  {
    id: 4,
    name: "Bandarban",
    image: "https://images.pexels.com/photos/346885/pexels-photo-346885.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "Trek through lush green hills, ethnic villages, and discover hidden waterfalls.",
    hotels: 45,
    weather: {
      temp: 24,
      condition: "Mist & Mountain Air",
      icon: "🌫️",
      humidity: 79,
      windSpeed: "11 km/h",
      tag: "Cloudy"
    },
    aiPackingTip: "Sturdy hiking boots, insect repellent & breathable layer tops"
  },
  {
    id: 5,
    name: "Sreemangal",
    image: "https://images.pexels.com/photos/459203/pexels-photo-459203.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "The tea capital of Bangladesh with serene estates and the Lawachara National Park.",
    hotels: 52,
    weather: {
      temp: 26,
      condition: "Pleasant & Green",
      icon: "🍃",
      humidity: 65,
      windSpeed: "7 km/h",
      tag: "Breeze"
    },
    aiPackingTip: "Binoculars for bird watching, comfortable walking shoes & hats"
  },
  {
    id: 6,
    name: "Dhaka",
    image: "https://images.pexels.com/photos/373912/pexels-photo-373912.jpeg?auto=compress&cs=tinysrgb&w=1000",
    description: "The bustling capital city, blending rich history with vibrant modern urban life.",
    hotels: 245,
    weather: {
      temp: 31,
      condition: "Warm & Urban Sky",
      icon: "🌤️",
      humidity: 60,
      windSpeed: "12 km/h",
      tag: "Sunny"
    },
    aiPackingTip: "Casual urban attire, powerbank for city navigation & sunglasses"
  }
];

export default function Destinations() {
  const [filterTag, setFilterTag] = useState<string>('All');

  const filteredDestinations = destinations.filter(d => {
    if (filterTag === 'All') return true;
    return d.weather.tag === filterTag;
  });

  return (
    <div className="min-h-screen pt-10 px-4 pb-24 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* Header Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-amber-400/10 text-amber-500 text-xs font-bold px-3 py-1 rounded-full border border-amber-400/20">
            <CloudSun size={14} /> Live Destination Weather & AI Travel Insights
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Explore Bangladesh Destinations
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-base md:text-lg">
            Discover breathtaking getaways with real-time weather forecasts and tailored AI packing recommendations for every trip.
          </p>

          {/* Weather Filter Pills */}
          <div className="flex flex-wrap justify-center gap-2 pt-4">
            {(['All', 'Sunny', 'Breeze', 'Rainy', 'Cloudy'] as const).map((tag) => (
              <button
                key={tag}
                onClick={() => setFilterTag(tag)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  filterTag === tag
                    ? 'bg-[#112A26] text-amber-400 shadow-md'
                    : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800'
                }`}
              >
                {tag === 'All' ? 'All Weather' : `${tag}`}
              </button>
            ))}
          </div>
        </div>

        {/* Destination Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredDestinations.map((dest) => (
            <div
              key={dest.id}
              className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-slate-800 relative"
            >
              {/* Image & Overlay Weather Widget */}
              <div className="relative h-64 overflow-hidden">
                <img 
                  src={dest.image} 
                  alt={dest.name} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/30 pointer-events-none" />

                {/* Hotel Count Pill */}
                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-white border border-white/20">
                  {dest.hotels} hotels available
                </div>

                {/* Live Weather Forecast Badge */}
                <div className="absolute top-4 right-4 bg-slate-900/90 text-white backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-amber-400/40 shadow-lg flex items-center gap-2">
                  <span className="text-lg">{dest.weather.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-amber-400 leading-tight">
                      {dest.weather.temp}°C
                    </div>
                    <div className="text-[10px] text-slate-300 leading-tight">
                      {dest.weather.condition}
                    </div>
                  </div>
                </div>

                {/* Bottom Overlay Info on Image */}
                <div className="absolute bottom-4 left-4 right-4 text-white flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Wind size={13} className="text-amber-400" />
                    <span>{dest.weather.windSpeed}</span>
                    <span className="mx-1">•</span>
                    <span>Humidity {dest.weather.humidity}%</span>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 flex flex-col flex-1 space-y-4">
                
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin size={18} className="text-amber-500" />
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{dest.name}</h2>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {dest.description}
                  </p>
                </div>

                {/* AI Packing Recommendation Box */}
                <div className="bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 p-3.5 rounded-2xl text-xs space-y-1 mt-auto">
                  <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400 text-[11px]">
                    <Sparkles size={13} />
                    <Shirt size={13} />
                    AI Packing Tip
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 text-[11px] leading-tight">
                    {dest.aiPackingTip}
                  </p>
                </div>

                {/* Explore Hotels Action Link */}
                <Link
                  to={`/hotels?city=${encodeURIComponent(dest.name)}`}
                  className="pt-2 flex items-center justify-between text-xs font-bold text-[#112A26] dark:text-amber-400 hover:text-amber-600 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    Search Hotels in {dest.name}
                  </span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>

              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

