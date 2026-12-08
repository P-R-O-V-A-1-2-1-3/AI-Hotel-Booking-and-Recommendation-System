import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, Trash2, Send, Plus, Save, CheckCircle2, Circle } from 'lucide-react';
import {
  ApiError, addHotelRoom, createMyHotel, deleteHotelPhoto, deleteHotelRoom, getMyHotel, submitMyHotel,
  updateHotelRoom, updateMyHotel, uploadHotelPhotos,
  type OwnerHotel, type OwnerHotelInput, type OwnerRoomInput,
} from '../services/api';
import { useToast } from '../components/Toast';

const CITIES = ["Cox's Bazar", 'Dhaka', 'Chattogram', 'Sylhet', 'Sreemangal', 'Sajek Valley', 'Bandarban', 'Rangamati',
  'Khulna', 'Rajshahi', 'Kuakata', 'Barishal', 'Rangpur', 'Mymensingh', 'Cumilla', "Saint Martin's Island"];
const AMENITIES = ['Free Wi-Fi', 'Breakfast included', 'Air conditioning', 'Swimming pool', 'Free parking', 'Restaurant',
  'Room service', '24h front desk', 'Airport shuttle', 'Spa & wellness', 'Fitness center', 'Family rooms', 'Beachfront',
  'Sea view', 'Mountain view', 'Tea garden view', 'Generator backup', 'Wheelchair accessible'];
const MAX_PHOTO_MB = 5;

const field = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#112A26] dark:focus:ring-amber-400';
const label = 'text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5 block';
const card = 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5';

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

