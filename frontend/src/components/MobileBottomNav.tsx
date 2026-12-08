import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Building2, Sparkles, Ticket, Heart } from 'lucide-react';
import { getWishlist } from '../services/api';
import { getLanguage, t, type LanguageCode } from '../services/language';

export default function MobileBottomNav() {
  const location = useLocation();
  const [wishlistCount, setWishlistCount] = useState(0);
  const [lang, setLang] = useState<LanguageCode>(getLanguage());

  useEffect(() => {
    const update = () => {
      setWishlistCount(getWishlist().length);
      setLang(getLanguage());
    };
    update();
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);

  const navItems = [
    { path: '/', label: t('nav_home', lang), icon: Home },
    { path: '/hotels', label: t('nav_hotels', lang), icon: Building2 },
    { path: '/ai-assistant', label: 'AI Assist', icon: Sparkles, isAi: true },
    { path: '/my-bookings', label: t('nav_bookings_short', lang), icon: Ticket },
    { path: '/wishlist', label: t('nav_wishlist_short', lang), icon: Heart, badge: wishlistCount },
  ];

  return (
    <div className="mobile-nav-only fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-t border-gray-200/80 dark:border-slate-800/80 px-2 py-1.5 justify-around items-center text-[10px] font-bold shadow-2xl print:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;

        if (item.isAi) {
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center relative -mt-5 group cursor-pointer"
            >
              <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-transform group-hover:scale-105 border-2 ${
                isActive
                  ? 'bg-[#112A26] text-amber-400 border-amber-400'
                  : 'bg-[#112A26] text-amber-400 border-amber-400/60'
              }`}>
                <Sparkles size={20} className="animate-pulse" />
              </div>
              <span className={`mt-0.5 font-bold text-[10px] ${
                isActive ? 'text-[#112A26] dark:text-amber-400 font-extrabold' : 'text-gray-600 dark:text-gray-400'
              }`}>
                AI Assist
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-colors relative cursor-pointer ${
              isActive
                ? 'text-[#112A26] dark:text-amber-400 font-black'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <div className="relative">
              <Icon size={20} className={isActive ? 'stroke-[2.5]' : 'stroke-2'} />
              {!!item.badge && item.badge > 0 && (
                <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="mt-1 text-[10px] tracking-tight truncate max-w-[60px] text-center">
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
