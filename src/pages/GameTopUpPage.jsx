import PackageIcon from '../PackageIcon';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles, Tag, ShieldCheck, AlertCircle } from '../icons';
import { api, getCatalog } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import meowMascot from '../assets/meow-mascot.jpg';

export default function GameTopUpPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playerInfo, setPlayerInfo] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ABA_KHQR');
  const [email, setEmail] = useState(user?.email || '');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [idCheckResult, setIdCheckResult] = useState(null);
  const [checkingId, setCheckingId] = useState(false);

  async function handleCheckId() {
    if (checkingId) return;
    setCheckingId(true);
    setIdCheckResult(null);
    try {
      const res = await api.post(`/games/${slug}/verify-id`, playerInfo);
      const playerName =
        res.data.data?.nickname ||
        res.data.data?.username ||
        res.data.data?.name ||
        res.data.data?.display_name ||
        res.data.data?.raw?.username ||
        res.data.data?.raw?.display_name ||
        res.data.data?.raw?.name;
      const region = res.data.data?.region;
      setIdCheckResult({
        ok: res.data.verified === true,
        message: playerName
          ? `Player Name: ${playerName}${region ? ` (${region})` : ''}`
          : (res.data.message || 'User not found or invalid.'),
      });
    } catch (err) {
      setIdCheckResult({ ok: false, message: err.response?.data?.message || 'Invalid ID' });
    } finally {
      setCheckingId(false);
    }
  }

  useEffect(() => {
    let current = true;
    const packageId = new URLSearchParams(window.location.search).get('package');
    setLoading(true);
    setActiveCategory('ALL');
    setCouponCode('');
    setCouponDiscount(0);
    setCouponMsg('');
    setError('');
    setAcceptedTerms(false);
    setPlayerInfo({});
    setIdCheckResult(null);
    setSelectedProduct(null);
    getCatalog(`/games/${slug}`)
      .then((res) => {
        if (!current) return;
        setSelectedProduct(res.data.data?.products?.find(p => p.id === packageId && p.is_available !== false && p.can_top_up !== false) || null);
        setGame(res.data?.data || null);
      })
      .catch(() => current && setGame(null))
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [slug]);

  async function handleApplyCoupon() {
    if (!selectedProduct || !couponCode.trim()) return;
    setCouponMsg('');
    try {
      const res = await api.post('/coupons/validate', {
        code: couponCode.trim(),
        subtotal: selectedProduct.selling_price,
      });
      setCouponDiscount(res.data.data.couponDiscount);
      setCouponMsg(`Coupon applied! -$${res.data.data.couponDiscount.toFixed(2)}`);
    } catch (err) {
      setCouponDiscount(0);
      setCouponMsg(err.response?.data?.message || 'Invalid coupon');
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setError('');
    if (!selectedProduct) return setError('Please select a package in Step 2.');
    if (!idCheckResult?.ok) return setError('Check the username or player ID before paying.');
    if (!acceptedTerms) return setError('Please accept the Terms & Conditions.');

    const fields = game?.game_account_fields || [];
    for (const f of fields) {
      if (f.is_required && !playerInfo[f.field_key]?.trim()) {
        return setError(`Please enter ${f.field_label}.`);
      }
    }

    setSubmitting(true);
    try {
      const res = await api.post('/checkout', {
        productId: selectedProduct.id,
        quantity: 1,
        playerInfo,
        couponCode: couponDiscount > 0 ? couponCode.trim() : null,
        paymentMethodCode: paymentMethod,
        customerEmail: email || user?.email,
        customerId: user?.id || null,
      });
      const order = res.data.data;
      navigate(`/payment/${order.id}`, { state: { order } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create order.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-600">Loading game details...</div>;
  }

  if (!game) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-600">Game not found.</div>;
  }

  const products = (game.products || []).filter((p) => p.is_available !== false);
  const filteredProducts =
    activeCategory === 'ALL'
      ? products
      : products.filter((p) => {
          const pkgSlug = (p.product_packages?.slug || '').toLowerCase();
          const pType = (p.product_type || '').toLowerCase();
          return pkgSlug === activeCategory || pType.includes(activeCategory);
        });

  const finalTotal = selectedProduct
    ? Math.max(0, Number(selectedProduct.selling_price) - couponDiscount).toFixed(2)
    : '0.00';

  return (
    <form onSubmit={handleCheckout} className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Game Header */}
      <div className="glass-card p-6 flex flex-col sm:flex-row items-center gap-6">
        <img src={game.image_url || meowMascot} alt={game.name} className="w-24 h-24 rounded-2xl object-cover border border-[#FF4FA3]/40" />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-blue-800">{game.name}</h1>
          <p className="text-sm text-blue-600 mt-1">{game.description}</p>
        </div>
      </div>

      {/* STEP 1: ACCOUNT INFORMATION */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-[#FF4FA3] text-white font-bold flex items-center justify-center text-sm">1</span>
            <h2 className="font-display text-xl font-bold">Account Information</h2>
          </div>
          <button type="button" onClick={handleCheckId} disabled={checkingId} className="btn-outline-pink py-1.5 px-4 text-xs">
            {checkingId ? 'Checking...' : 'Check ID'}
          </button>
        </div>
        {idCheckResult && (
          <p className={`text-base sm:text-lg font-bold px-4 py-3 rounded-xl ${idCheckResult.ok ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
            {idCheckResult.message}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(game.game_account_fields || []).map((field) => (
            <div key={field.id} className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">
                {field.field_label} {field.is_required && <span className="text-[#FF4FA3]">*</span>}
              </label>
              <input
                type={field.field_type === 'number' ? 'number' : 'text'}
                required={field.is_required}
                placeholder={field.placeholder || ''}
                value={playerInfo[field.field_key] || ''}
                onChange={(e) => {
                  setPlayerInfo({ ...playerInfo, [field.field_key]: e.target.value });
                  setIdCheckResult(null);
                }}
                className="input-kawaii"
              />
            </div>
          ))}
        </div>
      </div>

      {/* STEP 2: SELECT PACKAGE */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-[#FF4FA3] text-white font-bold flex items-center justify-center text-sm">2</span>
            <h2 className="font-display text-xl font-bold">Select Package</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'popular', 'diamonds', 'weekly', 'monthly', 'special'].map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  activeCategory === cat ? 'bg-[#FF4FA3] text-white' : 'bg-white text-slate-700 border border-[#FF4FA3]/25'
                }`}
              >
                {cat.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-8 text-sm text-slate-500">
              {game.providerUnavailable ? 'Provider unavailable. Please try again later.' : game.providerEmpty ? 'The provider has no packages in stock for this game.' : 'No packages available for this selection.'}
            </div>
          ) : (
            filteredProducts.map((prod) => {
            const isSelected = selectedProduct?.id === prod.id;
            return (
              <button
                type="button"
                key={prod.id}
                disabled={prod.can_top_up === false}
                onClick={() => {
                  setSelectedProduct(prod);
                  setCouponDiscount(0);
                  setCouponMsg('');
                }}
                className={`p-4 rounded-2xl text-left transition-all border relative ${
                  isSelected
                    ? 'bg-pink-50 border-[#FF4FA3] shadow-neon-pink'
                    : 'bg-white border-[#FF4FA3]/20 hover:border-[#FF4FA3]/50'
                }`}
              >
                {isSelected && <CheckCircle2 className="w-5 h-5 text-[#FF4FA3] absolute top-3 right-3" />}
                {prod.can_top_up === false && <span className="text-xs text-amber-800">Unavailable</span>}
                <p className="font-bold text-sm"><PackageIcon slug={slug} />{prod.name}</p>
                <p className="text-xs text-slate-600 mt-0.5">{prod.currency_amount}</p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-[#FF4FA3]">${Number(prod.selling_price).toFixed(2)}</span>
                  {Number(prod.original_price) > Number(prod.selling_price) && (
                    <span className="text-xs line-through text-slate-600">${Number(prod.original_price).toFixed(2)}</span>
                  )}
                </div>
              </button>
            );
          })
          )}
        </div>
      </div>

      {/* STEP 3: ORDER SUMMARY */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-[#FF4FA3] text-white font-bold flex items-center justify-center text-sm">3</span>
          <h2 className="font-display text-xl font-bold">Order Summary & Payment</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Payment Method</label>
              <div className="grid grid-cols-1 gap-3">
                {[
                  { code: 'ABA_KHQR', label: 'ABA KHQR' },
                ].map((pm) => (
                  <button
                    type="button"
                    key={pm.code}
                    onClick={() => setPaymentMethod(pm.code)}
                    className={`p-3 rounded-xl border text-sm font-semibold transition flex items-center justify-center ${
                      paymentMethod === pm.code
                        ? 'bg-[#FF4FA3]/15 border-[#FF4FA3]'
                        : 'bg-white border-[#FF4FA3]/25'
                    }`}
                  >
                    <img src="/images/aba-pay.png" alt={pm.label} className="h-8 w-auto object-contain rounded" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-blue-200 rounded-2xl p-5 space-y-3 text-sm text-blue-800">
            <div className="flex justify-between">
              <span className="text-blue-600">Game</span>
              <span className="font-semibold">{game.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-600">Package</span>
              <span className="font-semibold">
                {selectedProduct && <PackageIcon slug={slug} />}
                {selectedProduct ? selectedProduct.name : 'Not selected'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-600">Coupon Discount</span>
              <span className="text-blue-600">-${couponDiscount.toFixed(2)}</span>
            </div>
            <div className="border-t border-blue-200 pt-3 flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-blue-600">${finalTotal}</span>
            </div>

            <label className="flex items-center gap-2 text-xs text-blue-700 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="accent-blue-600"
              />
              I agree to the Terms & Conditions and confirm my Player ID is correct.
            </label>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            <button type="submit" disabled={submitting || !selectedProduct} className="btn-neon w-full mt-2 disabled:opacity-60">
              {submitting ? 'Creating Order...' : 'PAY NOW!'}
            </button>
            <p className="text-[11px] text-center text-blue-600">
              Secured by ABA PayWay & KHQR
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