function DetailsForm({ hotel, onSaved }: { hotel?: OwnerHotel; onSaved: (h: OwnerHotel) => void }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: hotel?.name ?? '', city: hotel?.city ?? '', location: hotel?.location ?? '', description: hotel?.description ?? '',
    stars: hotel?.stars ? String(hotel.stars) : '', phone: hotel?.phone ?? '', website: hotel?.website ?? '',
    latitude: hotel?.latitude ?? '', longitude: hotel?.longitude ?? '',
  });
  const [amenities, setAmenities] = useState<string[]>(hotel?.amenities ?? []);
  const [custom, setCustom] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const toggle = (a: string) => setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const input: OwnerHotelInput = {
      name: form.name.trim(), city: form.city.trim(), location: form.location.trim(), description: form.description.trim(),
      amenities, stars: form.stars ? Number(form.stars) : null, phone: form.phone.trim(), website: form.website.trim(),
      latitude: form.latitude ? Number(form.latitude) : null, longitude: form.longitude ? Number(form.longitude) : null,
    };
    try {
      onSaved(hotel ? await updateMyHotel(hotel.id, input) : await createMyHotel(input));
      showToast(hotel ? 'Details saved.' : 'Draft created. Now add rooms and photos.', 'success');
    } catch (err) {
      showToast(errorText(err, 'Could not save. Check the fields and try again.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className={`${card} space-y-4`}>
      <h2 className="text-sm font-bold text-gray-900 dark:text-white">Hotel details</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className={label}><span>Hotel name *</span><input className={field} value={form.name} onChange={set('name')} required maxLength={200} /></label>
        <label className={label}>
          <span>City / area *</span>
          <input className={field} list="bd-cities" value={form.city} onChange={set('city')} required maxLength={100} />
          <datalist id="bd-cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className={`${label} sm:col-span-2`}><span>Address *</span><input className={field} value={form.location} onChange={set('location')} required placeholder="e.g. Plot 12, Kolatoli Road" /></label>
        <label className={`${label} sm:col-span-2`}>
          <span>Description * <span className="font-normal">(at least 40 characters — what makes your stay special?)</span></span>
          <textarea className={`${field} min-h-28`} value={form.description} onChange={set('description')} maxLength={3000} />
        </label>
        <label className={label}>
          <span>Star rating</span>
          <select className={field} value={form.stars} onChange={set('stars')}>
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
          </select>
        </label>
        <label className={label}><span>Phone</span><input className={field} type="tel" value={form.phone} onChange={set('phone')} placeholder="+880 1XXX-XXXXXX" /></label>
        <label className={label}><span>Website</span><input className={field} type="url" value={form.website} onChange={set('website')} placeholder="https://" /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className={label}><span>Latitude</span><input className={field} inputMode="decimal" value={form.latitude} onChange={set('latitude')} placeholder="21.4272" /></label>
          <label className={label}><span>Longitude</span><input className={field} inputMode="decimal" value={form.longitude} onChange={set('longitude')} placeholder="92.0058" /></label>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">Amenities</div>
        <div className="flex flex-wrap gap-2">
          {[...AMENITIES, ...amenities.filter((a) => !AMENITIES.includes(a))].map((a) => (
            <button type="button" key={a} onClick={() => toggle(a)} aria-pressed={amenities.includes(a)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${amenities.includes(a)
                ? 'bg-[#112A26] text-amber-400 border-[#112A26]' : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300'}`}>
              {a}
            </button>
          ))}
        </div>
        <div className="flex gap-2 max-w-sm">
          <input className={field} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add another amenity" maxLength={60} />
          <button type="button" onClick={() => { if (custom.trim()) { toggle(custom.trim()); setCustom(''); } }}
            className="px-3 rounded-xl text-xs font-bold border border-gray-200 dark:border-slate-700 cursor-pointer">Add</button>
        </div>
      </div>

      <button disabled={saving} className="inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-60 cursor-pointer">
        <Save size={14} /> {saving ? 'Saving…' : hotel ? 'Save details' : 'Create draft'}
      </button>
    </form>
  );
}

const EMPTY_ROOM = { name: '', pricePerNight: '', originalPrice: '', capacity: '2', totalUnits: '1', bedType: '', breakfastIncluded: false };
type RoomForm = typeof EMPTY_ROOM;

const toRoomInput = (r: RoomForm): OwnerRoomInput => ({
  name: r.name.trim(), pricePerNight: Number(r.pricePerNight), originalPrice: r.originalPrice ? Number(r.originalPrice) : null,
  capacity: Number(r.capacity) || 2, totalUnits: Number(r.totalUnits) || 0, bedType: r.bedType.trim(), breakfastIncluded: r.breakfastIncluded,
});

function RoomRow({ initial, onSave, onDelete, isNew }: {
  initial: RoomForm; onSave: (r: OwnerRoomInput) => Promise<void>; onDelete?: () => Promise<void>; isNew?: boolean;
}) {
  const [room, setRoom] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof RoomForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setRoom({ ...room, [k]: k === 'breakfastIncluded' ? e.target.checked : e.target.value });
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); if (isNew) setRoom(EMPTY_ROOM); } finally { setBusy(false); } };

  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => onSave(toRoomInput(room))); }}
      className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end py-3 border-b border-gray-100 dark:border-slate-800 last:border-0">
      <label className={`${label} col-span-2`}><span>Room type</span><input className={field} value={room.name} onChange={set('name')} required placeholder="e.g. Deluxe Sea View" /></label>
      <label className={label}><span>Price/night ৳</span><input className={field} inputMode="numeric" value={room.pricePerNight} onChange={set('pricePerNight')} required /></label>
      <label className={label}><span>Was ৳</span><input className={field} inputMode="numeric" value={room.originalPrice} onChange={set('originalPrice')} placeholder="—" /></label>
      <label className={label}><span>Sleeps</span><input className={field} inputMode="numeric" value={room.capacity} onChange={set('capacity')} /></label>
      <label className={label}><span>Rooms</span><input className={field} inputMode="numeric" value={room.totalUnits} onChange={set('totalUnits')} /></label>
      <label className="col-span-2 sm:col-span-3 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
        <input type="checkbox" checked={room.breakfastIncluded} onChange={set('breakfastIncluded')} className="accent-[#112A26]" /> Breakfast included
        <input className={`${field} ml-2`} value={room.bedType} onChange={set('bedType')} placeholder="Bed type, e.g. 1 King Bed" />
      </label>
      <div className="col-span-2 sm:col-span-3 flex justify-end gap-2">
        {onDelete && (
          <button type="button" disabled={busy} onClick={() => run(onDelete)} aria-label="Delete room"
            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"><Trash2 size={15} /></button>
        )}
        <button disabled={busy} className="inline-flex items-center gap-1.5 bg-[#112A26] text-amber-400 px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-60 cursor-pointer">
          {isNew ? <><Plus size={13} /> Add room</> : <><Save size={13} /> Save</>}
        </button>
      </div>
    </form>
  );
}

