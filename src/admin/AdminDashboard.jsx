import PackageIcon from '../PackageIcon';
import PackageEditor, { DeliveryOptions } from './PackageEditor';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ShoppingBag, Gamepad2, Package, Users, CreditCard, Key, Tag, Settings, FileText, Lock, LogOut } from '../icons';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { api, supabase, localAdminEnabled } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { passwordLogin } from '../services/passwordLogin';
import meowLogo from '../assets/meow-logo.jpg';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Packages', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Users', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'announcements', label: 'Announcements', icon: Tag },
  { id: 'support', label: 'Support', icon: Key },
  { id: 'logs', label: 'Activity Logs', icon: FileText },
];

export default function AdminDashboard() {
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const [devAdmin, setDevAdmin] = useState(() => localAdminEnabled && localStorage.getItem('meow_dev_admin') === 'true');
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState({ totalRevenue: 0, totalOrders: 0, totalCustomers: 0, recentOrders: [] });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const isAuthenticated = Boolean(devAdmin || ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(profile?.role || profile?.roles?.name));

  const [games, setGames] = useState([]);
  const [products, setProducts] = useState([]);
  const [newGame, setNewGame] = useState({ name: '', slug: '', description: '', image_url: '' });
  const [newProduct, setNewProduct] = useState({
    game_id: '',
    name: '',
    product_type: 'Diamonds',
    region: 'GLOBAL',
    quantity: '',
    bonus_quantity: '',
    currency_amount: '',
    cost_price: '',
    selling_price: '',
    original_price: '',
    badge: '',
    is_available: true,
    display_order: 0,
  });
  const [productSearch, setProductSearch] = useState('');
  const [selectedGameId, setSelectedGameId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editing, setEditing] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    const { signal } = controller;
    setPending(true);
    setProblem('');
    Promise.allSettled([
      api.get('/admin/overview', { signal }),
      api.get('/admin/catalog', { signal }),
    ]).then(([summary, catalog]) => {
      if (signal.aborted) return;
      if (summary.status === 'fulfilled') setOverview(summary.value.data.data);
      if (catalog.status === 'fulfilled') {
        setGames(catalog.value.data.data.games);
        setProducts(catalog.value.data.data.products);
      }
      setProblem([summary, catalog].map((result,i) => result.status === 'rejected'
        ? 'Could not load ' + ['overview','packages'][i] + '. ' + (result.reason.response?.data?.message || result.reason.message) : '').join(' ').trim());
      setPending(false);
    });
    return () => controller.abort();
  }, [isAuthenticated, user?.id, refresh]);

  const matches = products.filter(p => (!selectedGameId || p.game_id === selectedGameId)
    && [p.name, p.games?.name, p.provider_product_code].join(' ').toLowerCase().includes(productSearch.trim().toLowerCase())
    && (statusFilter === 'ALL' || (statusFilter === 'ACTIVE') === (p.is_available !== false)));

  async function handleDeleteProduct(id) {
    if (!window.confirm('Are you sure you want to delete this product? Existing orders and payment records will be preserved.')) {
      return;
    }
    try {
      await api.delete(`/admin/products/${id}`);
      setProducts(rows => rows.filter(p => p.id !== id));
      setStatusMsg('Product deleted!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Configure Supabase & admin role to delete product.');
    }
  }

  async function handleDuplicateProduct(id) {
    try {
      const res = await api.post(`/admin/products/${id}/duplicate`);
      setProducts(rows => [...rows, { ...res.data.data, games: games.find(g => g.id === res.data.data.game_id) }]);
      setStatusMsg('Product duplicated!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to duplicate product.');
    }
  }

  function updateRow(id, changes) {
    setProducts(rows => rows.map(p => p.id === id ? {
      ...p, ...changes, games: games.find(g => g.id === (changes.game_id || p.game_id)) || p.games,
    } : p));
  }

  async function handleToggleProduct(id) {
    try {
      const res = await api.patch('/admin/products/' + encodeURIComponent(id) + '/toggle');
      updateRow(id, res.data.data);
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to toggle package.');
    }
  }

  async function handleAddProduct(e) {
    e.preventDefault();
    setStatusMsg('');
    const payload = {
      game_id: newProduct.game_id,
      sku: newProduct.sku,
      product_type: newProduct.product_type,
      region: newProduct.region,
      quantity: Number(newProduct.quantity || 0),
      bonus_quantity: Number(newProduct.bonus_quantity || 0),
      name: newProduct.name.trim(),
      currency_amount: newProduct.quantity || newProduct.bonus_quantity
        ? [Number(newProduct.quantity || 0) + Number(newProduct.bonus_quantity || 0), newProduct.product_type, newProduct.region].join(' ')
        : newProduct.currency_amount || null,
      original_price: newProduct.original_price ? Number(newProduct.original_price) : null,
      cost_price: Number(newProduct.cost_price || 0),
      selling_price: Number(newProduct.selling_price),
    };
    try {
      const res = await api.post('/admin/products', payload);
      setProducts(rows => [...rows, { ...res.data.data, games: games.find(g => g.id === payload.game_id) }]);
      setSelectedGameId(payload.game_id);
      setProductSearch('');
      setStatusFilter('ALL');
      setStatusMsg('Product added!');
      setNewProduct({ product_type: 'Diamonds', quantity: '', bonus_quantity: '', region: 'GLOBAL', original_price: '', game_id: '', name: '', currency_amount: '', cost_price: '', selling_price: '' });
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Configure Supabase & admin role to save product.');
    }
  }

  function handleGameImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setNewGame((prev) => ({ ...prev, image_url: reader.result }));
    reader.readAsDataURL(file);
  }

  async function handleToggleGame(id) {
    try {
      const res = await api.patch(`/admin/games/${id}/toggle`);
      setGames(games.map((g) => (g.id === id ? res.data.data : g)));
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to toggle game.');
    }
  }

  async function handleAddGame(e) {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await api.post('/admin/games', newGame);
      setGames([...games, res.data.data]);
      setNewGame({ name: '', slug: '', description: '' });
      setStatusMsg('Game added!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Configure Supabase & admin role to save to database.');
    }
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    if (loggingIn || authLoading || user) return;
    setLoggingIn(true);
    setLoginError('');
    if (localAdminEnabled && import.meta.env.VITE_LOCAL_ADMIN_EMAIL && email === import.meta.env.VITE_LOCAL_ADMIN_EMAIL && password === import.meta.env.VITE_LOCAL_ADMIN_PASSWORD) {
      localStorage.setItem('meow_dev_admin', 'true');
      setDevAdmin({ email });
      setLoggingIn(false);
      return;
    }
    const error = await passwordLogin(supabase, email, password);
    setLoggingIn(false);
    setPassword('');
    setLoginError(error);
  }

  function handleLogout() {
    localStorage.removeItem('meow_dev_admin');
    setDevAdmin(null);
    if (user) signOut();
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <form onSubmit={handleAdminLogin} className="glass-card p-8 w-full max-w-md space-y-5">
          <div className="text-center space-y-2">
            <img src={meowLogo} alt="MEOW STORE" className="w-16 h-16 rounded-full mx-auto object-cover" />
            <h1 className="font-display text-2xl font-bold text-blue-600 flex items-center justify-center gap-2">
              <Lock className="w-5 h-5" /> Admin Login
            </h1>
            <p className="text-xs text-slate-500">Sign in with your MEOW STORE Administrator account</p>
          </div>
          {authLoading ? <p role="status">Checking account access...</p> : user ? (
            <p role="alert" className="text-sm text-red-700">
              {profile ? 'This account has no admin role. Ask the store owner for access.' : 'Could not verify your account permissions. Refresh the page to retry.'}
              {' '}<button type="button" className="underline" onClick={handleLogout}>Sign out</button>
            </p>
          ) : <div className="space-y-4">
            {loginError && <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">{loginError}</p>}
            <input type="email" required placeholder="Admin Email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-kawaii" />
            <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-kawaii" />
            <button type="submit" disabled={loggingIn} className="btn-neon w-full">
              {loggingIn ? 'Signing in...' : 'Login to Admin Dashboard'}
            </button>
          </div>}
        </form>
      </div>
    );
  }

  const chartData = (overview.recentOrders || []).slice(0, 7).reverse().map((o) => ({
    name: o.order_number?.slice(-5) || 'Order',
    amount: Number(o.total_amount || 0),
  }));

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-[#090514] via-[#120824] to-[#08040D] text-white">
      <aside className="w-64 border-r border-purple-500/25 bg-[#0E071B]/90 backdrop-blur-xl p-4 space-y-6 hidden md:block">
        <div className="flex items-center gap-3 px-2">
          <img src={meowLogo} alt="MEOW STORE" className="w-10 h-10 rounded-xl border border-purple-400/50 shadow-neon-purple object-cover" />
          <div>
            <p className="font-display font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">MEOW STORE</p>
            <p className="text-[10px] text-purple-300/70">Admin Control Panel</p>
          </div>
        </div>
        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === item.id ? 'bg-[#FF4FA3] text-white shadow-neon-pink' : 'text-[#FFD6EA]/75 hover:bg-[#FF4FA3]/15'
                }`}
              >
                <Icon className="w-4 h-4" /> {item.label}
              </button>
            );
          })}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/15 transition mt-4"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </nav>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-8 space-y-6">
        <div className="flex gap-3 items-center flex-wrap text-sm">
          <select className="md:hidden input-kawaii" value={activeTab} onChange={e => setActiveTab(e.target.value)}>
            {SIDEBAR_ITEMS.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
          <a href="/" className="text-pink-300">View store</a>
          <button onClick={() => setRefresh(n => n+1)}>Refresh</button>
          <button className="md:hidden" onClick={handleLogout}>Logout</button>
          {pending && <span role="status">Loading store data...</span>}
        </div>
        {problem && <p role="alert" className="text-red-300">{problem}</p>}
        {games.some(g => g.providerUnavailable) && <p className="text-amber-200">Provider unavailable for {games.filter(g => g.providerUnavailable).map(g => g.name).join(', ')}</p>}
        <h1 className="font-display text-2xl font-bold capitalize">{activeTab.replace('-', ' ')}</h1>

        {activeTab === 'overview' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl bg-[#160B29]/90 border border-purple-500/30 p-5 shadow-neon-purple">
                <p className="text-xs text-purple-300/70">Total Orders</p>
                <p className="text-3xl font-bold text-purple-300 mt-1">{overview.totalOrders}</p>
              </div>
              <div className="rounded-2xl bg-[#160B29]/90 border border-purple-500/30 p-5 shadow-neon-purple">
                <p className="text-xs text-purple-300/70">Total Users</p>
                <p className="text-3xl font-bold text-pink-400 mt-1">{overview.totalCustomers}</p>
              </div>
              <div className="rounded-2xl bg-[#160B29]/90 border border-purple-500/30 p-5 shadow-neon-purple">
                <p className="text-xs text-purple-300/70">Total Revenue</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">${overview.totalRevenue.toFixed(2)}</p>
              </div>
              <div className="rounded-2xl bg-[#160B29]/90 border border-purple-500/30 p-5 shadow-neon-purple">
                <p className="text-xs text-purple-300/70">Total Packages</p>
                <p className="text-3xl font-bold text-fuchsia-400 mt-1">{products.length}</p>
              </div>
            </div>

            <div className="glass-card p-6 h-72">
              <h2 className="font-bold text-sm mb-4">Recent order values</h2>
              <ResponsiveContainer width="100%" height="85%">
                <AreaChart data={chartData}>
                  <XAxis dataKey="name" stroke="#FFD6EA" fontSize={11} />
                  <YAxis stroke="#FFD6EA" fontSize={11} />
                  <Tooltip />
                  <Area type="monotone" dataKey="amount" stroke="#FF4FA3" fill="#FF4FA3" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : activeTab === 'games' ? (
          <div className="space-y-6">
            <form onSubmit={handleAddGame} className="glass-card p-6 space-y-4">
              <h2 className="font-bold text-sm">Add New Game</h2>
              {statusMsg && <p className="text-xs text-[#FF80CE]">{statusMsg}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Game Name" value={newGame.name} onChange={(e) => setNewGame({ ...newGame, name: e.target.value })} className="input-kawaii" />
                <input required placeholder="Slug (e.g. free-fire)" value={newGame.slug} onChange={(e) => setNewGame({ ...newGame, slug: e.target.value })} className="input-kawaii" />
                <input placeholder="Description" value={newGame.description} onChange={(e) => setNewGame({ ...newGame, description: e.target.value })} className="input-kawaii" />
                <input type="file" accept="image/*" onChange={handleGameImageUpload} className="input-kawaii text-xs file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-[#FF4FA3] file:text-white" />
              </div>
              <button type="submit" className="btn-neon py-2 px-5 text-xs">Add Game</button>
            </form>
            <div className="glass-card p-6 space-y-3">
              <h2 className="font-bold text-sm">Games ({games.length})</h2>
              <div className="space-y-2">
                {games.map((g) => (
                  <div key={g.id} className="p-3 rounded-xl bg-slate-50 border border-[#FF4FA3]/20 flex flex-wrap gap-2 justify-between items-center text-sm">
                    <div>
                      <span className="font-semibold text-slate-900">{g.name}</span>
                      <span className="ml-2 text-xs text-[#FF4FA3]">({products.filter(p => p.game_id === g.id).length} products)</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">/{g.slug}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewProduct((prev) => ({ ...prev, sku: '', game_id: g.id }));
                          setSelectedGameId(g.id); setProductSearch(''); setStatusFilter('ALL'); setActiveTab('products');
                        }}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        Manage Packages
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleGame(g.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          g.is_active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {g.is_active !== false ? 'Open (Click to Close)' : 'Closed (Click to Open)'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'products' ? (
          <div className="space-y-6">
            {editing && <PackageEditor product={editing} games={games} products={products}
              onCancel={() => setEditing(null)}
              onSave={changes => {
                updateRow(editing.id, changes);
                setEditing(null);
                setStatusMsg('Saved ' + changes.name);
              }} />}
            {games.filter(g => (g.providerEmpty || g.providerUnavailable) && (!selectedGameId || g.id === selectedGameId)).map(g =>
              <p key={g.id} className="text-sm text-amber-800">{g.name} ? {g.providerUnavailable ? 'Provider catalog unavailable.' : 'Provider has no packages in stock.'}</p>)}
            <form onSubmit={handleAddProduct} className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Add New Diamond / Game Product</h2>
                <span className="text-xs text-slate-500">
                  Total: {(Number(newProduct.quantity || 0) + Number(newProduct.bonus_quantity || 0))} {newProduct.product_type}
                </span>
              </div>
              {statusMsg && <p role="status" className="text-sm text-blue-800">{statusMsg}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select required value={newProduct.game_id} onChange={(e) => setNewProduct({ ...newProduct, sku: '', game_id: e.target.value })} className="input-kawaii">
                  <option value="">Select Game</option>
                  {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <select aria-label="Provider package to deliver" required className="input-kawaii"
                  value={newProduct.sku || ''} onChange={e => {
                    const source = products.find(p => p.id === e.target.value);
                    setNewProduct({ ...newProduct, sku: e.target.value, name: source?.name || '',
                      cost_price: source?.cost_price ?? '', selling_price: source?.selling_price ?? '',
                      original_price: source?.original_price ?? '', currency_amount: source?.currency_amount || '' });
                  }}>
                  <DeliveryOptions products={products} gameId={newProduct.game_id} />
                </select>
                <input required placeholder="Product Name (e.g. 86 Diamonds)" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="input-kawaii" />
                <select value={newProduct.product_type} onChange={(e) => setNewProduct({ ...newProduct, product_type: e.target.value })} className="input-kawaii">
                  {['Diamonds', 'Coins', 'Tokens', 'UC', 'Crystals', 'Robux', 'Membership', 'Weekly Pass', 'Monthly Pass', 'Gift Card', 'Special Package'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select value={newProduct.region} onChange={(e) => setNewProduct({ ...newProduct, region: e.target.value })} className="input-kawaii">
                  {['GLOBAL', 'KH', 'SG/MY', 'PH'].map((r) => <option key={r} value={r}>Region: {r}</option>)}
                </select>
                <input type="number" min="0" placeholder="Quantity (e.g. 86)" value={newProduct.quantity} onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })} className="input-kawaii" />
                <input type="number" min="0" placeholder="Bonus Quantity (e.g. 8)" value={newProduct.bonus_quantity} onChange={(e) => setNewProduct({ ...newProduct, bonus_quantity: e.target.value })} className="input-kawaii" />
                <input type="number" min="0" step="0.01" placeholder="Cost Price ($)" value={newProduct.cost_price} onChange={(e) => setNewProduct({ ...newProduct, cost_price: e.target.value })} className="input-kawaii" />
                <input type="number" min="0.01" step="0.01" required placeholder="Selling Price ($)" value={newProduct.selling_price} onChange={(e) => setNewProduct({ ...newProduct, selling_price: e.target.value })} className="input-kawaii" />
                <input type="number" min="0.01" step="0.01" placeholder="Original Price ($)" value={newProduct.original_price} onChange={(e) => setNewProduct({ ...newProduct, original_price: e.target.value })} className="input-kawaii" />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-neon py-2 px-5 text-xs">
                  Add Product
                </button>
              </div>
            </form>
            <div className="glass-card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-bold text-sm">Game Package Management</h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedGameId}
                    onChange={(e) => {
                      setSelectedGameId(e.target.value);
                      setNewProduct((prev) => ({ ...prev, sku: '', game_id: e.target.value }));
                    }}
                    className="input-kawaii py-1.5 px-3 text-xs w-48"
                  >
                    <option value="">All Games ({games.length})</option>
                    {games.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Search packages..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="input-kawaii py-1.5 px-3 text-xs w-40"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input-kawaii py-1.5 px-3 text-xs w-32"
                  >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="DISABLED">Disabled</option>
                  </select>
                </div>
              </div>

              {selectedGameId && (() => {
                const g = games.find((item) => item.id === selectedGameId);
                const gp = products.filter((p) => p.game_id === selectedGameId);
                const activeCount = gp.filter((p) => p.is_available !== false).length;
                const prices = gp.map((p) => Number(p.selling_price)).filter((n) => Number.isFinite(n));
                const minPrice = prices.length ? `$${Math.min(...prices).toFixed(2)}` : 'N/A';
                return g ? (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-4 text-xs text-blue-800">
                    <div className="flex items-center gap-3">
                      {g.image_url && <img src={g.image_url} alt={g.name} className="w-10 h-10 rounded-lg object-cover" />}
                      <div>
                        <p className="font-bold text-sm">{g.name}</p>
                        <p className="text-blue-600">Total: {gp.length} | Active: {activeCount} | Disabled: {gp.length - activeCount}</p>
                      </div>
                    </div>
                    <span className="font-bold">From {minPrice}</span>
                  </div>
                ) : null;
              })()}

              <div className="space-y-2">
                <p className="text-xs text-slate-600">{matches.length} matching packages</p>
                {!pending && !matches.length && !problem && <p>No packages match this selection.</p>}
                {matches.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-[#FF4FA3]/20 flex flex-wrap gap-2 justify-between items-center text-sm">
                    <div>
                      <PackageIcon slug={p.games?.slug ?? games.find(g => g.id === p.game_id)?.slug} />
                      <span className="font-semibold text-slate-900">{p.name}</span>
                      {(p.games?.name || games.find(g => g.id === p.game_id)?.name) && <span className="ml-2 text-xs text-slate-500">({p.games?.name || games.find(g => g.id === p.game_id)?.name})</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-[#FF4FA3]">
                        {p.is_available === false
                          ? 'Disabled'
                          : Number.isFinite(Number(p.selling_price))
                          ? `$${Number(p.selling_price).toFixed(2)}`
                          : 'No packages'}
                      </span>
                      {!p.providerManaged && !p.sku?.startsWith('api:') && <span className="text-xs text-amber-700">Needs delivery package</span>}
                      {p.providerManaged && <span className="text-xs text-slate-500">{p.customized ? 'Customized' : 'Provider'}</span>}
                      <button type="button" onClick={() => { setStatusMsg(''); setEditing(p); }}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold bg-blue-100 text-blue-800 hover:bg-blue-200">Edit</button>
                      <button type="button" disabled={!p.providerManaged && !p.sku && p.is_available === false} onClick={() => handleToggleProduct(p.id)} className="text-xs text-emerald-700 hover:underline disabled:opacity-40">
                        {p.is_available !== false ? 'Disable' : 'Enable'}
                      </button>
                      {!p.providerManaged && <>
                        <button type="button" onClick={() => handleDuplicateProduct(p.id)} className="text-xs text-purple-600 hover:underline">Duplicate</button>
                        <button type="button" onClick={() => handleDeleteProduct(p.id)} className="text-xs text-red-600 hover:underline">Delete</button>
                      </>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : <Records key={activeTab + refresh} section={activeTab} />}
      </main>
    </div>
  );
}

function Records({ section }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    api.get('/admin/records/' + section).then(r => setRows(r.data.data))
      .catch(e => setError(e.response?.data?.message || e.message));
  }, [section]);
  if (error) return <p role="alert">{error}</p>;
  if (!rows) return <p>Loading records...</p>;
  const visible = rows.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase()));
  return <section className="glass-card p-5 space-y-4 text-slate-900">
    <h2 className="font-bold">{SIDEBAR_ITEMS.find(i => i.id === section).label} ({rows.length})</h2>
    <input className="input-kawaii" placeholder="Search latest 200 records" value={query} onChange={e => setQuery(e.target.value)} />
    {!visible.length ? <p>{rows.length ? 'No matches.' : 'No records yet.'}</p> :
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr>{Object.keys(rows[0]).map(k => <th className="p-2 capitalize" key={k}>{k.replaceAll('_',' ')}</th>)}</tr></thead>
        <tbody>{visible.map((row,i) => <tr className="border-t" key={i}>
          {Object.entries(row).map(([key,value]) => <td className="p-2 break-words" key={key}>
            {key === 'support_messages' && Array.isArray(value) ? value.map((m,j) => <p key={j} className="min-w-48">{m.message}</p>) :
              value == null ? '-' : key.endsWith('_at') ? new Date(value).toLocaleString() :
              typeof value === 'object' ? Object.entries(value).map(([k,v]) => <div key={k}><b>{k}</b> {String(v)}</div>) : String(value)}
          </td>)}
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
