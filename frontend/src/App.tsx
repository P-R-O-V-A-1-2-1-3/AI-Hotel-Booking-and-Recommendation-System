import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ToastProvider } from './components/Toast';
import Home from './pages/Home';
import AIPicks from './pages/AIPicks';
import Hotels from './pages/Hotels';
import HotelDetails from './pages/HotelDetails';
import Destinations from './pages/Destinations';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import AIAssistant from './pages/AIAssistant';
import Checkout from './pages/Checkout';
import BookingSuccess from './pages/BookingSuccess';
import MyBookings from './pages/MyBookings';
import Wishlist from './pages/Wishlist';
import MobileBottomNav from './components/MobileBottomNav';
import RequireRole from './components/RequireRole';
import Dashboard from './pages/Dashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import OwnerProperties from './pages/OwnerProperties';
import PropertyEditor from './pages/PropertyEditor';
import AdminDashboard from './pages/AdminDashboard';

// React Router keeps the scroll position between pages; start each page at the top
// (or at the #section a link points to, once it has rendered)
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    // The target may render only after its data loads, so poll briefly for it
    let tries = 0;
    const timer = window.setInterval(() => {
      const target = document.getElementById(hash.slice(1));
      if (target || ++tries > 30) {
        window.clearInterval(timer);
        target?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [pathname, hash]);
  return null;
}

function AppLayout() {
  const location = useLocation();
  const authPages = ['/login', '/signup'];
  const isAuthPage = authPages.includes(location.pathname);
  const isFullScreenChat = location.pathname === '/ai-assistant';

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-500 w-full max-w-full overflow-x-hidden relative">
      <Navbar />
      <main className="flex-1 w-full max-w-full overflow-x-hidden pb-16 md:pb-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/ai-picks" element={<AIPicks />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/hotel/:id" element={<HotelDetails />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/ai-assistant" element={<AIAssistant />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/booking-success" element={<BookingSuccess />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/dashboard" element={<RequireRole><Dashboard /></RequireRole>} />
          <Route path="/owner" element={<RequireRole roles={['owner', 'admin']}><OwnerDashboard /></RequireRole>} />
          <Route path="/owner/properties" element={<RequireRole roles={['owner', 'admin']}><OwnerProperties /></RequireRole>} />
          <Route path="/owner/properties/new" element={<RequireRole roles={['owner', 'admin']}><PropertyEditor /></RequireRole>} />
          <Route path="/owner/properties/:id" element={<RequireRole roles={['owner', 'admin']}><PropertyEditor /></RequireRole>} />
          <Route path="/admin-panel" element={<RequireRole roles={['admin']}><AdminDashboard /></RequireRole>} />
        </Routes>
      </main>
      {!isFullScreenChat && <Footer />}
      <MobileBottomNav />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <Router>
        <ScrollToTop />
        <AppLayout />
      </Router>
    </ToastProvider>
  );
}

export default App;
