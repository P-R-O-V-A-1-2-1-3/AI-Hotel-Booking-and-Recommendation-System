import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, BedDouble, CalendarCheck, Star, Building2, Save, AlertTriangle } from 'lucide-react';
import { ApiError, getOwnerOverview, updateOwnerRoom, type OwnerOverview, type OwnerRoom } from '../services/api';
import { useToast } from '../components/Toast';
import { BarChart, ChartCard, HBarList, StatTile } from '../components/charts';

const bdt = (v: number) => `৳${Math.round(v).toLocaleString()}`;
const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function RoomRow({ room, onSaved }: { room: OwnerRoom; onSaved: (r: OwnerRoom) => void }) {
  const { showToast } = useToast();
  const [price, setPrice] = useState(String(room.pricePerNight));
  const [original, setOriginal] = useState(room.originalPrice ? String(room.originalPrice) : '');
  const [units, setUnits] = useState(String(room.totalUnits));
  const [saving, setSaving] = useState(false);
  const dirty = price !== String(room.pricePerNight) || original !== (room.originalPrice ? String(room.originalPrice) : '')
    || units !== String(room.totalUnits);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateOwnerRoom(room.id, {
        pricePerNight: Number(price), originalPrice: original ? Number(original) : null, totalUnits: Number(units),
      });
      onSaved(updated);
      showToast(`${room.name} updated.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save the room.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-28 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm text-right tabular-nums text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26] dark:focus:ring-amber-400';

  return (
    <tr>
      <td className="px-5 py-3">
        <div className="font-semibold text-gray-900 dark:text-white">{room.name}</div>
        <div className="text-xs text-gray-500">Sleeps {room.capacity}</div>
      </td>
      <td className="px-5 py-3"><input aria-label={`${room.name} price per night`} className={input} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></td>
      <td className="px-5 py-3"><input aria-label={`${room.name} original price`} className={input} inputMode="numeric" placeholder="—" value={original} onChange={(e) => setOriginal(e.target.value)} /></td>
      <td className="px-5 py-3"><input aria-label={`${room.name} rooms available`} className={`${input} w-20`} inputMode="numeric" value={units} onChange={(e) => setUnits(e.target.value)} /></td>
      <td className="px-5 py-3 text-right">
        <button
          onClick={save}
          disabled={!dirty || saving}
          className="inline-flex items-center gap-1.5 bg-[#112A26] text-amber-400 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          <Save size={13} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </td>
    </tr>
  );
}

export default function OwnerDashboard() {
  const [hotelId, setHotelId] = useState<string | undefined>();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<OwnerOverview | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    getOwnerOverview(hotelId, days)
      .then((d) => {
        setData(d);
        setError(false);
      })
      .catch(() => setError(true));
  }, [hotelId, days]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Couldn't load the partner portal. Please try again.</div>;
  }
  if (!data) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Loading your property…</div>;
  }
  if (!data.hotel || !data.stats) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-200 dark:border-slate-800 max-w-md space-y-3">
          <Building2 size={32} className="mx-auto text-gray-400" />
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">No properties yet</h1>
          <p className="text-sm text-gray-500">List your hotel or claim your existing listing to start getting bookings.</p>
          <Link to="/owner/properties" className="inline-flex bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">Go to My properties</Link>
        </div>
      </div>
    );
  }

  const { hotel, stats } = data;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-6">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Partner portal</span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{hotel.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Here's how your property is performing</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.hotels.length > 1 && (
              <select
                aria-label="Property"
                value={hotel.id}
                onChange={(e) => setHotelId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-gray-900 dark:text-white"
              >
                {data.hotels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            )}
            <select
              aria-label="Time range"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-gray-900 dark:text-white"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <Link to="/owner/properties" className="px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-gray-900 dark:text-white">My properties</Link>
            <Link to={`/hotel/${hotel.id}`} className="px-3 py-2 rounded-xl bg-[#112A26] text-amber-400 text-sm font-bold">View listing</Link>
          </div>
        </div>

        {!hotel.isActive && (
          <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-sm rounded-xl px-4 py-3">
            <AlertTriangle size={16} /> This property is awaiting admin approval and isn't visible to guests yet.
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile icon={<Wallet size={18} />} label={`Revenue (${days} days)`} value={bdt(stats.revenue)} />
          <StatTile icon={<BedDouble size={18} />} label="Occupancy rate" value={`${stats.occupancyRate}%`} />
          <StatTile icon={<CalendarCheck size={18} />} label={`New bookings (${days} days)`} value={stats.bookings} />
          <StatTile icon={<Star size={18} />} label="Average rating" value={stats.rating.toFixed(1)} hint={`${stats.reviewsCount.toLocaleString()} reviews`} />
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <ChartCard title="Revenue by check-in date" subtitle={`Last ${days} days, BDT`} className="lg:col-span-2">
            <BarChart
              caption="Revenue by check-in date"
              format={bdt}
              data={(data.revenueTrend ?? []).map((p) => ({ label: shortDate(p.date), value: p.amount }))}
            />
          </ChartCard>
          <ChartCard title="Occupancy by room type" subtitle="Share of available room-nights booked">
            <HBarList
              caption="Occupancy by room type"
              max={100}
              format={(v) => `${Math.round(v)}%`}
              data={(data.occupancyByRoom ?? []).map((r) => ({ label: r.room, value: r.capacity ? (100 * r.nights) / r.capacity : 0 }))}
            />
          </ChartCard>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <ChartCard title="Recent bookings">
            {(data.recentBookings ?? []).length === 0 ? (
              <p className="text-sm text-gray-500">No bookings yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.recentBookings!.map((b) => (
                  <li key={b.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 dark:text-white truncate">{b.guestName}</div>
                      <div className="text-xs text-gray-500 truncate">{b.roomType} · {shortDate(b.checkIn)}–{shortDate(b.checkOut)}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold tabular-nums text-gray-900 dark:text-white">{bdt(b.totalPrice)}</div>
                      <div className="text-[11px] text-gray-500">{b.status}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
          <ChartCard title="Recent reviews">
            {(data.recentReviews ?? []).length === 0 ? (
              <p className="text-sm text-gray-500">No reviews yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {data.recentReviews!.map((r) => (
                  <li key={r.id} className="py-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-gray-900 dark:text-white">{r.author}</span>
                      <span className="flex items-center gap-1 text-amber-500 font-semibold"><Star size={13} className="fill-current" />{r.rating}.0</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>

        <section className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Rooms & rates</h2>
            <p className="text-[11px] text-gray-500 mt-0.5">Prices in BDT per night. Your listing shows the cheapest room as the "from" price.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[620px]">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">Room</th>
                  <th className="text-left font-semibold px-5 py-3">Price / night</th>
                  <th className="text-left font-semibold px-5 py-3">Was (optional)</th>
                  <th className="text-left font-semibold px-5 py-3">Rooms</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {(data.rooms ?? []).map((room) => (
                  <RoomRow key={`${room.id}-${room.pricePerNight}-${room.totalUnits}`} room={room} onSaved={load} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
