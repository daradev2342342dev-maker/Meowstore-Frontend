import { useState } from 'react';
import TelegramSupport from '../TelegramSupport';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Search, User, LogOut, Menu, X, Sparkles, ShieldCheck, Send } from '../icons';
import meowLogo from '../assets/meow-logo.jpg';
import { useAuth } from '../contexts/AuthContext';

export default function PublicLayout() {
  const { user, profile, signOut } = useAuth();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/games?search=${encodeURIComponent(search.trim())}`);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-50 border-b border-[#FF4FA3]/20 bg-white/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <img src={meowLogo} alt="MEOW STORE" className="h-12 w-12 rounded-full object-cover" />
            <div>
              <span className="font-display text-xl font-bold tracking-wide text-blue-600">
                MEOW STORE
              </span>
              <p className="text-[11px] text-black font-semibold -mt-1">TOPUP</p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-blue-700">
            <Link to="/" className="hover:text-blue-500 transition">Home</Link>
            <Link to="/games" className="hover:text-blue-500 transition">Games</Link>
            <Link to="/packages">Packages</Link>
            <Link to="/contact">Support</Link>
            <Link to="/faq" className="hover:text-blue-500 transition">FAQ</Link>
          </nav>

          {user && (
            <div className="hidden md:flex items-center gap-3">
              {['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(profile?.roles?.name) && (
                <Link to="/admin" className="btn-outline-pink py-2 px-3 text-xs">
                  <ShieldCheck className="w-4 h-4 text-[#FF4FA3]" /> Admin
                </Link>
              )}
              <Link to="/dashboard" className="btn-outline-pink py-2 px-3 text-xs">
                <User className="w-4 h-4" /> Account
              </Link>
              <button onClick={signOut} className="p-2 rounded-xl border border-[#FF4FA3]/30 hover:bg-[#FF4FA3]/20 text-[#FFD6EA]" title="Logout">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-2 rounded-xl border border-[#FF4FA3]/30 text-[#FF80CE]">
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-blue-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-blue-700">
              <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-blue-500">Home</Link>
              <Link to="/games" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-blue-500">Games</Link>
              <Link to="/packages" onClick={() => setMobileOpen(false)}>Packages</Link>
              <Link to="/faq" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-blue-500">FAQ</Link>
              <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-blue-500">Contact</Link>
            </div>
            {user && (
              <div className="flex gap-2 pt-2">
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="btn-neon w-full py-2 text-sm">My Account</Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-blue-200 bg-blue-50/70 text-blue-700 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img src={meowLogo} alt="MEOW STORE" className="h-11 w-11 rounded-full object-cover" />
              <div>
                <h3 className="font-display font-bold text-lg text-blue-600">MEOW STORE</h3>
              </div>
            </div>
            <p className="text-sm text-blue-700/85">
              Your MEOW STORE game top-up destination. Fast, secure, and automated 24/7 delivery.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-blue-800 mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-blue-700/85">
              <li><Link to="/games" className="hover:text-blue-500">All Games</Link></li>
              <li><Link to="/how-to-top-up" className="hover:text-blue-500">How to Top Up</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-blue-800 mb-3">Support & Legal</h4>
            <ul className="space-y-2 text-sm text-blue-700/85">
              <li><Link to="/about" className="hover:text-blue-500">About Us</Link></li>
              <li><Link to="/faq" className="hover:text-blue-500">FAQ</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-blue-500">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-blue-500">Terms & Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-blue-500">Refund Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-blue-800 mb-3">Payment Methods</h4>
            <div className="flex flex-wrap items-center gap-3">
              <img src="/images/aba-pay.png" alt="ABA PayWay" className="h-8 w-auto rounded-md object-contain" />
              <img src="/images/aba-khqr.png" alt="ABA KHQR" className="h-8 w-auto rounded-md object-contain" />
            </div>
            <p className="text-xs text-blue-600/80 mt-4">
              24/7 Automated Delivery
            </p>
          </div>
        </div>
        <div className="border-t border-blue-200 py-4 text-center text-xs text-blue-600 flex flex-wrap items-center justify-center gap-2">
          <span>© {new Date().getFullYear()} MEOW STORE. All rights reserved. Developer by</span>
          <a
            href="https://t.me/DaraApi"
            target="_blank"
            rel="noopener noreferrer"
            title="Telegram @DaraApi"
            aria-label="Telegram @DaraApi"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-500"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#229ED9] text-white">
              <Send className="w-3.5 h-3.5 -ml-px" />
            </span>
            @DaraApi
          </a>
        </div>
      </footer>
      <TelegramSupport floating />
    </div>
  );
}
