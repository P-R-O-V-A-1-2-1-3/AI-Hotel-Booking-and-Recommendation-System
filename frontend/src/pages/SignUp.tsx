import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Phone, Lock, Eye, EyeOff, User, BedDouble, ArrowRight, Check } from 'lucide-react';
import { useToast } from '../components/Toast';
import { ApiError, register } from '../services/api';

export default function SignUp() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountType, setAccountType] = useState<'traveler' | 'owner'>('traveler');
  const [signupMethod, setSignupMethod] = useState<'email' | 'phone'>('email');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const passwordStrength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthLabels = ['', 'Weak', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-red-400', 'bg-yellow-400', 'bg-green-400'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupMethod === 'phone') {
      showToast('Phone sign-up is coming soon. Please register with your email.', 'info');
      setSignupMethod('email');
      return;
    }
    const [firstName, ...rest] = fullName.trim().split(/\s+/);
    setIsSubmitting(true);
    try {
      await register({ firstName, lastName: rest.join(' '), email: email.trim(), phone: phone.trim(), password, accountType });
      showToast(`Welcome to LuminaStay, ${firstName}!`, 'success');
      navigate(accountType === 'owner' ? '/owner/properties' : '/');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Cannot reach the server. Please make sure the backend is running.',
        'error',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel – Branding */}
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-[#112A26]">
        <img
          src="https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1200"
          alt="Hotel pool"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#112A26]/95 via-[#112A26]/80 to-[#0D221E]/95" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="bg-accent/20 p-2.5 rounded-xl">
              <BedDouble size={28} className="text-accent" />
            </div>
            <span className="text-2xl font-bold text-white">
              Lumina<span className="text-accent">Stay</span>
            </span>
          </Link>

          <div className="flex flex-col gap-8 max-w-md">
            <h2 className="text-4xl font-bold text-white leading-tight">
              Start your journey <br/>with smarter travel.
            </h2>

            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="bg-accent/20 p-1.5 rounded-lg mt-0.5 shrink-0">
                  <Check size={14} className="text-accent" />
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">AI-Powered Picks</div>
                  <div className="text-gray-400 text-xs">Get hotel recommendations tailored to your style</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-accent/20 p-1.5 rounded-lg mt-0.5 shrink-0">
                  <Check size={14} className="text-accent" />
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">Best Price Guarantee</div>
                  <div className="text-gray-400 text-xs">We match or beat any competitor's price</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-accent/20 p-1.5 rounded-lg mt-0.5 shrink-0">
                  <Check size={14} className="text-accent" />
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">bKash & Nagad</div>
                  <div className="text-gray-400 text-xs">Pay easily with mobile financial services</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-accent/20 p-1.5 rounded-lg mt-0.5 shrink-0">
                  <Check size={14} className="text-accent" />
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">Free Cancellation</div>
                  <div className="text-gray-400 text-xs">Flexible booking with no hidden fees</div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
              <div className="text-accent font-bold text-2xl">500+</div>
              <div className="text-gray-400 text-xs mt-1">Hotels</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
              <div className="text-accent font-bold text-2xl">50K+</div>
              <div className="text-gray-400 text-xs mt-1">Users</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
              <div className="text-accent font-bold text-2xl">4.8</div>
              <div className="text-gray-400 text-xs mt-1">Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel – Sign Up Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-blue-50 via-white to-pink-50 dark:from-dark-bg dark:via-dark-bg dark:to-dark-bg">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-10 justify-center">
            <div className="bg-primary text-accent p-2 rounded-lg">
              <BedDouble size={24} />
            </div>
            <span className="text-xl font-bold text-primary dark:text-white">
              Lumina<span className="text-accent">Stay</span>
            </span>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Create your account</h1>
            <p className="text-gray-500 dark:text-gray-400">Join LuminaStay and start exploring smarter stays</p>
          </div>

          {/* Method Toggle */}
          <div className="bg-gray-100 dark:bg-gray-800 rounded-xl p-1 flex mb-8">
            <button
              onClick={() => setSignupMethod('email')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                signupMethod === 'email'
                  ? 'bg-white dark:bg-dark-card text-primary dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
              }`}
            >
              <Mail size={16} /> Email
            </button>
            <button
              onClick={() => setSignupMethod('phone')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                signupMethod === 'phone'
                  ? 'bg-white dark:bg-dark-card text-primary dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
              }`}
            >
              <Phone size={16} /> Phone
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Account type */}
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
              {([['traveler', 'I want to book stays'], ['owner', 'I own a hotel']] as const).map(([value, text]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={accountType === value}
                  onClick={() => setAccountType(value)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${accountType === value
                    ? 'bg-[#112A26] text-amber-400 border-[#112A26]'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}
                >
                  {text}
                </button>
              ))}
            </div>
            {accountType === 'owner' && (
              <p className="-mt-2 text-xs text-gray-500 dark:text-gray-400">
                After signing up you can list your hotel, add rooms, prices and photos, or claim your existing listing.
                Listings go live after a quick admin review.
              </p>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Full name
              </label>
              <div className="relative">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-11 pr-4 py-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-primary dark:focus:border-accent focus:ring-2 focus:ring-primary/10 dark:focus:ring-accent/10 transition-all"
                  required
                />
              </div>
            </div>

            {/* Email / Phone */}
            {signupMethod === 'email' ? (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Email address
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-4 py-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-primary dark:focus:border-accent focus:ring-2 focus:ring-primary/10 dark:focus:ring-accent/10 transition-all"
                    required
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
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
                    className="w-full pl-[5.5rem] pr-4 py-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-primary dark:focus:border-accent focus:ring-2 focus:ring-primary/10 dark:focus:ring-accent/10 transition-all"
                    required
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full pl-11 pr-12 py-3 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 rounded-xl text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-primary dark:focus:border-accent focus:ring-2 focus:ring-primary/10 dark:focus:ring-accent/10 transition-all"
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
              {/* Password strength indicator */}
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 flex gap-1">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          level <= passwordStrength ? strengthColors[passwordStrength] : 'bg-gray-200 dark:bg-gray-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs font-medium ${
                    passwordStrength === 1 ? 'text-red-500' : passwordStrength === 2 ? 'text-yellow-500' : 'text-green-500'
                  }`}>
                    {strengthLabels[passwordStrength]}
                  </span>
                </div>
              )}
            </div>

            {/* Terms */}
            <div className="flex items-start gap-2">
              <input type="checkbox" id="terms" className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer accent-[#112A26] mt-0.5" required />
              <label htmlFor="terms" className="text-sm text-gray-600 dark:text-gray-400 cursor-pointer leading-relaxed">
                I agree to the <span className="text-primary dark:text-accent font-semibold hover:underline cursor-pointer">Terms of Service</span> and{' '}
                <span className="text-primary dark:text-accent font-semibold hover:underline cursor-pointer">Privacy Policy</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#112A26] hover:bg-[#0D221E] text-white py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#112A26]/20 flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-wait"
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200 dark:border-gray-700" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-gradient-to-br from-blue-50 via-white to-pink-50 dark:from-dark-bg dark:via-dark-bg dark:to-dark-bg px-4 text-xs text-gray-500 font-medium">
                or sign up with
              </span>
            </div>
          </div>

          {/* Social Buttons */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <button className="flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark-card py-3 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google
            </button>
            <button className="flex items-center justify-center gap-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark-card py-3 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </button>
          </div>

          {/* Login link */}
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-primary dark:text-accent font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
