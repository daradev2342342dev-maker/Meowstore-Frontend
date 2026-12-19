import { Link, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { User, ShoppingBag, Bell, Shield, LifeBuoy } from '../icons';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function CustomerDashboard() {
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState('overview');
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setPending(true);
    setError('');
    const sections = [
      ['orders', setOrders], ['notifications', setNotifications], ['support/tickets', setTickets],
    ];
    Promise.allSettled(sections.map(([path]) => api.get('/' + path + '/my'))).then(results => {
      if (!active) return;
      const failed = [];
      results.forEach((result,i) => {
        const [path, update] = sections[i];
        update(result.status === 'fulfilled' ? result.value.data.data : []);
        if (result.status === 'rejected') failed.push(path);
      });
      if (failed.length) setError('Could not load ' + failed.join(', ') + '. Please retry.');
      setPending(false);
    });
    return () => { active = false; };
  }, [user, refresh]);

  async function markRead(id) {
    try {
      await api.patch('/notifications/' + id + '/read');
      setNotifications(rows => rows.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch { setError('Could not mark this notification as read.'); }
  }

  if (loading) return <p className="p-8">Loading account...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (pending) return <p className="p-8">Loading dashboard...</p>;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-6">
      <aside className="glass-card p-4 space-y-2 h-fit">
        {[
          { id: 'overview', label: 'Overview', icon: User },
          { id: 'orders', label: 'My Orders', icon: ShoppingBag },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'security', label: 'Account Security', icon: Shield },
          { id: 'support', label: 'Support Tickets', icon: LifeBuoy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                tab === item.id ? 'bg-[#FF4FA3] text-white' : 'text-slate-700 hover:bg-[#FF4FA3]/15'
              }`}
            >
              <Icon className="w-4 h-4" /> {item.label}
            </button>
          );
        })}
      </aside>

      <section className="md:col-span-3 glass-card p-6 space-y-4">
        <div className="flex items-center gap-3 text-sm">
          <button onClick={() => setRefresh(n => n + 1)} className="text-blue-700 underline">Refresh</button>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>
        {tab === 'overview' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">Welcome, {profile?.full_name || user?.email || 'Gamer'}!</h1>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-[#FF4FA3]/25">
                <p className="text-xs text-slate-700">Total Orders</p>
                <p className="text-2xl font-bold text-pink-700">{orders.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-[#FF4FA3]/25">
                <p className="text-xs text-slate-700">Unread Notifications</p>
                <p className="text-2xl font-bold text-[#A855F7]">{notifications.filter((n) => !n.is_read).length}</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">My Orders</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-700">No orders yet.</p>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl bg-slate-50 border border-[#FF4FA3]/20 flex justify-between items-center text-sm">
                  <div>
                    <Link className="font-bold text-blue-700 underline break-all" to={'/track-order?order=' + encodeURIComponent(o.order_number)}>{o.order_number}</Link>
                    <p className="text-xs text-slate-700">{o.games?.name} — {o.products?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">${Number(o.total_amount).toFixed(2)}</p>
                    <span className="text-xs text-pink-700">{o.topup_status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-700">No notifications.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-[#FF4FA3]/20 text-sm">
                  <p className="font-semibold">{n.title}</p>
                  {!n.is_read && <button type="button" className="text-blue-700 underline" onClick={() => markRead(n.id)}>Mark read</button>}
                  <p className="text-xs text-slate-700">{n.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-2 text-sm">
            <h2 className="font-display text-xl font-bold">Account Security</h2>
            <p className="text-slate-700">Email: {user?.email}</p>
            <Link className="text-blue-700 underline" to="/forgot-password">Request a password reset</Link>
          </div>
        )}

        {tab === 'support' && (
          <div className="space-y-2 text-sm">
            <h2 className="font-display text-xl font-bold">Support Tickets</h2>
            <Link className="text-blue-700 underline" to="/contact">Open a new support ticket</Link>
            {!tickets.length && <p>No tickets yet.</p>}
            {tickets.map(ticket => <article className="rounded-xl bg-slate-50 p-4" key={ticket.ticket_number}>
              <h3 className="font-semibold">{ticket.subject}</h3>
              <p>{ticket.ticket_number} &middot; {ticket.status}</p>
              {ticket.support_messages.map((m,i) => <p key={i} className="mt-2 break-words"><b>{m.is_staff_reply ? 'Support' : 'You'}</b> {m.message}</p>)}
            </article>)}
          </div>
        )}
      </section>
    </div>
  );
}
