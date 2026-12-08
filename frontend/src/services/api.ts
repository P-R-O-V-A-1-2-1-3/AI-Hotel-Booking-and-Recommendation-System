export interface Hotel {
  id: string;
  name: string;
  location: string;
  city: string;
  rating: number;
  reviewsCount: number;
  // null for imported (OpenStreetMap) listings that have no rooms on LuminaStay yet
  pricePerNight: number | null;
  originalPrice?: number;
  matchScore: number | null;
  image: string;
  gallery: string[];
  description: string;
  amenities: string[];
  coordinates: { lat: number; lng: number } | null;
  featured?: boolean;
  aiReasoning?: string;
  categoryRatings?: {
    cleanliness: number;
    location: number;
    service: number;
    value: number;
  };
  aiSentimentSummary?: string;
  roomType?: string;
  // Only present on the hotel detail endpoint
  rooms?: RoomOption[];
  isBookable?: boolean;
  isClaimable?: boolean;
  source?: 'demo' | 'owner' | 'osm';
  stars?: number | null;
  phone?: string;
  website?: string;
}

/** Bookable = has a price on LuminaStay (bundled demo data predates the flag). */
export const isHotelBookable = (hotel: Pick<Hotel, 'isBookable' | 'pricePerNight'>): boolean =>
  hotel.isBookable ?? hotel.pricePerNight != null;

export interface RoomOption {
  id: number;
  name: string;
  pricePerNight: number;
  originalPrice: number | null;
  capacity: number;
  sizeSqm: number | null;
  bedType: string;
  breakfastIncluded: boolean;
}

export interface Review {
  id: string;
  hotelId: string;
  author: string;
  authorAvatar?: string;
  rating: number;
  date: string;
  travelerType: 'Couple' | 'Solo' | 'Family' | 'Business';
  title: string;
  comment: string;
  photos?: string[];
  helpfulCount: number;
  // True only when the reviewer has a booking at this hotel (set by the API)
  verifiedStay?: boolean;
}

export interface Booking {
  id: string;
  bookingRef: string;
  hotelId: string;
  hotelName: string;
  hotelImage: string;
  location: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  roomType: string;
  totalPrice: number;
  paymentMethod: string;
  status: 'Confirmed' | 'Completed' | 'Canceled';
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  createdAt: string;
  roomId?: string;
  nights?: number;
  adults?: number;
  roomCount?: number;
  addons?: string[];
  roomTotal?: number;
  tax?: number;
  addonsTotal?: number;
  discount?: number;
  specialRequest?: string;
}

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'traveler' | 'owner' | 'admin';
  preferredLanguage: 'EN' | 'BN';
}

// ───────────────────────── HTTP client ─────────────────────────

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8001/api';

const AUTH_KEY = 'lumina_auth';
const USER_KEY = 'lumina_user';
const WISHLIST_KEY = 'lumina_wishlist';

interface AuthTokens {
  access: string;
  refresh: string;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    super(extractErrorMessage(data) ?? `Request failed (${status})`);
    this.status = status;
    this.data = data;
  }
}

// DRF errors look like {detail: '...'} or {field: ['msg', ...]}; surface the first readable message
function extractErrorMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  for (const value of Object.values(record)) {
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  }
  return undefined;
}

// Native 'storage' events only fire in other tabs; notify this tab's listeners (navbar badge, etc.)
const notifyChange = () => window.dispatchEvent(new Event('storage'));

const readJSON = <T>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const getTokens = () => readJSON<AuthTokens>(AUTH_KEY);

