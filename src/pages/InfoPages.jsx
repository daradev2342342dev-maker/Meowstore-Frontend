import { useEffect, useState } from 'react';
import TelegramSupport from '../TelegramSupport';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Download, QrCode, AlertTriangle, Send } from '../icons';
import { api, getCatalog } from '../services/api';

export function PromotionsPage() {
  const [promos, setPromos] = useState([]);
  useEffect(() => {
    getCatalog('/promotions').then((r) => setPromos(r.data?.data || [])).catch(() => {});
  }, []);
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold">Special Promotions</h1>
      {promos.length === 0 ? (
        <div className="glass-card p-8 text-slate-600">No active promotions right now. Check back soon!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {promos.map((p) => (
            <div key={p.id} className="glass-card p-6 space-y-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF4FA3]/20 text-[#FF4FA3]">{p.discount_text || 'PROMO'}</span>
              <h2 className="font-bold text-xl">{p.title}</h2>
              <p className="text-sm text-slate-600">{p.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DownloadKhqr({ payment, reference }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    let source;
    try {
      const { data } = await api.post('/khqr/image', { qr: payment.qr_string }, { responseType: 'arraybuffer' });
      source = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' }));
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      const scale = 1800 / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('PNG export failed');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(png);
      link.download = 'ABA-KHQR-' + String(reference).replace(/[^a-z0-9_-]/gi, '_') + '.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setFailed(true);
    } finally {
      if (source) URL.revokeObjectURL(source);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" className="btn-neon" disabled={busy} onClick={download}>
        <Download className="w-4 h-4" /> {busy ? 'Preparing image...' : 'Download KHQR (PNG)'}
      </button>
      {failed && <p role="alert" className="text-sm text-red-600">Download failed. Try again or open the full-size image above.</p>}
    </div>
  );
}

export function PaymentPage() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const order = state?.order?.id === orderId ? state.order : null;
  const [pollError, setPollError] = useState('');
  const [paymentData, setPaymentData] = useState(null);
  const [status, setStatus] = useState('pending');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!order) return;
    // Cancel the preliminary mount before it can create a duplicate payment.
    const start = setTimeout(() => initiateCutLuy(), 0);
    return () => clearTimeout(start);
  }, [order?.id]);

  useEffect(() => {
    const finished = (payment, delivery) => ['expired','failed'].includes(payment) ||
      (payment === 'paid' && ['SUCCESS','FAILED','MANUAL_REVIEW'].includes(delivery));
    if (!paymentData?.id || finished(status, paymentData.topup_status)) return;
    let stopped = false;
    let delay = 3000;
    let timer = setTimeout(checkStatus, delay);
    async function checkStatus() {
      try {
        const res = await api.get('/khqr/cutluy-status/' + encodeURIComponent(paymentData.id));
        if (stopped) return;
        setPollError('');
        const data = res.data?.data;
        if (data?.status) setStatus(data.status);
        if (data?.topup_status) {
          setPaymentData(prev => ({ ...prev, topup_status: data.topup_status }));
        }
        if (finished(data?.status, data?.topup_status)) return;
        delay = data?.status === 'paid' ? 10000 : 3000;
      } catch (err) {
        if (stopped) return;
        setPollError('Unable to confirm payment yet. We will retry. Please do not pay twice.');
        const retryAfter = Number(err.response?.headers?.['retry-after']) || 0;
        delay = Math.max(retryAfter * 1000, Math.min(delay * 2, 30000));
      }
      if (!stopped) timer = setTimeout(checkStatus, delay);
    }
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [paymentData?.id, paymentData?.topup_status, status]);

  async function initiateCutLuy() {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/khqr/cutluy-create', {
        referenceId: order.order_number,
      });
      setPaymentData(res.data.data);
      setStatus(res.data.data?.status || 'pending');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate KHQR.');
    } finally {
      setLoading(false);
    }
  }

  if (!order) return <div className="max-w-lg p-8 mx-auto text-center space-y-4">
    <p>Open your original checkout or use your order number to check payment.</p>
    <Link className="btn-neon" to="/track-order">Check payment</Link>
  </div>;

  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 sm:py-12">
      <div className="glass-card p-3 sm:p-6 space-y-5 text-center">
        <h1 className="font-display text-2xl font-bold text-blue-800">{status === 'paid' ? 'Payment received' : 'Scan ABA KHQR to Pay'}</h1>
        {order && (
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-sm space-y-1 text-blue-800">
            <p>Order: <span className="font-bold">{order.order_number}</span></p>
            <p>Total: <span className="font-bold">${Number(order.total_amount).toFixed(2)} {order.currency}</span></p>
          </div>
        )}
        {pollError && <p role="alert" className="text-amber-800">{pollError}</p>}
        {status === 'paid' && <Link className="text-blue-700 underline" to={'/track-order?order=' + encodeURIComponent(order.order_number)}>Check delivery</Link>}
        {loading && <p className="text-sm text-blue-600">Generating live KHQR...</p>}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2 text-left">
            <AlertTriangle className="w-5 h-5 shrink-0" /> {error}
          </div>
        )}
        {status === 'paid' ? (
          <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
            {paymentData?.topup_status === 'SUCCESS'
              ? 'Payment received. Your top-up has been sent.'
              : paymentData?.topup_status === 'MANUAL_REVIEW' || paymentData?.topup_status === 'FAILED'
                ? 'Payment received. The top-up needs a manual check.'
                : 'Payment Received! Your top-up is being processed.'}
          </div>
        ) : status === 'expired' || status === 'failed' ? (
          <div className="p-6 rounded-xl bg-orange-50 border border-orange-200 text-orange-700 font-bold">
            Payment {status}. Please create a new order.
          </div>
        ) : paymentData?.qr_svg_url ? (
          <div className="space-y-3">
            <a
              href={paymentData.qr_svg_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm font-semibold text-blue-700"
            >
              <img
                src={paymentData.qr_svg_url}
                alt="ABA KHQR payment card"
                className="block w-full h-auto object-contain bg-white"
              />
              <span className="underline underline-offset-4">OPEN ABAKHQR</span>
            </a>
            <DownloadKhqr payment={paymentData} reference={order?.order_number || orderId} />
            <p className="text-xs text-blue-600">Scan with ABA Mobile or any KHQR banking app</p>
          </div>
        ) : (
          <button onClick={initiateCutLuy} disabled={loading} className="btn-neon">
            <QrCode className="w-4 h-4" /> Generate KHQR
          </button>
        )}
      </div>
    </div>
  );
}

