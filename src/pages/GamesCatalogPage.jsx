import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from '../icons';
import { getCatalog } from '../services/api';
import meowMascot from '../assets/meow-mascot.jpg';

export default function GamesCatalogPage() {
  const [searchParams] = useSearchParams();
  const [allGames, setGames] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');
  useEffect(() => {
    getCatalog('/games')
      .then(res => setGames(res.data.data))
      .catch(err => setError(err.response?.data?.message || 'Unable to load games.'))
      .finally(() => setLoading(false));
  }, []);

  const query = search.trim().toLowerCase();
  const games = allGames.filter(g => (g.name + ' ' + g.slug).toLowerCase().includes(query));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-blue-800">Games Catalog</h1>
          <p className="text-sm text-blue-600">Choose a game to start your instant top-up</p>
        </div>
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search games..."
            className="input-kawaii pl-10"
          />
          <Search className="w-4 h-4 text-[#FF80CE] absolute left-3.5 top-3.5" />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="glass-card h-64 animate-pulse" />)}
        </div>
      ) : error ? (
        <p role="alert">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p>
      ) : games.length === 0 ? (
        <div className="glass-card p-10 text-center text-[#FFD6EA]/70">No games found.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {games.map((game) => (
            <Link key={game.id} to={`/games/${game.slug}`} className="glass-card-hover overflow-hidden flex flex-col">
              <img src={game.image_url || meowMascot} alt={game.name} className="h-40 w-full object-cover" />
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-blue-800">{game.name}</h3>
                  <p className="text-xs text-blue-600 line-clamp-2 mt-1">{game.description}</p>
                </div>
                <span className="btn-neon w-full py-2 text-xs">Top Up</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