const saveSession = (tokens: AuthTokens, user: AuthUser) => {
  localStorage.setItem(AUTH_KEY, JSON.stringify(tokens));
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

const clearSession = () => {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(USER_KEY);
};

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens?.refresh) return null;
  const res = await fetch(`${API_URL}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  });
  if (!res.ok) {
    clearSession();
    notifyChange();
    return null;
  }
  const { access } = (await res.json()) as { access: string };
  localStorage.setItem(AUTH_KEY, JSON.stringify({ ...tokens, access }));
  return access;
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const url = /^https?:\/\//.test(path) ? path : `${API_URL}${path}`;
  const send = (token?: string) =>
    fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        // FormData sets its own multipart boundary
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body:
        options.body === undefined ? undefined
          : options.body instanceof FormData ? options.body
            : JSON.stringify(options.body),
    });

  let res = await send(getTokens()?.access);
  if (res.status === 401 && getTokens()?.refresh) {
    const access = await refreshAccessToken();
    if (access) res = await send(access);
  }

  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

interface Page<T> {
  count: number;
  next: string | null;
  results: T[];
}

// Follow DRF pagination until every page is loaded
async function requestAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = path;
  while (next) {
    const page: Page<T> = await request<Page<T>>(next);
    items.push(...page.results);
    next = page.next;
  }
  return items;
}

// Network failures (backend not running) fall back to the bundled demo data
const isNetworkError = (err: unknown) => err instanceof TypeError;

const warnOffline = (what: string) =>
  console.warn(`[LuminaStay] API unreachable at ${API_URL}; showing bundled demo ${what}.`);

const INITIAL_HOTELS: Hotel[] = [
  {
    id: '1',
    roomType: "Deluxe Sea View Room",
    name: "Sea Pearl Beach Resort & Spa",
    location: "Kolatoli Beach, Cox's Bazar",
    city: "Cox's Bazar",
    rating: 4.8,
    reviewsCount: 1204,
    pricePerNight: 7650,
    originalPrice: 9200,
    matchScore: 96,
    image: "https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1000",
    gallery: [
      "https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1000",
      "https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/262047/pexels-photo-262047.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=800"
    ],
    description: "Set directly on Kolatoli Beach, Sea Pearl Beach Resort & Spa offers panoramic ocean views, a full-service spa, and multiple dining options. Rooms feature private balconies, premium bedding, and modern amenities.",
    amenities: ["Free Wi-Fi", "Swimming pool", "Spa & wellness", "Breakfast included", "Free parking", "Fitness center", "Beachfront"],
    coordinates: { lat: 21.4172, lng: 91.9804 },
    featured: true,
    aiReasoning: "Matches your preference for oceanview rooms and spa access. Guests with similar taste rated the breakfast and beach proximity highly.",
    categoryRatings: {
      cleanliness: 4.9,
      location: 5.0,
      service: 4.8,
      value: 4.6
    },
    aiSentimentSummary: "96% of recent guests praised the oceanview breakfast buffet and private beach access. Highly recommended for couples and families."
  },
  {
    id: '2',
    roomType: "Tea Garden View Suite",
    name: "Grand Sylhet Hotel & Resort",
    location: "Khadimnagar, Sylhet",
    city: "Sylhet",
    rating: 4.7,
    reviewsCount: 840,
    pricePerNight: 6400,
    originalPrice: 7800,
    matchScore: 92,
    image: "https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1000",
    gallery: [
      "https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1000",
      "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=800"
    ],
    description: "Surrounded by lush tea estates in Sylhet, Grand Sylhet Resort offers tranquility, infinity pools, and authentic Bangladeshi dining.",
    amenities: ["Tea garden view", "Swimming pool", "Free Wi-Fi", "Restaurant", "Airport shuttle", "Breakfast included"],
    coordinates: { lat: 24.8949, lng: 91.8687 },
    featured: true,
    aiReasoning: "Ideal choice for nature lovers seeking quiet luxury near Sylhet's iconic tea gardens.",
    categoryRatings: {
      cleanliness: 4.8,
      location: 4.9,
      service: 4.7,
      value: 4.5
    },
    aiSentimentSummary: "92% of nature travelers loved the morning tea estate views and infinity pool tranquility."
  },
  {
    id: '3',
    roomType: "Cloud View Wooden Cottage",
    name: "Sajek Cloud Retreat Resort",
    location: "Ruilui Para, Sajek Valley",
    city: "Sajek Valley",
    rating: 4.9,
    reviewsCount: 512,
    pricePerNight: 5200,
    originalPrice: 6200,
    matchScore: 95,
    image: "https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=1000",
    gallery: [
      "https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=1000"
    ],
    description: "Perched above the clouds in Sajek, featuring panoramic balcony views, campfire dining, and cozy wooden cottages.",
    amenities: ["Mountain view", "Campfire area", "Breakfast included", "Free Wi-Fi", "Balcony"],
    coordinates: { lat: 23.3820, lng: 92.2938 },
    featured: true,
    aiReasoning: "Highest rated hill station eco-resort with 100% cloud sea visibility rating in morning hours.",
    categoryRatings: {
      cleanliness: 4.9,
      location: 5.0,
      service: 4.8,
      value: 4.8
    },
    aiSentimentSummary: "100% cloud sea view satisfaction score. Guests loved evening campfires and wooden balcony breakfasts."
  },
  {
    id: '4',
    roomType: "Club King Room",
    name: "InterContinental Dhaka",
    location: "Minto Road, Dhaka",
    city: "Dhaka",
    rating: 4.8,
    reviewsCount: 2150,
    pricePerNight: 14500,
    originalPrice: 16800,
    matchScore: 89,
    image: "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1000",
    gallery: [
      "https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg?auto=compress&cs=tinysrgb&w=1000"
    ],
    description: "The luxury 5-star landmark in the heart of Dhaka. State-of-the-art business facilities, fine dining, and rooftop temperature-controlled pool.",
    amenities: ["5-Star Luxury", "Rooftop Pool", "Spa & Sauna", "Fine Dining", "Valet Parking", "24h Gym"],
    coordinates: { lat: 23.7389, lng: 90.3958 },
    featured: false,
    aiReasoning: "Top business travel match in Dhaka with proximity to government quarters and diplomatic area.",
    categoryRatings: {
      cleanliness: 5.0,
      location: 4.9,
      service: 4.9,
      value: 4.4
    },
    aiSentimentSummary: "Top rated 5-star choice for corporate business trips, rooftop pool ambiance, and high-speed fiber internet."
  }
];

const SAMPLE_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    hotelId: '1',
    author: 'Tanvir Hossain',
    authorAvatar: 'T',
    rating: 5,
    date: 'August 28, 2026',
    travelerType: 'Couple',
    title: 'Unforgettable Sunset Views & Flawless Beach Proximity!',
    comment: 'LuminaStay AI recommended this resort based on our wish for oceanview balconies, and it exceeded every expectation. Waking up to the sound of Cox’s Bazar waves and enjoying the hot buffet breakfast was pure bliss!',
    photos: [
      'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=400',
      'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=400'
    ],
    helpfulCount: 24
  },
  {
    id: 'rev_2',
    hotelId: '1',
    author: 'Farhana Ahmed',
    authorAvatar: 'F',
    rating: 5,
    date: 'July 14, 2026',
    travelerType: 'Family',
    title: 'Super Clean Rooms & Kids Loved the Swimming Pool',
    comment: 'The staff went above and beyond for our family stay. Fast check-in with the LuminaStay digital voucher QR code at the desk!',
    helpfulCount: 18
  }
];

// ───────────────────────── Auth ─────────────────────────

export const getCurrentUser = (): AuthUser | null => readJSON<AuthUser>(USER_KEY);

export const isLoggedIn = (): boolean => getTokens() !== null;

export const getDisplayName = (user: AuthUser): string =>
  [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email.split('@')[0];

export const login = async (email: string, password: string): Promise<AuthUser> => {
  const data = await request<AuthTokens & { user: AuthUser }>('/auth/login/', {
    method: 'POST',
    body: { email, password },
  });
  saveSession({ access: data.access, refresh: data.refresh }, data.user);
  await syncWishlist();
  notifyChange();
  return data.user;
};

export const register = async (input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  accountType?: 'traveler' | 'owner';
}): Promise<AuthUser> => {
  const data = await request<AuthTokens & { user: AuthUser }>('/auth/register/', { method: 'POST', body: input });
  saveSession({ access: data.access, refresh: data.refresh }, data.user);
  await syncWishlist();
  notifyChange();
  return data.user;
};

export const logout = (): void => {
  clearSession();
  localStorage.removeItem(WISHLIST_KEY);
  notifyChange();
};

// ───────────────────────── Hotels & reviews ─────────────────────────

export const getHotels = async (): Promise<Hotel[]> => {
  try {
    return await requestAll<Hotel>('/hotels/?page_size=500');
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    warnOffline('hotels');
    return INITIAL_HOTELS;
  }
};

export const getHotelById = async (id: string): Promise<Hotel | undefined> => {
  if (!/^\d+$/.test(id)) return undefined;
  try {
    return await request<Hotel>(`/hotels/${id}/`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return undefined;
    if (!isNetworkError(err)) throw err;
    warnOffline('hotel');
    return INITIAL_HOTELS.find((h) => h.id === id);
  }
};

export const getHotelReviews = async (hotelId: string): Promise<Review[]> => {
  try {
    return await requestAll<Review>(`/hotels/${hotelId}/reviews/`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return []; // unknown hotel: the page shows "not found"
    if (!isNetworkError(err)) throw err;
    warnOffline('reviews');
    return SAMPLE_REVIEWS.filter((r) => r.hotelId === hotelId);
  }
};

export const postReview = (
  hotelId: string,
  review: Pick<Review, 'rating' | 'travelerType' | 'title' | 'comment'>,
): Promise<Review> => request<Review>(`/hotels/${hotelId}/reviews/`, { method: 'POST', body: review });

// ───────────────────────── Wishlist ─────────────────────────
// Kept in localStorage for instant UI; mirrored to the API when signed in.

export const getWishlist = (): string[] => readJSON<string[]>(WISHLIST_KEY) ?? [];

const setWishlistCache = (ids: string[]) => {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
  notifyChange();
};

export const toggleWishlist = (hotelId: string): boolean => {
  const list = getWishlist();
  const added = !list.includes(hotelId);
  setWishlistCache(added ? [...list, hotelId] : list.filter((id) => id !== hotelId));

  if (isLoggedIn()) {
    const call = added
      ? request('/wishlist/', { method: 'POST', body: { hotelId } })
      : request(`/wishlist/${hotelId}/`, { method: 'DELETE' });
    call.catch((err) => {
      // Roll back the optimistic update so the UI matches the server
      console.error('[LuminaStay] Wishlist sync failed', err);
      const current = getWishlist();
      setWishlistCache(added ? current.filter((id) => id !== hotelId) : [...current, hotelId]);
    });
  }
  return added;
};

// Merge hearts saved while signed out into the account, then cache the server list
export const syncWishlist = async (): Promise<void> => {
  if (!isLoggedIn()) return;
  try {
    const serverIds = (await request<Hotel[]>('/wishlist/')).map((h) => h.id);
    const localOnly = getWishlist().filter((id) => !serverIds.includes(id));
    await Promise.all(localOnly.map((hotelId) => request('/wishlist/', { method: 'POST', body: { hotelId } })));
    setWishlistCache([...serverIds, ...localOnly]);
  } catch (err) {
    console.error('[LuminaStay] Could not load wishlist', err);
  }
};

// Currency State Helpers
export type CurrencyCode = 'BDT' | 'USD';

export const getCurrency = (): CurrencyCode => {
  const c = localStorage.getItem('lumina_currency');
  return (c as CurrencyCode) || 'BDT';
};

export const setCurrency = (c: CurrencyCode): void => {
  localStorage.setItem('lumina_currency', c);
  window.dispatchEvent(new Event('storage'));
};

export const formatPrice = (bdtPrice: number | null | undefined, currency: CurrencyCode = getCurrency()): string => {
  if (bdtPrice == null) return 'Price on request';
  if (currency === 'USD') {
    const usd = Math.round(bdtPrice / 118);
    return `$${usd}`;
  }
  return `৳${bdtPrice.toLocaleString()}`;
};

// ───────────────────────── AI travel assistant ─────────────────────────

export interface AssistantHotelCard {
  id: string;
  name: string;
  match: number;
  rating: string;
  location: string;
  priceNum: number;
  image: string;
}

export interface AssistantItinerary {
  title: string;
  destination: string;
  duration: string;
  estimatedBudgetNum: number;
  days: { day: number; title: string; activities: { time: string; description: string; tag?: string }[] }[];
}

export interface AssistantReply {
  text: string;
  hotels?: AssistantHotelCard[];
  itinerary?: AssistantItinerary;
  quickActions?: string[];
  // 'ai' = Claude answered; 'basic' = server-side keyword search (no API key configured)
  mode: 'ai' | 'basic';
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_CHAT_HISTORY = 20;
const MAX_CHAT_CHARS = 2000;

const chatPayload = (history: ChatTurn[]) => ({
  messages: history
    .filter((turn) => turn.text.trim())
    .slice(-MAX_CHAT_HISTORY)
    .map((turn) => ({ ...turn, text: turn.text.slice(0, MAX_CHAT_CHARS) })),
});

export const askAssistant = (history: ChatTurn[]): Promise<AssistantReply> =>
  request<AssistantReply>('/ai/chat/', { method: 'POST', body: chatPayload(history) });

export type AssistantStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'status'; text: string }
  | ({ type: 'done' } & Omit<AssistantReply, 'text'>)
  | { type: 'error'; text: string };

/** Streams a reply (Server-Sent Events): calls onEvent for each status line, text chunk and the final cards. */
export async function streamAssistant(
  history: ChatTurn[],
  onEvent: (event: AssistantStreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const body = JSON.stringify(chatPayload(history));
  const send = (token?: string) =>
    fetch(`${API_URL}/ai/chat/stream/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body,
      signal,
    });

  let res = await send(getTokens()?.access);
  if (res.status === 401 && getTokens()?.refresh) {
    const access = await refreshAccessToken();
    if (access) res = await send(access);
  }
  if (!res.ok || !res.body) {
    const text = await res.text();
    let data: unknown = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
    throw new ApiError(res.status, data);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      for (const line of frame.split('\n')) {
        if (line.startsWith('data: ')) onEvent(JSON.parse(line.slice(6)) as AssistantStreamEvent);
      }
    }
  }
}

