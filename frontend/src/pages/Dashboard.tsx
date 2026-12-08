import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Wallet, Heart, Star, Search, Calendar, Users, BedDouble, Sparkles, Save } from 'lucide-react';
import {
  ApiError, formatPrice, getCurrency, getCurrentUser, getDisplayName, getMyDashboard, getPicks, updateProfile,
  type AuthUser, type Booking, type HotelPick, type MyDashboard,
} from '../services/api';
import { useToast } from '../components/Toast';
import { StatTile } from '../components/charts';

const STATUS_STYLES: Record<Booking['status'], string> = {
  Confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  Completed: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  Canceled: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

const formatDates = (b: Booking) => {
  const fmt = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${fmt(b.checkIn)} – ${fmt(b.checkOut)}`;
};

function BookingAction({ booking }: { booking: Booking }) {
  if (booking.status === 'Completed') {
    return <Link to={`/hotel/${booking.hotelId}#reviews-section`} className="font-semibold text-[#112A26] dark:text-amber-400 hover:underline">Leave review</Link>;
  }
  if (booking.status === 'Canceled') {
    return <Link to={`/hotel/${booking.hotelId}`} className="font-semibold text-[#112A26] dark:text-amber-400 hover:underline">Rebook</Link>;
  }
  return <Link to={`/booking-success?ref=${booking.bookingRef}`} className="font-semibold text-[#112A26] dark:text-amber-400 hover:underline">View voucher</Link>;
}

