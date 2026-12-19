import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ShieldCheck, Zap, Headphones, ArrowRight, Star, CreditCard, QrCode } from '../icons';
import meowBanner from '../assets/meow-banner.jpg';
import meowMascot from '../assets/meow-mascot.jpg';
import { getCatalog } from '../services/api';

export default function HomePage() {
  const [games, setGames] = useState([]);
  const [siteContent, setSiteContent] = useState({});
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    Promise.all([
      getCatalog('/games'),
      getCatalog('/site-content').catch(() => ({ data: { data: {} } })),
    ]).then(([gamesRes, contentRes]) => {
      if (!current) return;
      setGames(gamesRes.data?.data || []);
      setSiteContent(contentRes.data?.data || {});
    }).catch(err => {
      if (current) setError(err.response?.data?.message || 'Unable to load games.');
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [retry]);

  const hero = siteContent.hero || {
    headline: 'Instant Game Top-Ups, Kawaii Prices!',
    subheadline: 'Play More, Pay Less! Fast, secure, 24/7 automated delivery via ABA PayWay & KHQR.',
    ctaText: 'Top Up Now',
  };

  return (
    <div className="space-y-20 pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12">
          <Link
            to="/games"
            className="block relative rounded-3xl overflow-hidden border border-[#FF4FA3]/30 shadow-neon-pink hover:border-[#FF4FA3]/70 transition-all"
          >
            <img
              src={meowBanner}
              alt="MEOW STORE — Play More, Pay Less!"
              className="w-full h-auto object-cover"
            />
          </Link>
        </div>
      </section>

      {/* POPULAR GAMES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-blue-800">Popular Games</h2>
            <p className="text-sm text-blue-600">Select your favorite game to top up instantly</p>
          </div>
          <Link to="/games" className="text-sm font-semibold text-[#FF4FA3] hover:text-[#FF80CE] flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="glass-card h-64 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p role="alert">{error} <button className="underline" onClick={() => setRetry(n => n + 1)}>Retry</button></p>
        ) : games.length === 0 ? (
          <div className="glass-card p-8 text-center text-[#FFD6EA]/75">
            No games are available right now.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {games.map((game) => (
              <Link key={game.id} to={`/games/${game.slug}`} className="glass-card-hover overflow-hidden flex flex-col">
                <div className="h-40 bg-[#08040D] relative overflow-hidden">
                  <img
                    src={game.image_url || meowMascot}
                    alt={game.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  {game.is_featured && (
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF4FA3] text-white">
                      HOT
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-base text-blue-800">{game.name}</h3>
                    <p className="text-xs text-blue-600 line-clamp-2 mt-1">{game.description}</p>
                  </div>
                  <span className="btn-neon w-full py-2 text-xs">Top Up</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-blue-800">How It Works</h2>
          <p className="text-sm text-blue-600">Three simple steps to get your diamonds & credits</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { step: '01', title: 'Enter Account Info', desc: 'Select your game and enter your Player ID & Server ID accurately.' },
            { step: '02', title: 'Choose Package', desc: 'Pick your desired diamonds, UC, or membership package.' },
            { step: '03', title: 'Pay & Receive', desc: 'Pay securely via ABA PayWay or KHQR and receive instant delivery.' },
          ].map((item) => (
            <div key={item.step} className="glass-card p-6 space-y-3">
              <span className="font-display text-3xl font-bold text-blue-600">{item.step}</span>
              <h3 className="font-bold text-lg text-blue-800">{item.title}</h3>
              <p className="text-sm text-blue-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      </div>
  );
}