// ───────────────────────── AI picks ─────────────────────────

export interface HotelPick extends AssistantHotelCard {
  city: string;
  reviewsCount: number;
  originalPrice: number | null;
  reasons: string[];
}

export interface PicksResponse {
  personalized: boolean;
  summary: string;
  tags: string[];
  picks: HotelPick[];
}

export const getPicks = (): Promise<PicksResponse> => request<PicksResponse>('/ai/picks/');

// ───────────────────────── Profile & dashboards ─────────────────────────

export const updateProfile = async (
  patch: Partial<Pick<AuthUser, 'firstName' | 'lastName' | 'phone' | 'preferredLanguage'>>,
): Promise<AuthUser> => {
  const user = await request<AuthUser>('/auth/me/', { method: 'PATCH', body: patch });
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  notifyChange();
  return user;
};

export interface MyDashboard {
  stats: { trips: number; savedWithDeals: number; wishlisted: number; reviewsWritten: number };
  upcoming: Booking | null;
  recentBookings: Booking[];
}

export const getMyDashboard = (): Promise<MyDashboard> => request<MyDashboard>('/dashboard/me/');

export interface DashboardReview {
  id: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  hotel?: string;
}

export interface OwnerRoom {
  id: number;
  name: string;
  pricePerNight: number;
  originalPrice: number | null;
  totalUnits: number;
  capacity: number;
}

