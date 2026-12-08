import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Phone, Lock, Eye, EyeOff, BedDouble, Sparkles, ArrowRight, Key } from 'lucide-react';
import { useToast } from '../components/Toast';
import { ApiError, getDisplayName, login } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('nadia@example.com');
  const [phone, setPhone] = useState('01712345678');
  const [password, setPassword] = useState('password123');

  const fillDemoAccount = () => {
    setLoginMethod('email');
    setEmail('nadia@example.com');
    setPassword('password123');
    showToast('Demo credentials auto-filled!', 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginMethod === 'phone') {
      showToast('Phone sign-in is coming soon. Please sign in with your email.', 'info');
      setLoginMethod('email');
      return;
    }
    setIsSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${getDisplayName(user)}!`, 'success');
      // Only follow in-app redirects
      const next = searchParams.get('next');
      navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (err) {
      const message = err instanceof ApiError
        ? (err.status === 401 ? 'Incorrect email or password.' : err.message)
        : 'Cannot reach the server. Please make sure the backend is running.';
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel – Branding */}
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-[#112A26]">
        {/* Background image overlay */}
        <img
          src="https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1200"
          alt="Hotel"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#112A26]/95 via-[#112A26]/80 to-[#0D221E]/95" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="bg-amber-400/20 p-2.5 rounded-xl border border-amber-400/30">
              <BedDouble size={28} className="text-amber-400" />
            </div>
            <span className="text-2xl font-bold text-white">
              Lumina<span className="text-amber-400">Stay</span>
            </span>
          </Link>

          {/* Center content */}
          <div className="flex flex-col gap-8 max-w-md">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/10 rounded-full px-4 py-2 w-fit">
              <Sparkles size={16} className="text-amber-400" />
              <span className="text-white/90 text-sm font-medium">AI-powered recommendations</span>
            </div>

            <h2 className="text-4xl font-bold text-white leading-tight">
              Your perfect stay <br/>
              is just a click away.
            </h2>

            <p className="text-gray-300 text-base leading-relaxed">
              Join 50,000+ travelers who trust LuminaStay for smart,
              personalized hotel recommendations across Bangladesh.
            </p>

            {/* Social proof */}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex -space-x-3">
                <div className="w-10 h-10 rounded-full bg-amber-400/30 border-2 border-[#112A26] flex items-center justify-center text-amber-300 font-bold text-xs">N</div>
                <div className="w-10 h-10 rounded-full bg-teal-400/30 border-2 border-[#112A26] flex items-center justify-center text-teal-300 font-bold text-xs">A</div>
                <div className="w-10 h-10 rounded-full bg-pink-400/30 border-2 border-[#112A26] flex items-center justify-center text-pink-300 font-bold text-xs">R</div>
              </div>
              <div>
                <div className="text-white font-semibold text-sm">50,000+ travelers</div>
                <div className="text-gray-400 text-xs">Trusted across Bangladesh</div>
              </div>
            </div>
          </div>

          {/* Bottom quote */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <p className="text-gray-300 text-sm italic leading-relaxed">
              "LuminaStay's AI picked the perfect beachfront resort in Cox's Bazar for us.
              Saved hours of searching!"
            </p>
            <div className="flex items-center gap-3 mt-4">
              <div className="w-9 h-9 rounded-full bg-amber-400/20 flex items-center justify-center text-amber-400 font-bold text-sm">T</div>
              <div>
                <div className="text-white text-sm font-medium">Tasnim Rahman</div>
                <div className="text-gray-400 text-xs">Verified Guest</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel – Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-blue-50 via-white to-pink-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-10 justify-center">
            <div className="bg-[#112A26] text-amber-400 p-2 rounded-lg">
              <BedDouble size={24} />
            </div>
            <span className="text-xl font-bold text-[#112A26] dark:text-white">
              Lumina<span className="text-amber-500">Stay</span>
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Welcome back</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Sign in to continue to your LuminaStay account</p>
          </div>

          {/* Preset Demo Banner */}
          <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Key size={20} className="text-amber-500 shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-gray-900 dark:text-white block">Demo Traveler Credentials</span>
                <span className="text-gray-500 dark:text-gray-400">nadia@example.com / password123</span>
              </div>
            </div>
            <button
              type="button"
              onClick={fillDemoAccount}
              className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-400/20 shrink-0 cursor-pointer"
            >
              Fill Demo
            </button>
          </div>

          {/* Method Toggle */}
          <div className="bg-gray-100 dark:bg-slate-800 rounded-xl p-1 flex mb-6">
            <button
              type="button"
              onClick={() => setLoginMethod('email')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                loginMethod === 'email'
                  ? 'bg-white dark:bg-slate-900 text-[#112A26] dark:text-amber-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
              }`}
            >
              <Mail size={15} /> Email
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('phone')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                loginMethod === 'phone'
                  ? 'bg-white dark:bg-slate-900 text-[#112A26] dark:text-amber-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
              }`}
            >
              <Phone size={15} /> Phone
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Email / Phone Field */}
            {loginMethod === 'email' ? (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Email address
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#112A26] transition-all"
                    required
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Phone number
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-gray-500 text-sm font-medium">
                    <span>🇧🇩</span> +880
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="1XXXXXXXXX"
                    className="w-full pl-[5.5rem] pr-4 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#112A26] transition-all"
                    required
                  />
                </div>
              </div>
            )}

            {/* Password Field */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Password
                </label>
                <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold cursor-pointer hover:underline">
                  Forgot password?
                </span>
              </div>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-12 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#112A26] transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2">
              <input type="checkbox" id="remember" defaultChecked className="w-4 h-4 rounded border-gray-300 text-[#112A26] focus:ring-[#112A26] cursor-pointer accent-[#112A26]" />
              <label htmlFor="remember" className="text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                Remember me for 30 days
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#112A26] hover:bg-[#0D221E] text-amber-400 py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#112A26]/20 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {isSubmitting ? 'Signing in…' : 'Sign In'}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          {/* Sign up link */}
          <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-[#112A26] dark:text-amber-400 font-bold hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
