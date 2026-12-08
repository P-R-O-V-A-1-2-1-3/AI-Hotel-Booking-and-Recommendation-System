import { Moon, Sun, User, BedDouble, Menu, X, Heart, Ticket, Sparkles, LogOut, LogIn, ChevronDown, Globe, LayoutDashboard, Building2, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  getWishlist, getCurrency, setCurrency, getCurrentUser, getDisplayName, isLoggedIn, logout, syncWishlist,
  type AuthUser, type CurrencyCode,
} from '../services/api';
import { getLanguage, setLanguage, t, type LanguageCode } from '../services/language';

export default function Navbar() {
  const [isDark, setIsDark] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [currency, setCurr] = useState<CurrencyCode>(getCurrency());
  const [lang, setLangState] = useState<LanguageCode>(getLanguage());
  const [user, setUser] = useState<AuthUser | null>(getCurrentUser());
  const location = useLocation();
  const navigate = useNavigate();

  const displayName = user ? getDisplayName(user) : 'Guest';
  const initial = displayName.charAt(0).toUpperCase();

  // Dashboards available to this account's role
  const roleLinks = user
    ? [
        { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
        ...(user.role === 'owner' || user.role === 'admin' ? [{ to: '/owner', label: 'Partner Portal', icon: Building2 }] : []),
        ...(user.role === 'owner' ? [{ to: '/owner/properties', label: 'My Properties', icon: Building2 }] : []),
        ...(user.role === 'admin' ? [{ to: '/admin-panel', label: 'Admin Panel', icon: ShieldCheck }] : []),
      ]
    : [];

  const handleSignOut = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileOpen(false);
    navigate('/login');
  };

  useEffect(() => {
    if (localStorage.theme === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
    }

    const updateState = () => {
      setWishlistCount(getWishlist().length);
      setLangState(getLanguage());
      setCurr(getCurrency());
      setUser(getCurrentUser());
    };

    updateState();
    // Pull the account's saved hotels once per page load
    if (isLoggedIn()) syncWishlist();
    window.addEventListener('storage', updateState);
    return () => window.removeEventListener('storage', updateState);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileOpen(false);
    setIsProfileOpen(false);
  }, [location.pathname]);

  // Profile modal: close on Escape and lock page scroll while open
  useEffect(() => {
    if (!isProfileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProfileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isProfileOpen]);

  const toggleDark = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
      setIsDark(true);
    }
  };

  const toggleLanguage = () => {
    const next: LanguageCode = lang === 'EN' ? 'BN' : 'EN';
    setLanguage(next);
    setLangState(next);
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-gray-200/80 dark:border-gray-800 transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-2">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="bg-[#112A26] text-amber-400 p-1.5 sm:p-2 rounded-xl border border-amber-400/20 group-hover:scale-105 transition-transform">
              <BedDouble size={20} className="sm:w-5 sm:h-5" />
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[#112A26] dark:text-white">
              Lumina<span className="text-amber-500">Stay</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="desktop-nav-show space-x-5 lg:space-x-7 items-center text-sm font-semibold">
            <Link
              to="/"
              className={`transition-colors ${
                location.pathname === '/'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              {t('nav_home', lang)}
            </Link>
            <Link
              to="/hotels"
              className={`transition-colors ${
                location.pathname === '/hotels'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              {t('nav_hotels', lang)}
            </Link>
            <Link
              to="/destinations"
              className={`transition-colors ${
                location.pathname === '/destinations'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              {t('nav_destinations', lang)}
            </Link>
            <Link
              to="/ai-picks"
              className={`flex items-center gap-1 transition-colors ${
                location.pathname === '/ai-picks'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              <Sparkles size={14} className="text-amber-500" /> {t('nav_ai_picks', lang)}
            </Link>
            <Link
              to="/ai-assistant"
              className={`flex items-center gap-1 transition-colors ${
                location.pathname === '/ai-assistant'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              <span className="text-amber-500">🤖</span> {t('nav_ai_assistant', lang)}
            </Link>
            <Link
              to="/my-bookings"
              className={`flex items-center gap-1 transition-colors ${
                location.pathname === '/my-bookings'
                  ? 'text-[#112A26] dark:text-amber-400 font-bold'
                  : 'text-gray-700 dark:text-gray-200 hover:text-[#112A26] dark:hover:text-amber-400'
              }`}
            >
              <Ticket size={15} className="text-amber-500" /> {t('nav_my_bookings', lang)}
            </Link>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            
            {/* BD / EN Language Switcher Button */}
            <button
              onClick={toggleLanguage}
              title="Toggle Language (Bangla / English)"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#112A26]/10 dark:bg-amber-400/10 text-[#112A26] dark:text-amber-400 hover:bg-[#112A26]/20 dark:hover:bg-amber-400/20 transition-colors border border-[#112A26]/20 dark:border-amber-400/30 cursor-pointer"
            >
              <Globe size={13} className="text-amber-500" />
              <span>{lang === 'EN' ? '🇧🇩 বাংলা' : '🇺🇸 EN'}</span>
            </button>

            {/* Wishlist Heart Icon */}
            <Link
              to="/wishlist"
              className="relative p-1.5 sm:p-2 text-gray-700 dark:text-gray-200 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
              title="Saved Wishlist"
            >
              <Heart size={19} />
              {wishlistCount > 0 && (
                <span className="absolute top-0 right-0 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Currency Switcher (Desktop) */}
            <button
              onClick={() => {
                const next = currency === 'BDT' ? 'USD' : 'BDT';
                setCurrency(next);
                setCurr(next);
              }}
              title="Switch Currency (BDT / USD)"
              className="desktop-nav-show px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-amber-400 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors border border-gray-200 dark:border-slate-700 cursor-pointer"
            >
              {currency === 'BDT' ? '৳ BDT' : '$ USD'}
            </button>

            {/* Dark mode toggle */}
            <button
              onClick={toggleDark}
              aria-label="Toggle theme"
              className="p-1.5 sm:p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
            >
              {isDark ? <Sun size={19} className="text-amber-400" /> : <Moon size={19} />}
            </button>

            {/* Desktop Profile Button / Sign In */}
            <div className="desktop-nav-show">
              {user ? (
                <button
                  onClick={() => setIsProfileOpen(true)}
                  className="flex items-center gap-2 bg-gray-100 dark:bg-slate-800/80 hover:bg-gray-200 dark:hover:bg-slate-700 px-3 py-1.5 rounded-full transition-colors border border-gray-200/50 dark:border-gray-700 cursor-pointer"
                >
                  <div className="bg-[#112A26] text-white rounded-full p-1">
                    <User size={14} />
                  </div>
                  <span className="text-xs font-semibold dark:text-gray-200 max-w-[8rem] truncate">{user.firstName || displayName}</span>
                  <ChevronDown size={14} className="text-gray-400" />
                </button>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors"
                >
                  <LogIn size={14} /> Sign In
                </Link>
              )}
            </div>

            {/* Mobile User Profile Avatar Circle */}
            <div className="mobile-nav-only">
              {user ? (
                <button
                  onClick={() => setIsProfileOpen(true)}
                  className="w-8 h-8 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center text-xs font-bold border border-amber-400/30 cursor-pointer"
                  aria-label="User Profile"
                >
                  {initial}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-slate-700 p-1"
                  aria-label="Sign in"
                >
                  <User size={16} />
                </Link>
              )}
            </div>

            {/* Mobile Hamburger Menu Icon Button */}
            <button
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileOpen}
              className="mobile-nav-only p-1.5 sm:p-2 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileOpen && (
        <div className="mobile-nav-block w-full border-b border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl px-4 pt-3 pb-6 space-y-3 animate-fadeIn shadow-2xl">
          
          {/* User Mobile Profile Banner */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 mb-2">
            <div className="w-10 h-10 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center font-bold text-sm shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-xs text-gray-900 dark:text-white truncate">{displayName}</div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{user?.email ?? 'Not signed in'}</div>
            </div>
            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#112A26] text-amber-400 border border-amber-400/30"
            >
              {lang === 'EN' ? '🇧🇩 বাংলা' : '🇺🇸 EN'}
            </button>
          </div>

          <Link to="/" onClick={() => setIsMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800">{t('nav_home', lang)}</Link>
          <Link to="/hotels" onClick={() => setIsMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800">{t('nav_hotels', lang)}</Link>
          <Link to="/destinations" onClick={() => setIsMobileOpen(false)} className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800">{t('nav_destinations', lang)}</Link>
          <Link to="/ai-picks" onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800">
            <Sparkles size={16} className="text-amber-500" /> {t('nav_ai_picks', lang)}
          </Link>
          <Link to="/ai-assistant" onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 rounded-xl border border-amber-500/30">
            <span>🤖</span> {t('nav_ai_assistant', lang)}
          </Link>

          <div className="pt-2 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-2">
            {roleLinks.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 rounded-xl">
                <Icon size={16} className="text-[#112A26] dark:text-amber-400" /> {label}
              </Link>
            ))}
            <Link to="/my-bookings" onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 rounded-xl">
              <Ticket size={16} className="text-amber-500" /> {t('nav_my_bookings', lang)}
            </Link>
            <Link to="/wishlist" onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 rounded-xl">
              <Heart size={16} className="text-rose-500" /> {t('nav_wishlist', lang)} ({wishlistCount})
            </Link>
            {user ? (
              <button onClick={handleSignOut} className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer">
                <LogOut size={16} /> {t('nav_sign_out', lang)}
              </button>
            ) : (
              <Link to="/login" onClick={() => setIsMobileOpen(false)} className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-[#112A26] dark:text-amber-400">
                <LogIn size={16} /> Sign In
              </Link>
            )}
          </div>
        </div>
      )}

      {/* ───── Interactive Backdrop-Dismissible Profile Modal ───── */}
      {isProfileOpen && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center sm:items-start justify-center sm:justify-end p-4 sm:p-6 animate-fadeIn">
          
          {/* Outside Backdrop Click Dismiss */}
          <div className="absolute inset-0" onClick={() => setIsProfileOpen(false)} />

          {/* Profile Sheet Modal Card */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="User profile"
            className="relative w-full max-w-xs bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden z-10 space-y-4 p-5 sm:mt-14"
          >
            
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#112A26] text-amber-400 font-bold flex items-center justify-center text-sm border-2 border-amber-400/40">
                  {initial}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-gray-900 dark:text-white truncate">{displayName}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{user?.email}</div>
                </div>
              </div>

              <button
                onClick={() => setIsProfileOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors cursor-pointer"
                title="Close Profile"
                aria-label="Close profile"
                autoFocus
              >
                <X size={18} />
              </button>
            </div>

            {/* VIP Status Pill */}
            <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-2xl flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
              <span className="font-bold flex items-center gap-1">
                <Sparkles size={14} className="text-amber-500" /> VIP Gold Member
              </span>
              <span className="text-[10px] bg-amber-500 text-slate-950 font-extrabold px-2 py-0.5 rounded-full">
                Level 2
              </span>
            </div>

            {/* Quick Action Links */}
            <div className="space-y-1 text-xs font-semibold text-gray-700 dark:text-gray-200">
              {roleLinks.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Icon size={16} className="text-[#112A26] dark:text-amber-400" /> {label}
                </Link>
              ))}
              <Link
                to="/my-bookings"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Ticket size={16} className="text-amber-500" /> {t('nav_my_bookings', lang)}
                </span>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  Active
                </span>
              </Link>

              <Link
                to="/wishlist"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Heart size={16} className="text-rose-500" /> {t('nav_wishlist', lang)}
                </span>
                <span className="text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded-full font-bold">
                  {wishlistCount} Saved
                </span>
              </Link>
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 border-t border-gray-100 dark:border-slate-800 space-y-2">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 p-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-2xl transition-colors cursor-pointer"
              >
                <LogOut size={16} /> {t('nav_sign_out', lang)}
              </button>

              <button
                onClick={() => setIsProfileOpen(false)}
                className="w-full py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 text-xs font-bold rounded-2xl transition-colors cursor-pointer"
              >
                ← Back to Main View
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}
    </nav>
  );
}
