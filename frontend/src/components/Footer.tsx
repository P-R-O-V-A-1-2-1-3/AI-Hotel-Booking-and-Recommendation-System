import { BedDouble, Sparkles, PhoneCall, Mail, ShieldCheck, Heart, MapPin, Send, Lock, Globe, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useToast } from './Toast';
import { getLanguage, setLanguage, t, type LanguageCode } from '../services/language';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [lang, setLangState] = useState<LanguageCode>(getLanguage());
  const { showToast } = useToast();

  useEffect(() => {
    const handleStorage = () => setLangState(getLanguage());
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleLanguage = () => {
    const next: LanguageCode = lang === 'EN' ? 'BN' : 'EN';
    setLanguage(next);
    setLangState(next);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    showToast('Subscribed! Check your inbox for your 15% discount voucher 🎉', 'success');
    setEmail('');
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80 pt-16 pb-12 transition-colors relative overflow-hidden">
      
      {/* Subtle Background Glow Accent */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-emerald-500/5 blur-3xl pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 relative z-10">
        
        {/* 1. Industry-Grade AI Newsletter Subscription Card */}
        <div className="bg-gradient-to-r from-slate-900 via-[#112A26]/80 to-slate-900 p-8 md:p-10 rounded-3xl border border-emerald-500/20 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden">
          
          <div className="space-y-2 max-w-xl text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-amber-400/10 text-amber-400 text-xs font-bold px-3 py-1 rounded-full border border-amber-400/20">
              <Sparkles size={13} className="animate-pulse" /> LuminaStay VIP Travel Club
            </div>
            <h3 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Get Secret AI Hotel Deals & 15% Off 💌
            </h3>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
              Subscribe to receive instant price drops, personalized Bangladesh itineraries, and member-only weekend coupons.
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3 shrink-0">
            <div className="relative flex-1 sm:w-80">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your personal email"
                className="w-full pl-11 pr-4 py-3.5 bg-slate-950/80 border border-slate-700/80 rounded-2xl text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
              />
            </div>
            <button
              type="submit"
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-6 py-3.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-400/20 cursor-pointer"
            >
              <span>Subscribe</span>
              <Send size={15} />
            </button>
          </form>

        </div>

        {/* 2. Top Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800/80">
          
          {/* Brand & AI Infrastructure Column */}
          <div className="lg:col-span-2 space-y-5">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="bg-[#112A26] text-amber-400 p-2.5 rounded-2xl border border-amber-400/30 group-hover:scale-105 transition-transform shadow-md">
                <BedDouble size={24} />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">
                Lumina<span className="text-amber-400">Stay</span>
              </span>
            </Link>

            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              {t('footer_tagline', lang)}
            </p>
            
            {/* Language & Regulatory Badges */}
            <div className="space-y-2.5 pt-1">
              <button
                onClick={toggleLanguage}
                className="inline-flex items-center gap-2 bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 text-xs px-4 py-2 rounded-xl border border-amber-400/30 font-bold transition-colors cursor-pointer"
              >
                <Globe size={14} />
                <span>{lang === 'EN' ? '🇧🇩 ভাষা: বাংলা (BN)' : '🇺🇸 Language: English (EN)'}</span>
              </button>
              
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <CheckCircle2 size={13} className="text-emerald-400" />
                <span>Civil Aviation & Tourism BD Registered (#849201)</span>
              </div>
            </div>
          </div>

          {/* Top Bangladesh Destinations */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-xs tracking-wider uppercase flex items-center gap-1.5">
              <MapPin size={14} className="text-amber-400" /> Top Destinations
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/hotels?city=Cox's%20Bazar" className="hover:text-amber-400 transition-colors">Cox's Bazar Sea Beach</Link></li>
              <li><Link to="/hotels?city=Sylhet" className="hover:text-amber-400 transition-colors">Sylhet Tea Estates</Link></li>
              <li><Link to="/hotels?city=Sajek%20Valley" className="hover:text-amber-400 transition-colors">Sajek Valley Cloud Peaks</Link></li>
              <li><Link to="/hotels?city=Bandarban" className="hover:text-amber-400 transition-colors">Bandarban Hill Tracts</Link></li>
              <li><Link to="/hotels?city=Sreemangal" className="hover:text-amber-400 transition-colors">Sreemangal Rainforest</Link></li>
              <li><Link to="/hotels?city=Dhaka" className="hover:text-amber-400 transition-colors">Dhaka Business Hubs</Link></li>
            </ul>
          </div>

          {/* Quick Links & Services */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-xs tracking-wider uppercase flex items-center gap-1.5">
              <Globe size={14} className="text-amber-400" /> Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/ai-picks" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><Sparkles size={13} className="text-amber-400"/> AI Top Picks</Link></li>
              <li><Link to="/ai-assistant" className="hover:text-amber-400 transition-colors">AI Travel Chat Assistant</Link></li>
              <li><Link to="/my-bookings" className="hover:text-amber-400 transition-colors">My Bookings & PDF Vouchers</Link></li>
              <li><Link to="/wishlist" className="hover:text-amber-400 transition-colors">Saved Wishlist</Link></li>
              <li><Link to="/owner" className="hover:text-amber-400 transition-colors">Hotel Partner Portal</Link></li>
            </ul>
          </div>

          {/* Concierge Support */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-xs tracking-wider uppercase flex items-center gap-1.5">
              <PhoneCall size={14} className="text-amber-400" /> Concierge Support
            </h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div className="flex items-center gap-2.5">
                <PhoneCall size={15} className="text-amber-400 shrink-0" />
                <span className="font-mono text-slate-200">+880 9612-345678 (24/7)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail size={15} className="text-amber-400 shrink-0" />
                <span>support@luminastay.com</span>
              </div>
              
              {/* Guarantee Pill */}
              <div className="flex items-center gap-2 text-[11px] text-emerald-400 bg-emerald-950/60 p-3 rounded-xl border border-emerald-800/50 mt-2">
                <ShieldCheck size={18} className="shrink-0 text-emerald-400" />
                <span>Instant confirmation & 100% refund guarantee</span>
              </div>
            </div>
          </div>

        </div>

        {/* 3. Industry Payment Gateways & SSL Security Bar */}
        <div className="flex flex-col lg:flex-row justify-between items-center gap-6 text-xs text-slate-400">
          
          {/* MFS & Card Badges */}
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <span className="font-bold text-slate-300 text-[11px] uppercase tracking-wider mr-1">Supported Gateways:</span>
            
            {/* bKash */}
            <span className="px-3 py-1 bg-[#E2136E]/20 text-[#E2136E] border border-[#E2136E]/40 rounded-lg font-black text-xs shadow-sm flex items-center gap-1">
              bKash
            </span>
            
            {/* Nagad */}
            <span className="px-3 py-1 bg-[#F7921E]/20 text-[#F7921E] border border-[#F7921E]/40 rounded-lg font-black text-xs shadow-sm flex items-center gap-1">
              Nagad
            </span>

            {/* Rocket */}
            <span className="px-3 py-1 bg-[#8C3494]/20 text-[#C65DCE] border border-[#8C3494]/40 rounded-lg font-black text-xs shadow-sm">
              Rocket
            </span>

            {/* Upay */}
            <span className="px-3 py-1 bg-emerald-950 text-emerald-400 border border-emerald-800/40 rounded-lg font-bold text-xs">
              Upay
            </span>

            {/* VISA */}
            <span className="px-3 py-1 bg-blue-950 text-blue-400 border border-blue-800/40 rounded-lg font-bold text-xs tracking-wider">
              VISA
            </span>

            {/* MasterCard */}
            <span className="px-3 py-1 bg-rose-950 text-rose-400 border border-rose-800/40 rounded-lg font-bold text-xs">
              MasterCard
            </span>
          </div>

          {/* SSL Security Tag */}
          <div className="flex items-center gap-2 text-slate-400 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
            <Lock size={13} className="text-amber-400" />
            <span className="text-[11px] font-medium">SSL 256-Bit Banking Encrypted</span>
          </div>

        </div>

        {/* 4. Bottom Footer Legal Bar */}
        <div className="pt-8 border-t border-slate-800/80 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          
          <div className="flex items-center gap-4 flex-wrap text-[11px]">
            <span>
              © {new Date().getFullYear()} LuminaStay Bangladesh Inc. All rights reserved. Hotel listing data ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-amber-400">OpenStreetMap contributors</a>.
            </span>
          </div>

          <div className="flex items-center gap-6 text-[11px]">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">Security Compliance</span>
            <div className="flex items-center gap-1 text-slate-400 pl-2">
              Made with <Heart size={12} className="text-rose-500 fill-current" /> for travelers
            </div>
          </div>

        </div>

      </div>
    </footer>
  );
}