export interface OwnerOverview {
  hotels: { id: string; name: string; isActive: boolean }[];
  hotel: { id: string; name: string; city: string; isActive: boolean } | null;
  days?: number;
  stats?: { revenue: number; occupancyRate: number; bookings: number; rating: number; reviewsCount: number };
  revenueTrend?: { date: string; amount: number }[];
  occupancyByRoom?: { room: string; nights: number; capacity: number }[];
  recentBookings?: Booking[];
  recentReviews?: DashboardReview[];
  rooms?: OwnerRoom[];
}

export const getOwnerOverview = (hotelId?: string, days = 30): Promise<OwnerOverview> =>
  request<OwnerOverview>(`/owner/overview/?days=${days}${hotelId ? `&hotel=${encodeURIComponent(hotelId)}` : ''}`);

export const updateOwnerRoom = (
  id: number,
  patch: Partial<Pick<OwnerRoom, 'pricePerNight' | 'originalPrice' | 'totalUnits'>>,
): Promise<OwnerRoom> => request<OwnerRoom>(`/owner/rooms/${id}/`, { method: 'PATCH', body: patch });

export interface AdminOverview {
  stats: { users: number; hotels: number; importedListings: number; gmv30: number; bookings30: number; flaggedReviews: number };
  monthly: { month: string; bookings: number; gmv: number }[];
  bookingsByCity: { city: string; count: number }[];
  pendingHotels: {
    id: number; name: string; city: string; location: string; submitted: string; image: string;
    owner: string | null; rooms: number; photos: number; fromPrice: number | null;
  }[];
  pendingClaims: { id: number; hotelId: string; hotelName: string; city: string; owner: string; message: string; created: string }[];
  flaggedReviews: DashboardReview[];
  recentUsers: { id: number; name: string; email: string; role: AuthUser['role']; joined: string; isActive: boolean }[];
}

