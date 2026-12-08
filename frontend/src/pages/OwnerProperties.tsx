import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Building2, CheckCircle2, Circle } from 'lucide-react';
import {
  ApiError, claimHotel, getHotelById, listMyClaims, listMyHotels, searchClaimableHotels,
  type ApprovalStatus, type HotelClaimInfo, type OwnerHotel,
} from '../services/api';
import { useToast } from '../components/Toast';

const STATUS_BADGE: Record<ApprovalStatus, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300' },
  pending: { label: 'Pending review', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300' },
  approved: { label: 'Live', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
  rejected: { label: 'Changes requested', cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' },
};

const CLAIM_BADGE: Record<HotelClaimInfo['status'], string> = {
  pending: 'Waiting for admin', approved: 'Approved', rejected: 'Not approved',
};

type Claimable = { id: string; name: string; city: string; location: string };

export default function OwnerProperties() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [hotels, setHotels] = useState<OwnerHotel[] | null>(null);
  const [claims, setClaims] = useState<HotelClaimInfo[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Claimable[]>([]);
  const [claiming, setClaiming] = useState<Claimable | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    listMyHotels().then(setHotels).catch(() => setHotels([]));
    listMyClaims().then(setClaims).catch(() => setClaims([]));
  }, []);

  useEffect(() => {
    load();
    // Arriving from a hotel page's "Claim it" link pre-selects that listing
    const claimId = searchParams.get('claim');
    if (claimId) {
      getHotelById(claimId)
        .then((h) => { if (h?.isClaimable) setClaiming({ id: h.id, name: h.name, city: h.city, location: h.location }); })
        .catch(() => {});
    }
  }, [load, searchParams]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    try {
      setResults(await searchClaimableHotels(query.trim()));
    } catch {
      showToast('Search failed. Please try again.', 'error');
    }
  };

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claiming) return;
    try {
      await claimHotel(claiming.id, message.trim());
      showToast(`Claim sent for ${claiming.name}. An admin will review it.`, 'success');
      setClaiming(null);
      setMessage('');
      load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not send the claim.', 'error');
    }
  };

  const field = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26] dark:focus:ring-amber-400';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Partner portal</span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">My properties</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">List your hotel, add rooms and photos, and submit it for review.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/owner" className="px-4 py-2.5 rounded-xl text-sm font-bold border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200">Performance</Link>
            <Link to="/owner/properties/new" className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-4 py-2.5 rounded-xl text-sm font-bold">
              <Plus size={16} /> List a new hotel
            </Link>
          </div>
        </div>

        {/* Properties */}
        {hotels === null ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : hotels.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-dashed border-gray-300 dark:border-slate-700 space-y-2">
            <Building2 className="mx-auto text-gray-400" size={30} />
            <p className="font-semibold text-gray-900 dark:text-white">No properties yet</p>
            <p className="text-sm text-gray-500">List a new hotel, or find your hotel below if it's already on the map and claim it.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {hotels.map((h) => {
              const done = Object.values(h.checklist).filter(Boolean).length;
              return (
                <div key={h.id} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                  <img src={h.photos[0]?.url ?? '/hotel-placeholder.svg'} alt="" className="h-36 w-full object-cover" />
                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 dark:text-white truncate">{h.name}</div>
                        <div className="text-xs text-gray-500 truncate">{h.location}</div>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${STATUS_BADGE[h.approvalStatus].cls}`}>
                        {STATUS_BADGE[h.approvalStatus].label}
                      </span>
                    </div>
                    {h.approvalStatus === 'rejected' && h.reviewNote && (
                      <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 rounded-lg p-2">Admin: {h.reviewNote}</p>
                    )}
                    {h.approvalStatus !== 'approved' && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500">
                        {Object.entries(h.checklist).map(([k, ok]) => (
                          <span key={k} className="flex items-center gap-1">
                            {ok ? <CheckCircle2 size={12} className="text-emerald-500" /> : <Circle size={12} />} {k}
                          </span>
                        ))}
                        <span className="font-semibold">{done}/4 ready</span>
                      </div>
                    )}
                    <div className="mt-auto flex gap-2 pt-2">
                      <Link to={`/owner/properties/${h.id}`} className="flex-1 text-center bg-[#112A26] text-amber-400 py-2 rounded-xl text-xs font-bold">
                        {h.approvalStatus === 'approved' ? 'Manage' : 'Continue setup'}
                      </Link>
                      {h.isActive && <Link to={`/hotel/${h.id}`} className="px-3 py-2 rounded-xl text-xs font-bold border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200">View</Link>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Claim an imported listing */}
        <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Is your hotel already listed?</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              We show ~1,000 hotels from OpenStreetMap. Find yours and claim it to add rooms, prices and photos.
            </p>
          </div>
          {claiming ? (
            <form onSubmit={submitClaim} className="space-y-3">
              <div className="text-sm text-gray-700 dark:text-gray-200">Claiming <span className="font-bold">{claiming.name}</span>, {claiming.location}</div>
              <textarea className={`${field} min-h-20`} value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we verify you run this hotel? e.g. your role, the hotel's phone number or trade licence number" required />
              <div className="flex gap-2">
                <button className="bg-[#112A26] text-amber-400 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">Send claim</button>
                <button type="button" onClick={() => setClaiming(null)} className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 cursor-pointer">Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <form onSubmit={search} className="flex gap-2">
                <input className={field} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Hotel name or city" aria-label="Search listings" />
                <button className="inline-flex items-center gap-1.5 bg-[#112A26] text-amber-400 px-4 rounded-xl text-xs font-bold cursor-pointer"><Search size={14} /> Search</button>
              </form>
              {results.length > 0 && (
                <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                  {results.map((r) => (
                    <li key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-900 dark:text-white truncate">{r.name}</div>
                        <div className="text-xs text-gray-500 truncate">{r.location}</div>
                      </div>
                      <button onClick={() => setClaiming(r)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 cursor-pointer">Claim</button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {claims.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Your claims</h3>
              <ul className="space-y-1.5 text-sm">
                {claims.map((c) => (
                  <li key={c.id} className="flex justify-between gap-2">
                    <span className="text-gray-700 dark:text-gray-200 truncate">{c.hotelName}, {c.city}</span>
                    <span className="text-xs font-semibold text-gray-500 shrink-0">{CLAIM_BADGE[c.status]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
