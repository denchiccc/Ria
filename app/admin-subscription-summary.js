const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const counts = new Intl.NumberFormat('ru-RU');
const moscowMonth = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit',
});

async function fetchSubscriptionSummary(month, signal) {
  const url = '/api/service-billing/support/summary' + (month ? '?month=' + encodeURIComponent(month) : '');
  const response = await fetch(url, {cache: 'no-store', signal});
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Не удалось загрузить данные подписок.');
  return response.json();
}

export function installSubscriptionSummary({element, fetchSummary = fetchSubscriptionSummary}) {
  const panel = element('admin-finance'), field = element('admin-finance-month');
  const data = element('admin-finance-data'), status = element('admin-finance-status');
  const error = element('admin-finance-error'), mode = element('admin-finance-mode');
  const value = key => element('admin-finance-' + key);
  let pending = null, selectedMonth = '';

  function clear() {
    for (const name of ['active', 'monthly', 'half-yearly', 'yearly', 'purchases', 'purchases-monthly', 'purchases-half-yearly', 'purchases-yearly', 'net', 'received', 'refunded']) {
      value(name).textContent = '—';
    }
  }
  async function refresh() {
    if (panel.hidden) return;
    pending?.abort();
    const request = new AbortController();
    pending = request;
    clear();
    data.setAttribute('aria-busy', 'true');
    status.textContent = 'Загружаем сводку…';
    status.hidden = false;
    error.hidden = true;
    try {
      const summary = await fetchSummary(selectedMonth, request.signal);
      if (request.signal.aborted) return;
      if (!summary) {
        close();
        return;
      }
      const {active, purchases, cash} = summary;
      value('active').textContent = counts.format(active.total);
      value('monthly').textContent = counts.format(active.monthly);
      value('half-yearly').textContent = counts.format(active.halfYearly);
      value('yearly').textContent = counts.format(active.yearly);
      value('purchases').textContent = counts.format(purchases.total);
      value('purchases-monthly').textContent = counts.format(purchases.monthly);
      value('purchases-half-yearly').textContent = counts.format(purchases.halfYearly);
      value('purchases-yearly').textContent = counts.format(purchases.yearly);
      value('net').textContent = currency.format(cash.netKopecks / 100);
      value('received').textContent = currency.format(cash.receivedKopecks / 100);
      value('refunded').textContent = currency.format(cash.refundedKopecks / 100);
      const date = moscowMonth.formatToParts(new Date(summary.asOf));
      field.max = date.find(p => p.type === 'year').value + '-' + date.find(p => p.type === 'month').value;
      field.value = summary.month;
      field.disabled = false;
      mode.hidden = summary.mode !== 'test';
    } catch {
      if (request.signal.aborted) return;
      clear();
      error.textContent = 'Не удалось загрузить сводку. Нажмите «Обновить», чтобы попробовать ещё раз.';
      error.hidden = false;
    } finally {
      if (pending === request) {
        pending = null;
        status.hidden = true;
        data.setAttribute('aria-busy', 'false');
      }
    }
  }
  function close() {
    pending?.abort();
    pending = null;
    panel.hidden = true;
    mode.hidden = status.hidden = error.hidden = true;
    data.setAttribute('aria-busy', 'false');
    selectedMonth = field.value = '';
    field.disabled = true;
    clear();
  }
  field.onchange = () => {
    selectedMonth = field.value === field.max ? '' : field.value;
    return refresh();
  };
  return {
    open() { close(); panel.hidden = false; return refresh(); },
    refresh,
    close,
  };
}