export const getAdminOverview = (): Promise<AdminOverview> => request<AdminOverview>('/admin/overview/');

export const decideHotel = (id: number, decision: 'approve' | 'reject', note = '') =>
  request(`/admin/hotels/${id}/decision/`, { method: 'POST', body: { decision, note } });

export const decideClaim = (id: number, decision: 'approve' | 'reject') =>
  request(`/admin/claims/${id}/decision/`, { method: 'POST', body: { decision } });

export const dismissReviewFlag = (id: number) => request(`/admin/reviews/${id}/`, { method: 'POST' });

export const deleteReview = (id: number) => request(`/admin/reviews/${id}/`, { method: 'DELETE' });

export const setUserActive = (id: number, active: boolean) =>
  request(`/admin/users/${id}/status/`, { method: 'POST', body: { active } });

// ───────────────────────── Owner self-service: listings, rooms, photos, claims ─────────────────────────

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface OwnerRoomInput {
  name: string;
  pricePerNight: number;
  originalPrice?: number | null;
  capacity?: number;
  sizeSqm?: number | null;
  bedType?: string;
  breakfastIncluded?: boolean;
  totalUnits?: number;
}

export interface OwnerHotel {
  id: string;
  name: string;
  city: string;
  location: string;
  description: string;
  amenities: string[];
  latitude: string | null;
  longitude: string | null;
  stars: number | null;
  phone: string;
  website: string;
  approvalStatus: ApprovalStatus;
  reviewNote: string;
  isActive: boolean;
  pricePerNight: number | null;
  source: 'demo' | 'owner' | 'osm';
  rooms: (OwnerRoomInput & { id: number })[];
  photos: { id: number; url: string; caption: string }[];
  checklist: { description: boolean; rooms: boolean; photos: boolean; location: boolean };
}

