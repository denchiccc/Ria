const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
// Keep the same server request identity after an interrupted POST and after
// a reload. Only a confirmed terminal order releases it for a future attempt.
export function purchaseAttempts(storage, prefix = 'mebelview.script-shop.attempt.') {
  const current = new Map();
  function read(sku) {
    if (current.has(sku)) return current.get(sku);
    try {
      const entry = JSON.parse(storage?.getItem(prefix+sku) || 'null');
      if (uuid.test(entry?.key || '')) return entry;
    } catch {}
    return null;
  }
  function save(sku,entry) {
    current.set(sku,entry);
    try { storage?.setItem(prefix+sku,JSON.stringify(entry)); } catch {}
  }
  return {
    key(sku) {
      const entry = read(sku) || {key:crypto.randomUUID(),orderId:null};
      save(sku,entry);
      return entry.key;
    },
    identify(sku,orderId) {
      const entry = read(sku);
      if (entry) save(sku,{...entry,orderId});
    },
    complete(sku,orderId) {
      if (!orderId || read(sku)?.orderId !== orderId) return;
      current.delete(sku);
      try { storage?.removeItem(prefix+sku); } catch {}
    },
  };
}

export function checkoutTarget(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  const trusted = ['yookassa.ru','yoomoney.ru'].some(host => url.hostname === host || url.hostname.endsWith('.'+host));
  return trusted && url.protocol === 'https:' && !url.username && !url.password && !url.port ? url.href : null;
}

