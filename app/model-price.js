// Store money as integer kopecks; both forms and the API use the same limits.
export function priceKopecks(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{1,9}(?:[.,]\d{1,2})?$/.test(value.trim())) throw new Error('Введите стоимость от 0 до 999 999 999,99 ₽, не более двух знаков после запятой.');
  const [roubles, fraction = ''] = value.trim().replace(',', '.').split('.');
  return Number(roubles) * 100 + Number(fraction.padEnd(2, '0'));
}
export const formatPrice = value => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: value % 100 ? 2 : 0 }).format(value / 100);