export type OwnerHotelInput = Partial<Pick<OwnerHotel,
  'name' | 'city' | 'location' | 'description' | 'amenities' | 'stars' | 'phone' | 'website'>> & {
  latitude?: number | null;
  longitude?: number | null;
};

export interface HotelClaimInfo {
  id: number;
  hotelId: string;
  hotelName: string;
  city: string;
  status: 'pending' | 'approved' | 'rejected';
  message: string;
  created: string;
}

export const listMyHotels = () => request<OwnerHotel[]>('/owner/hotels/');
export const getMyHotel = (id: string) => request<OwnerHotel>(`/owner/hotels/${id}/`);
export const createMyHotel = (input: OwnerHotelInput) =>
  request<OwnerHotel>('/owner/hotels/', { method: 'POST', body: input });
export const updateMyHotel = (id: string, input: OwnerHotelInput) =>
  request<OwnerHotel>(`/owner/hotels/${id}/`, { method: 'PATCH', body: input });
export const deleteMyHotel = (id: string) => request(`/owner/hotels/${id}/`, { method: 'DELETE' });
export const submitMyHotel = (id: string) => request<OwnerHotel>(`/owner/hotels/${id}/submit/`, { method: 'POST' });

export const uploadHotelPhotos = (id: string, files: File[]) => {
  const form = new FormData();
  files.forEach((file) => form.append('photos', file));
  return request<OwnerHotel>(`/owner/hotels/${id}/photos/`, { method: 'POST', body: form });
};
export const deleteHotelPhoto = (photoId: number) => request(`/owner/photos/${photoId}/`, { method: 'DELETE' });

