import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getCurrentUser, type AuthUser } from '../services/api';

/**
 * Gate a page on sign-in and (optionally) role. The API enforces the same rules;
 * this only keeps people from landing on a page that would just show errors.
 */
export default function RequireRole({ roles, children }: { roles?: AuthUser['role'][]; children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState(getCurrentUser);

  useEffect(() => {
    const update = () => setUser(getCurrentUser());
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 text-center border border-gray-200 dark:border-slate-800 space-y-4 max-w-md">
          <div className="w-14 h-14 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">You don't have access to this page</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            It's available to {roles.map((r) => (r === 'owner' ? 'hotel owners' : `${r}s`)).join(' and ')}.
          </p>
          <Link to="/dashboard" className="inline-flex bg-[#112A26] text-amber-400 px-5 py-2.5 rounded-xl text-xs font-bold">
            Go to my dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
