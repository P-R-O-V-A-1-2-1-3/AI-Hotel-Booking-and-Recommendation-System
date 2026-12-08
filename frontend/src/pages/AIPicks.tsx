import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Check, Heart, LogIn } from 'lucide-react';
import { formatPrice, getCurrency, getPicks, getWishlist, isLoggedIn, toggleWishlist, type PicksResponse } from '../services/api';
import { useToast } from '../components/Toast';

type SortKey = 'match' | 'price' | 'rating';

export default function AIPicks() {
  const [data, setData] = useState<PicksResponse | null>(null);
  const [error, setError] = useState(false);
  const [sort, setSort] = useState<SortKey>('match');
  const [wishlist, setWishlist] = useState<string[]>(getWishlist);
  const [, setCurr] = useState(getCurrency());
  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      getPicks()
        .then((res) => !cancelled && setData(res))
        .catch(() => !cancelled && setError(true));
    };
    load();
    // Re-rank when the user signs in/out or saves a hotel; refresh prices on currency change
    const onStorage = () => {
      setCurr(getCurrency());
      setWishlist(getWishlist());
      load();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const picks = useMemo(() => {
    const list = [...(data?.picks ?? [])];
    if (sort === 'price') list.sort((a, b) => a.priceNum - b.priceNum);
    if (sort === 'rating') list.sort((a, b) => Number(b.rating) - Number(a.rating));
    return list;
  }, [data, sort]);

  const handleSave = (id: string, name: string) => {
    const added = toggleWishlist(id);
    showToast(added ? `Saved ${name} to your wishlist.` : `Removed ${name} from your wishlist.`, added ? 'success' : 'info');
  };

  return (
    <div className="min-h-screen pt-10 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header Section */}
        <div className="bg-primary text-white rounded-3xl p-8 sm:p-10 mb-8 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
            <Sparkles size={250} />
          </div>
          <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-2 bg-white/20 w-fit px-4 py-1.5 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/10">
              <Sparkles size={16} className="text-accent" />
              {data?.personalized ? 'Powered by your travel history' : 'Top picks across Bangladesh'}
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 tracking-tight">Your AI-picked hotels</h1>
            <p className="text-base sm:text-lg text-gray-300 leading-relaxed">
              {data?.summary ?? 'Ranking hotels for you…'}
            </p>

            {data && data.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6">
                {data.tags.map((tag) => (
                  <span key={tag} className="bg-white/10 border border-white/20 px-3.5 py-1.5 rounded-full text-xs sm:text-sm backdrop-blur-sm">
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {data && !data.personalized && !isLoggedIn() && (
              <Link to="/login?next=/ai-picks" className="inline-flex items-center gap-2 mt-6 bg-accent text-primary font-semibold px-4 py-2 rounded-full text-sm hover:bg-yellow-400 transition-colors">
                <LogIn size={16} /> Sign in for personal picks
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h2 className="text-gray-600 dark:text-gray-400 font-medium text-lg">
            <span className="font-bold text-gray-900 dark:text-white">{picks.length} matches</span> found across Bangladesh
          </h2>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort picks"
            className="bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 outline-none cursor-pointer text-sm font-medium shadow-sm dark:text-white"
          >
            <option value="match">Best Match</option>
            <option value="price">Price: Low to High</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        {error && (
          <div className="bg-white dark:bg-dark-card rounded-2xl p-10 text-center border border-gray-200 dark:border-gray-800 text-sm text-gray-500">
            Couldn't load your picks. Please make sure the server is running and try again.
          </div>
        )}

        {!data && !error && (
          <div className="grid lg:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-gray-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        )}

        {/* Grid of AI Recommendations */}
        <div className="grid lg:grid-cols-2 gap-6">
          {picks.map((pick) => {
            const saved = wishlist.includes(pick.id);
            return (
              <div key={pick.id} className="bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group">
                <div className="flex flex-col sm:flex-row p-4 gap-4 sm:h-52">
                  <div className="sm:w-2/5 h-44 sm:h-auto overflow-hidden rounded-xl relative">
                    <img src={pick.image} alt={pick.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <button
                      onClick={() => handleSave(pick.id, pick.name)}
                      aria-label={saved ? `Remove ${pick.name} from wishlist` : `Save ${pick.name}`}
                      aria-pressed={saved}
                      className="absolute top-2 right-2 bg-white/90 dark:bg-slate-900/90 p-2 rounded-full text-rose-500 shadow cursor-pointer"
                    >
                      <Heart size={16} className={saved ? 'fill-current' : ''} />
                    </button>
                  </div>

                  <div className="flex-1 flex flex-col justify-between py-2 min-w-0">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="text-xl font-bold dark:text-white leading-tight">{pick.name}</h3>
                        <div className="flex items-center gap-1 bg-gray-50 dark:bg-gray-800 px-2 py-1 rounded-md shrink-0">
                          <span className="text-accent">★</span>
                          <span className="font-bold text-sm dark:text-white">{pick.rating}</span>
                        </div>
                      </div>
                      <p className="text-gray-500 text-sm mt-1">{pick.location}</p>
                    </div>
                    <div className="mt-4 sm:mt-0">
                      {pick.originalPrice && pick.originalPrice > pick.priceNum && (
                        <span className="text-xs text-gray-400 line-through mr-2">{formatPrice(pick.originalPrice)}</span>
                      )}
                      <span className="font-bold text-2xl text-gray-900 dark:text-white">{formatPrice(pick.priceNum)}</span>
                      <span className="text-gray-500 text-sm">/night</span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center justify-center sm:border-l border-gray-100 dark:border-gray-800 sm:pl-4 sm:w-24 shrink-0 gap-2">
                    <div className="w-16 h-16 rounded-full border-4 border-primary dark:border-accent flex items-center justify-center font-bold text-xl text-primary dark:text-white">
                      {pick.match}%
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 tracking-wider">MATCH</span>
                  </div>
                </div>

                {/* AI Reasoning Section */}
                <div className="bg-orange-50/50 dark:bg-gray-800/40 mx-4 mb-4 rounded-xl p-4 border border-orange-100/50 dark:border-gray-700/50 flex-1">
                  <h4 className="flex items-center gap-2 font-semibold text-sm mb-3 dark:text-gray-200">
                    <Sparkles size={16} className="text-orange-500" /> Why we recommend this
                  </h4>
                  <ul className="space-y-2">
                    {pick.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Check size={15} className="text-green-500 mt-0.5 shrink-0" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 pt-0">
                  <Link
                    to={`/hotel/${pick.id}`}
                    className="block text-center bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white font-medium py-3 rounded-xl transition-all shadow-sm hover:shadow-md"
                  >
                    View Hotel
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
