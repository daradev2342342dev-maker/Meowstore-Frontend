import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Search, PackageCheck, Clock } from '../icons';
import { api } from '../services/api';

export default function OrderTrackingPage() {
  const [params, setParams] = useSearchParams();
  const reference = params.get('order')?.trim() || '';
  const [orderNumber, setOrderNumber] = useState(reference);
  const [retry, setRetry] = useState(0);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleTrack(e) {
    e.preventDefault();
    if (!orderNumber.trim()) return;
    if (orderNumber.trim() === reference) setRetry(n => n + 1);
    else setParams({ order: orderNumber.trim() });
  }

  useEffect(() => {
    setOrderNumber(reference);
    setOrder(null);
    setError('');
    setLoading(Boolean(reference));
    if (!reference) return;
    let active = true;
    let timer;
    async function refresh() {
      try {
        const res = await api.get('/tracking/' + encodeURIComponent(reference));
        if (!active) return;
        const next = res.data.data;
        setOrder(next);
        if (next.payment_status === 'PENDING' || next.topup_status === 'PROCESSING') {
          timer = setTimeout(refresh, 15000);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Unable to check this order. Try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    timer = setTimeout(refresh, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [reference,retry]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-display text-3xl font-bold">Track Your Order</h1>
        <p className="text-sm text-slate-600">Enter your MEOW STORE Order ID (e.g. MEOW-261216-XXXXX)</p>
      </div>

      <form onSubmit={handleTrack} className="glass-card p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Enter Order ID..."
          className="input-kawaii"
        />
        <button type="submit" disabled={loading} className="btn-neon shrink-0">
          <Search className="w-4 h-4" /> {loading ? 'Searching...' : 'Track'}
        </button>
      </form>

      {error && <div className="glass-card p-6 text-center text-red-700 text-sm">{error}</div>}

      {order && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex flex-wrap gap-2 items-center justify-between border-b border-[#FF4FA3]/20 pb-4">
            <div>
              <p className="text-xs text-slate-600">Order Number</p>
              <p className="font-bold text-lg break-all text-pink-700">{order.order_number}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF4FA3]/20 text-pink-700 border border-[#FF4FA3]/40">
              {order.topup_status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-600 text-xs">Game</p>
              <p className="font-semibold">{order.games?.name}</p>
            </div>
            <div>
              <p className="text-slate-600 text-xs">Package</p>
              <p className="font-semibold">{order.products?.name}</p>
            </div>
            <div>
              <p className="text-slate-600 text-xs">Player ID (Masked)</p>
              <p className="font-semibold">{order.player_info?.player_id || '-'}</p>
            </div>
            <div>
              <p className="text-slate-600 text-xs">Amount</p>
              <p className="font-semibold">${Number(order.total_amount).toFixed(2)} {order.currency}</p>
            </div>
            <div>
              <p className="text-slate-600 text-xs">Payment Status</p>
              <p className="font-semibold flex items-center gap-1"><PackageCheck className="w-4 h-4 text-[#FF4FA3]" /> {order.payment_status}</p>
            </div>
            <div>
              <p className="text-slate-600 text-xs">Created At</p>
              <p className="font-semibold flex items-center gap-1"><Clock className="w-4 h-4 text-[#A855F7]" /> {new Date(order.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
