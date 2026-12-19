import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';

export function DeliveryOptions({ products, gameId, current }) {
  const used = new Set(products.filter(p => p.id !== current?.id && p.sku).map(p => p.sku));
  const options = products.filter(p => p.game_id === gameId && p.providerManaged &&
    p.is_available !== false && !used.has(p.id) && p.id.length <= 100);
  return <>
    <option value="">{!gameId ? 'Select a game first' : options.length ? 'Select delivery package' : 'No linked packages available'}</option>
    {options.map(p => <option key={p.id} value={p.id}>{p.name} ({p.provider_product_code})</option>)}
  </>;
}

export default function PackageEditor({ product, games, products, onCancel, onSave }) {
  const [gameId,setGameId] = useState(product.game_id);
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const provider = product.providerManaged;
  const endpoint = '/admin/products/' + encodeURIComponent(product.id);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function save(reset, form) {
    if (reset && !window.confirm('Restore all provider defaults, including price and availability?')) return;
    setError('');
    setBusy(true);
    try {
      let result;
      if (reset) {
        result = await api.delete(endpoint + '/overrides');
      } else {
        const values = new FormData(form);
        const patch = {};
        for (const [key, raw] of values) {
          if (key === 'is_available') continue;
          const numeric = ['cost_price', 'selling_price', 'original_price', 'display_order', 'quantity', 'bonus_quantity'].includes(key);
          const value = numeric ? (raw === '' ? null : Number(raw)) : raw.trim();
          if (String(value ?? '') !== String(product[key] ?? '')) patch[key] = value;
        }
        if (!provider && !('currency_amount' in patch) &&
            ['quantity', 'bonus_quantity', 'product_type', 'region'].some(key => key in patch)) {
          const updated = { ...product, ...patch };
          const total = Number(updated.quantity || 0) + Number(updated.bonus_quantity || 0);
          patch.currency_amount = total ? [total, updated.product_type, updated.region].join(' ') : '';
        }
        if (values.has('is_available') !== (product.is_available !== false)) {
          patch.is_available = values.has('is_available');
        }
        if (!Object.keys(patch).length) return onCancel();
        result = await api.put(endpoint, patch);
      }
      onSave(result.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this package. Try again.');
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="package-title" onCancel={e => busy ? e.preventDefault() : onCancel()}
      className="m-auto w-[94vw] max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl backdrop:bg-slate-950/60 text-slate-900">
      <form className="p-5 sm:p-7 space-y-5" onSubmit={e => { e.preventDefault(); save(false, e.currentTarget); }}>
        <header>
          <h2 id="package-title" className="text-xl font-bold">Edit package</h2>
          {provider && <p className="mt-1 text-sm text-slate-600">Provider code {product.provider_product_code}. Changes apply only to this store.</p>}
        </header>
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 text-sm font-semibold">
          <label>Game
            <select name="game_id" value={gameId} onChange={e => setGameId(e.target.value)} disabled={provider} className="input-kawaii mt-1 disabled:bg-slate-100">
              {games.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
          <label>Package name
            <input name="name" required maxLength={150} defaultValue={product.name} className="input-kawaii mt-1" />
          </label>
          {!provider && <label className="sm:col-span-2">Provider package to deliver
            <select key={gameId} required name="sku" defaultValue={product.sku || ''} className="input-kawaii mt-1">
              <DeliveryOptions products={products} gameId={gameId} current={product} />
            </select>
          </label>}
          {!provider && <>
            <label>Product type<input required name="product_type" maxLength={50} defaultValue={product.product_type || 'Diamonds'} className="input-kawaii mt-1" /></label>
            <label>Region<input required name="region" maxLength={30} defaultValue={product.region || 'GLOBAL'} className="input-kawaii mt-1" /></label>
            <label>Quantity<input required type="number" min="0" name="quantity" defaultValue={product.quantity ?? 0} className="input-kawaii mt-1" /></label>
            <label>Bonus quantity<input required type="number" min="0" name="bonus_quantity" defaultValue={product.bonus_quantity ?? 0} className="input-kawaii mt-1" /></label>
          </>}
          <label>Amount label
            <input name="currency_amount" maxLength={100} defaultValue={product.currency_amount} className="input-kawaii mt-1" />
          </label>
          <label>Display order
            <input name="display_order" type="number" min="0" required defaultValue={product.display_order ?? 0} className="input-kawaii mt-1" />
          </label>
          <label>Selling price (USD)
            <input name="selling_price" required type="number" min="0.01" step="0.01" defaultValue={product.selling_price} className="input-kawaii mt-1" />
          </label>
          <label>Original price (USD)
            <input name="original_price" type="number" min="0.01" step="0.01" defaultValue={product.original_price} className="input-kawaii mt-1" />
          </label>
          <label>Cost (USD)
            <input name="cost_price" disabled={provider} required type="number" min="0" step="0.01" defaultValue={product.cost_price ?? 0} className="input-kawaii mt-1 disabled:bg-slate-100" />
          </label>
          <label className="flex items-center gap-2">
            <input name="is_available" type="checkbox" defaultChecked={product.is_available !== false} className="accent-pink-600 w-4 h-4" />
            Available in store
          </label>
        </fieldset>
        {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
        <div className="flex flex-wrap gap-3 items-center justify-end text-sm">
          {provider && product.customized && <button className="mr-auto text-blue-700 underline" type="button" disabled={busy}
            onClick={() => save(true)}>Restore defaults</button>}
          <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" disabled={busy} className="btn-neon">{busy ? 'Saving...' : 'Save changes'}</button>
        </div>
      </form>
    </dialog>
  );
}
