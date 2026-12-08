import { useCallback, useEffect, useState } from 'react';
import { Users, Building2, Wallet, CalendarCheck, Flag } from 'lucide-react';
import {
  ApiError, decideClaim, decideHotel, deleteReview, dismissReviewFlag, getAdminOverview, getCurrentUser, setUserActive,
  type AdminOverview,
} from '../services/api';
import { useToast } from '../components/Toast';
import { BarChart, ChartCard, HBarList, StatTile } from '../components/charts';

const bdt = (v: number) => (v >= 100000 ? `৳${(v / 100000).toFixed(1)}L` : `৳${Math.round(v).toLocaleString()}`);

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const me = getCurrentUser();

  const load = useCallback(() => {
    getAdminOverview()
      .then((d) => {
        setData(d);
        setError(false);
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key);
    try {
      await action();
      showToast(success, 'success');
      load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  if (error) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Couldn't load the admin panel. Please try again.</div>;
  }
  if (!data) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Loading platform overview…</div>;
  }

  const btn = 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-6">

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Admin</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Platform overview</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Monitor users, hotels, and platform health across Bangladesh</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatTile icon={<Users size={18} />} label="Registered users" value={data.stats.users.toLocaleString()} />
          <StatTile icon={<Building2 size={18} />} label="Bookable hotels" value={data.stats.hotels}
            hint={`+ ${data.stats.importedListings.toLocaleString()} imported listings`} />
          <StatTile icon={<Wallet size={18} />} label="GMV, last 30 days" value={bdt(data.stats.gmv30)} />
          <StatTile icon={<CalendarCheck size={18} />} label="Bookings, last 30 days" value={data.stats.bookings30} />
          <StatTile icon={<Flag size={18} />} label="Flagged reviews" value={data.stats.flaggedReviews} />
        </div>

        {/* Bookings and GMV have different scales, so they get separate charts (no dual axis) */}
        <div className="grid lg:grid-cols-3 gap-4">
          <ChartCard title="Bookings per month" subtitle="Last 6 months">
            <BarChart caption="Bookings per month" height={150} format={(v) => String(Math.round(v))}
              data={data.monthly.map((m) => ({ label: m.month, value: m.bookings }))} />
          </ChartCard>
          <ChartCard title="GMV per month" subtitle="Gross booking value, BDT">
            <BarChart caption="GMV per month" height={150} format={bdt}
              data={data.monthly.map((m) => ({ label: m.month, value: m.gmv }))} />
          </ChartCard>
          <ChartCard title="Bookings by destination">
            <HBarList caption="Bookings by destination" format={(v) => String(v)}
              data={data.bookingsByCity.map((c) => ({ label: c.city, value: c.count }))} />
          </ChartCard>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <ChartCard title={`Pending hotel approvals (${data.pendingHotels.length})`}>
            {data.pendingHotels.length === 0 ? (
              <p className="text-sm text-gray-500">Nothing waiting for approval.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.pendingHotels.map((h) => (
                  <li key={h.id} className="py-3 flex items-center gap-3">
                    <a href={`/hotel/${h.id}`} target="_blank" rel="noreferrer" className="shrink-0">
                      <img src={h.image} alt="" className="w-12 h-12 rounded-lg object-cover" />
                    </a>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-gray-900 dark:text-white truncate">{h.name}</div>
                      <div className="text-xs text-gray-500 truncate">{h.location} · by {h.owner ?? 'unknown'} · {h.submitted}</div>
                      <div className="text-[11px] text-gray-400">{h.rooms} room type(s) · {h.photos} photo(s){h.fromPrice ? ` · from ৳${h.fromPrice.toLocaleString()}` : ''}</div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button disabled={busy === `h${h.id}`} onClick={() => act(`h${h.id}`, () => decideHotel(h.id, 'approve'), `${h.name} is now live.`)}
                        className={`${btn} bg-[#112A26] text-amber-400`}>Approve</button>
                      <button disabled={busy === `h${h.id}`}
                        onClick={() => {
                          const note = window.prompt(`What should the owner of ${h.name} fix?`);
                          if (note?.trim()) act(`h${h.id}`, () => decideHotel(h.id, 'reject', note.trim()), 'Sent back to the owner with your note.');
                        }}
                        className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200`}>Reject</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mt-5 mb-2">Ownership claims ({data.pendingClaims.length})</h3>
            {data.pendingClaims.length === 0 ? (
              <p className="text-sm text-gray-500">No claims waiting.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.pendingClaims.map((c) => (
                  <li key={c.id} className="py-3 space-y-1.5">
                    <div className="text-sm"><span className="font-semibold text-gray-900 dark:text-white">{c.owner}</span> claims{' '}
                      <a href={`/hotel/${c.hotelId}`} target="_blank" rel="noreferrer" className="font-semibold underline">{c.hotelName}</a>, {c.city}</div>
                    {c.message && <p className="text-xs text-gray-500 dark:text-gray-400">“{c.message}”</p>}
                    <div className="flex gap-1.5">
                      <button disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => decideClaim(c.id, 'approve'), `${c.owner} now manages ${c.hotelName}.`)}
                        className={`${btn} bg-[#112A26] text-amber-400`}>Approve</button>
                      <button disabled={busy === `c${c.id}`} onClick={() => act(`c${c.id}`, () => decideClaim(c.id, 'reject'), 'Claim rejected.')}
                        className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200`}>Reject</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>

          <ChartCard title={`Flagged reviews (${data.flaggedReviews.length})`}>
            {data.flaggedReviews.length === 0 ? (
              <p className="text-sm text-gray-500">No flagged reviews.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.flaggedReviews.map((r) => (
                  <li key={r.id} className="py-3 space-y-2">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">Review on {r.hotel}</div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">“{r.comment}” — {r.author}</p>
                    <div className="flex gap-2">
                      <button disabled={busy === `r${r.id}`} className={`${btn} bg-rose-600 text-white`}
                        onClick={() => act(`r${r.id}`, () => deleteReview(r.id), 'Review removed.')}>Remove</button>
                      <button disabled={busy === `r${r.id}`} className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200`}
                        onClick={() => act(`r${r.id}`, () => dismissReviewFlag(r.id), 'Flag dismissed; review is visible again.')}>Dismiss</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>

        <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <h2 className="px-5 py-4 text-sm font-bold text-gray-900 dark:text-white">Recent users</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">User</th>
                  <th className="text-left font-semibold px-5 py-3">Role</th>
                  <th className="text-left font-semibold px-5 py-3">Joined</th>
                  <th className="text-left font-semibold px-5 py-3">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.recentUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <div className="font-semibold text-gray-900 dark:text-white">{u.name}</div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </td>
                    <td className="px-5 py-3 capitalize text-gray-600 dark:text-gray-300">{u.role === 'owner' ? 'Hotel owner' : u.role}</td>
                    <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{u.joined}</td>
                    <td className="px-5 py-3">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${u.isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'}`}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {u.id !== me?.id && (
                        <button
                          disabled={busy === `u${u.id}`}
                          onClick={() => {
                            if (u.isActive && !window.confirm(`Suspend ${u.email}? They won't be able to sign in.`)) return;
                            act(`u${u.id}`, () => setUserActive(u.id, !u.isActive), u.isActive ? `${u.email} suspended.` : `${u.email} reactivated.`);
                          }}
                          className={`${btn} border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200`}
                        >
                          {u.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