export const addHotelRoom = (hotelId: string, room: OwnerRoomInput) =>
  request(`/owner/hotels/${hotelId}/rooms/`, { method: 'POST', body: room });
export const updateHotelRoom = (roomId: number, room: Partial<OwnerRoomInput>) =>
  request(`/owner/rooms/${roomId}/`, { method: 'PATCH', body: room });
export const deleteHotelRoom = (roomId: number) => request(`/owner/rooms/${roomId}/`, { method: 'DELETE' });

export const listMyClaims = () => request<HotelClaimInfo[]>('/owner/claims/');
export const claimHotel = (hotelId: string, message: string) =>
  request<HotelClaimInfo>('/owner/claims/', { method: 'POST', body: { hotelId, message } });
export const searchClaimableHotels = (search: string) =>
  request<{ id: string; name: string; city: string; location: string; stars: number | null }[]>(
    `/owner/claimable/?search=${encodeURIComponent(search)}`,
  );

// ───────────────────────── Bookings (require sign-in) ─────────────────────────

export type PaymentMethodCode = 'bKash' | 'Nagad' | 'Card' | 'PayAtHotel';

export interface CreateBookingInput {
  roomId: number;
  checkIn: string;
  checkOut: string;
  adults: number;
  roomCount?: number;
  addons: string[];
  coupon?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequest?: string;
  paymentMethod: PaymentMethodCode;
  paymentAccount?: string;
}

export const getBookings = async (): Promise<Booking[]> => {
  if (!isLoggedIn()) return [];
  return requestAll<Booking>('/bookings/');
};

// The server validates availability and computes the price; the client total is display-only
export const createBooking = (input: CreateBookingInput): Promise<Booking> =>
  request<Booking>('/bookings/', { method: 'POST', body: input });

export const cancelBooking = (id: string): Promise<Booking> =>
  request<Booking>(`/bookings/${id}/cancel/`, { method: 'POST' });

export const lookupBooking = (ref: string, email: string): Promise<Booking> =>
  request<Booking>(`/bookings/lookup/?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(email)}`);
