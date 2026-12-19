import PackageIcon from '../PackageIcon';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCatalog } from '../services/api';

export default function PackagesPage() {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [game, setGame] = useState('');
  useEffect(() => {
    getCatalog('/products').then(r => setCatalog(r.data))
      .catch(err => setError(err.response?.data?.message || 'Packages could not be loaded.'));
  }, []);

  const matches = (catalog?.data || []).filter(p => (!game || p.game_id === game)
    && (p.games.name + ' ' + p.name).toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="max-w-6xl mx-auto px-4 py-10 space-y-6">
    <h1 className="font-display text-3xl font-bold text-blue-800">Game packages</h1>
    {error ? <p role="alert">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p>
      : !catalog ? <p role="status">Loading packages...</p> : <>
      <div className="grid sm:grid-cols-2 gap-3">
        <select aria-label="Game" className="input-kawaii" value={game} onChange={e => setGame(e.target.value)}>
          <option value="">All games ({catalog.games.length})</option>
          {catalog.games.map(g => <option key={g.id} value={g.id}>{g.name} ({catalog.data.filter(p => p.game_id === g.id).length})</option>)}
        </select>
        <input className="input-kawaii" type="search" placeholder="Search games or packages" value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      {catalog.games.filter(g => (g.providerUnavailable || g.providerEmpty) && (!game || g.id === game)).map(g =>
        <p key={g.id}>{g.name} ? {g.providerUnavailable ? 'Provider catalog unavailable.' : 'No packages in stock.'}</p>)}
      <p className="text-sm text-slate-600">{matches.length ? matches.length + ' packages' : 'No packages available for this selection.'}</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {matches.map(p => <Link key={p.id} to={'/games/' + p.games.slug + '?package=' + encodeURIComponent(p.id)}
          className="glass-card-hover p-4 flex items-center justify-between gap-3">
          <div><p className="text-xs text-blue-700 mb-1">{p.games.name}</p><strong><PackageIcon slug={p.games.slug} />{p.name}</strong></div>
          <span className="text-pink-600 font-bold">{p.can_top_up === false ? 'Unavailable' : '$' + Number(p.selling_price).toFixed(2)}</span>
        </Link>)}
      </div>
    </>}
  </section>;
}