export default function PropertyEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [hotel, setHotel] = useState<OwnerHotel | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    if (id) setHotel(await getMyHotel(id));
  }, [id]);

  useEffect(() => {
    reload().catch(() => showToast('Could not load this property.', 'error'));
  }, [reload, showToast]);

  if (!id) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <Link to="/owner/properties" className="inline-flex items-center gap-1 text-sm text-gray-500"><ArrowLeft size={14} /> My properties</Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">List a new hotel</h1>
          <DetailsForm onSaved={(h) => navigate(`/owner/properties/${h.id}`, { replace: true })} />
        </div>
      </div>
    );
  }
  if (!hotel) return <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Loading…</div>;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const tooBig = list.find((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
    if (tooBig) return showToast(`${tooBig.name} is larger than ${MAX_PHOTO_MB} MB.`, 'error');
    setUploading(true);
    try {
      setHotel(await uploadHotelPhotos(hotel.id, list));
      showToast(`${list.length} photo(s) uploaded.`, 'success');
    } catch (err) {
      const data = err instanceof ApiError ? (err.data as { photos?: string | string[] }) : null;
      showToast(Array.isArray(data?.photos) ? data!.photos.join(' ') : errorText(err, 'Upload failed.'), 'error');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const guarded = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      await reload();
      showToast(ok, 'success');
    } catch (err) {
      showToast(errorText(err, 'Something went wrong.'), 'error');
    }
  };

  const ready = Object.values(hotel.checklist).every(Boolean);
  const canSubmit = ready && (hotel.approvalStatus === 'draft' || hotel.approvalStatus === 'rejected');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        <Link to="/owner/properties" className="inline-flex items-center gap-1 text-sm text-gray-500"><ArrowLeft size={14} /> My properties</Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{hotel.name}</h1>
          {hotel.isActive && <Link to={`/hotel/${hotel.id}`} className="text-sm font-semibold text-[#112A26] dark:text-amber-400">View public page →</Link>}
        </div>

        {/* Status + submit */}
        <div className={`${card} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
          <div className="space-y-1.5">
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              {{ draft: 'Draft — only you can see it', pending: 'Submitted — waiting for admin review',
                approved: 'Live — guests can find and book it', rejected: 'Changes requested' }[hotel.approvalStatus]}
            </div>
            {hotel.approvalStatus === 'rejected' && hotel.reviewNote && <p className="text-xs text-rose-600">Admin: {hotel.reviewNote}</p>}
            {hotel.approvalStatus !== 'approved' && (
              <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                {[['description', 'Description (40+ chars)'], ['location', 'City & address'], ['rooms', 'At least 1 room'], ['photos', 'At least 1 photo']]
                  .map(([k, text]) => (
                    <span key={k} className="flex items-center gap-1">
                      {hotel.checklist[k as keyof OwnerHotel['checklist']] ? <CheckCircle2 size={13} className="text-emerald-500" /> : <Circle size={13} />} {text}
                    </span>
                  ))}
              </div>
            )}
          </div>
          {hotel.approvalStatus !== 'approved' && (
            <button disabled={!canSubmit} onClick={() => guarded(() => submitMyHotel(hotel.id), 'Submitted for review. We’ll let you know.')}
              className="inline-flex items-center justify-center gap-2 bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0">
              <Send size={15} /> {hotel.approvalStatus === 'pending' ? 'Waiting for review' : 'Submit for review'}
            </button>
          )}
        </div>

        <DetailsForm key={hotel.id} hotel={hotel} onSaved={setHotel} />

        {/* Photos */}
        <section className={`${card} space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">Photos ({hotel.photos.length}/20)</h2>
              <p className="text-[11px] text-gray-500">JPEG, PNG or WebP, up to {MAX_PHOTO_MB} MB each. The first photo is your cover image.</p>
            </div>
            <label className={`inline-flex items-center gap-2 bg-[#112A26] text-amber-400 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${uploading ? 'opacity-60' : ''}`}>
              <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload photos'}
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only"
                disabled={uploading} onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          {hotel.photos.length === 0 ? (
            <p className="text-sm text-gray-500">No photos yet. Guests book rooms they can see — add the exterior, rooms, bathroom and view.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {hotel.photos.map((p, i) => (
                <div key={p.id} className="relative group rounded-xl overflow-hidden aspect-[4/3] bg-gray-100 dark:bg-slate-800">
                  <img src={p.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute top-1.5 left-1.5 bg-amber-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded">Cover</span>}
                  <button onClick={() => guarded(() => deleteHotelPhoto(p.id), 'Photo removed.')} aria-label={`Delete photo ${i + 1}`}
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-white/90 text-rose-600 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Rooms */}
        <section className={card}>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">Rooms & prices</h2>
          <p className="text-[11px] text-gray-500 mb-2">Your listing shows the cheapest room as the "from" price.</p>
          {hotel.rooms.map((r) => (
            <RoomRow key={`${r.id}-${r.pricePerNight}`}
              initial={{ name: r.name, pricePerNight: String(r.pricePerNight), originalPrice: r.originalPrice ? String(r.originalPrice) : '',
                capacity: String(r.capacity ?? 2), totalUnits: String(r.totalUnits ?? 1), bedType: r.bedType ?? '', breakfastIncluded: !!r.breakfastIncluded }}
              onSave={(input) => guarded(() => updateHotelRoom(r.id, input), `${input.name} saved.`)}
              onDelete={() => guarded(() => deleteHotelRoom(r.id), 'Room removed.')} />
          ))}
          <div className="mt-2 pt-2 border-t border-dashed border-gray-200 dark:border-slate-700">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Add a room type</div>
            <RoomRow isNew initial={EMPTY_ROOM} onSave={(input) => guarded(() => addHotelRoom(hotel.id, input), `${input.name} added.`)} />
          </div>
        </section>
      </div>
    </div>
  );
}