export function PaymentResultPage() {
  const [params] = useSearchParams();
  const reference = params.get('order') || params.get('reference_id');
  const target = reference ? '/track-order?order=' + encodeURIComponent(reference) : '/track-order';
  return <Navigate replace to={target} />;
}

export function ContactPage() {
  const [form, setForm] = useState({ customerEmail: '', subject: '', message: '' });
  const [status, setStatus] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/support/tickets', form);
      setStatus(`Ticket ${res.data.data.ticket_number} created! We will reply shortly.`);
      setForm({ customerEmail: '', subject: '', message: '' });
    } catch (err) {
      setStatus(err.response?.data?.message || 'Failed to submit ticket.');
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-4">
        <h1 className="font-display text-3xl font-bold">Contact Support</h1>
        <TelegramSupport />
        {status && <p className="text-xs text-[#FF80CE] bg-[#FF4FA3]/15 p-3 rounded-xl">{status}</p>}
        <input type="email" required placeholder="Your Email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} className="input-kawaii" />
        <input type="text" required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-kawaii" />
        <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-kawaii" />
        <button type="submit" className="btn-neon"><Send className="w-4 h-4" /> Send Message</button>
      </form>
    </div>
  );
}

export function StaticInfoPage({ title, children }) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="glass-card p-8 space-y-4">
        <h1 className="font-display text-3xl font-bold text-blue-800">{title}</h1>
        <div className="text-sm text-blue-600 space-y-3 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display text-6xl font-bold text-[#FF4FA3]">404</h1>
      <p className="text-[#FFD6EA]/80">Oops! This page got lost in the neon void.</p>
      <Link to="/" className="btn-neon">Back to Home</Link>
    </div>
  );
}