function ProfileForm({ user, onSaved }: { user: AuthUser; onSaved: (u: AuthUser) => void }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    firstName: user.firstName, lastName: user.lastName, phone: user.phone, preferredLanguage: user.preferredLanguage,
  });
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await updateProfile(form));
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save your profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26] dark:focus:ring-amber-400';

  return (
    <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
        <span>First name</span>
        <input className={input} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
      </label>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
        <span>Last name</span>
        <input className={input} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
      </label>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
        <span>Phone</span>
        <input className={input} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </label>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
        <span>Preferred language</span>
        <select className={input} value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as AuthUser['preferredLanguage'] })}>
          <option value="EN">English</option>
          <option value="BN">বাংলা (Bangla)</option>
        </select>
      </label>
      <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-gray-500 dark:text-gray-400">Email: <span className="font-semibold text-gray-700 dark:text-gray-200">{user.email}</span></span>
        <button disabled={saving} className="inline-flex items-center gap-2 bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-60 cursor-pointer">
          <Save size={14} /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  const [user, setUser] = useState(getCurrentUser);
  const [data, setData] = useState<MyDashboard | null>(null);
  const [picks, setPicks] = useState<HotelPick[]>([]);
  const [error, setError] = useState(false);
  const [, setCurr] = useState(getCurrency());

  useEffect(() => {
    let cancelled = false;
    getMyDashboard().then((d) => !cancelled && setData(d)).catch(() => !cancelled && setError(true));
    getPicks().then((p) => !cancelled && setPicks(p.picks.slice(0, 3))).catch(() => {});
    const onStorage = () => setCurr(getCurrency());
    window.addEventListener('storage', onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (!user) return null;
  const upcoming = data?.upcoming;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-8">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Welcome back, {user.firstName || getDisplayName(user)} 👋</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Here's what's happening with your trips</p>
          </div>
          <Link to="/hotels" className="inline-flex items-center gap-2 bg-[#112A26] hover:bg-[#0D221E] text-amber-400 px-5 py-2.5 rounded-xl text-sm font-bold w-fit">
            <Search size={16} /> Book a new stay
          </Link>
        </div>

        {error && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-gray-200 dark:border-slate-800 text-sm text-gray-500">
            Couldn't load your dashboard. Please make sure the server is running.
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile icon={<Briefcase size={18} />} label="Total trips" value={data ? data.stats.trips : '–'} />
          <StatTile icon={<Wallet size={18} />} label="Saved with AI deals" value={data ? formatPrice(data.stats.savedWithDeals) : '–'} />
          <StatTile icon={<Heart size={18} />} label="Wishlisted hotels" value={data ? data.stats.wishlisted : '–'} />
          <StatTile icon={<Star size={18} />} label="Reviews written" value={data ? data.stats.reviewsWritten : '–'} />
        </div>

        {/* Upcoming trip */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Upcoming trip</h2>
          {upcoming ? (
            <div className="bg-[#112A26] text-white rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row gap-5 md:items-center">
              <img src={upcoming.hotelImage} alt={upcoming.hotelName} className="w-full md:w-48 h-40 md:h-32 object-cover rounded-2xl shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <span className="inline-block text-[11px] font-bold bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full">{upcoming.status}</span>
                <h3 className="text-xl font-bold">{upcoming.hotelName}</h3>
                <p className="text-sm text-slate-300">{upcoming.location}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-200">
                  <span className="flex items-center gap-1.5"><Calendar size={14} /> {formatDates(upcoming)}</span>
                  <span className="flex items-center gap-1.5"><Users size={14} /> {upcoming.guests}</span>
                  <span className="flex items-center gap-1.5"><BedDouble size={14} /> {upcoming.roomType}</span>
                </div>
              </div>
              <div className="flex md:flex-col gap-2 shrink-0">
                <Link to={`/booking-success?ref=${upcoming.bookingRef}`} className="bg-white text-[#112A26] px-4 py-2 rounded-xl text-sm font-bold text-center">View E-Ticket</Link>
                <Link to="/my-bookings" className="text-amber-400 px-4 py-2 rounded-xl text-sm font-semibold text-center hover:bg-white/10">Manage booking</Link>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-dashed border-gray-300 dark:border-slate-700 text-sm text-gray-500 dark:text-gray-400">
              {data ? 'No upcoming trips yet. ' : 'Loading… '}
              {data && <Link to="/ai-assistant" className="font-semibold text-[#112A26] dark:text-amber-400">Ask the AI assistant to plan one →</Link>}
            </div>
          )}
        </section>

        {/* Recent bookings */}
        <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recent bookings</h2>
            <Link to="/my-bookings" className="text-sm font-semibold text-[#112A26] dark:text-amber-400">View all</Link>
          </div>
          {data && data.recentBookings.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-gray-500">You haven't booked anything yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="text-left font-semibold px-5 py-3">Hotel</th>
                    <th className="text-left font-semibold px-5 py-3">Dates</th>
                    <th className="text-right font-semibold px-5 py-3">Amount</th>
                    <th className="text-left font-semibold px-5 py-3">Status</th>
                    <th className="text-left font-semibold px-5 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {data?.recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img src={b.hotelImage} alt="" className="w-10 h-10 rounded-lg object-cover" />
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white">{b.hotelName}</div>
                            <div className="text-xs text-gray-500">{b.location}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{formatDates(b)}</td>
                      <td className="px-5 py-3 text-right font-semibold text-gray-900 dark:text-white tabular-nums">৳{b.totalPrice.toLocaleString()}</td>
                      <td className="px-5 py-3">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_STYLES[b.status]}`}>{b.status}</span>
                      </td>
                      <td className="px-5 py-3 text-sm"><BookingAction booking={b} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recommended */}
        {picks.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Sparkles size={18} className="text-amber-500" /> Recommended for you
              </h2>
              <Link to="/ai-picks" className="text-sm font-semibold text-[#112A26] dark:text-amber-400">View all</Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {picks.map((p) => (
                <Link key={p.id} to={`/hotel/${p.id}`} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative h-36">
                    <img src={p.image} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 bg-[#112A26]/90 text-amber-400 text-[11px] font-bold px-2 py-0.5 rounded-full">{p.match}% Match</span>
                  </div>
                  <div className="p-4">
                    <div className="font-bold text-gray-900 dark:text-white">{p.name}</div>
                    <div className="text-xs text-gray-500">{p.city}</div>
                    <div className="mt-2 font-bold text-gray-900 dark:text-white">{formatPrice(p.priceNum)}<span className="text-xs font-normal text-gray-400">/night</span></div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Profile settings */}
        <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Profile settings</h2>
          <ProfileForm user={user} onSaved={setUser} />
        </section>
      </div>
    </div>
  );
}
