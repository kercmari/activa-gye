/** Monto en dólares con coma decimal y punto de miles: 12.5 → "$12,50", 1234 → "$1.234,00". */
export function formatMoney(amount: number): string {
  const [entero, decimales] = amount.toFixed(2).split('.');
  return `$${entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimales}`;
}

/** Precio de plan para mostrar: "$40", "$9,50". */
export function formatPrecio(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2).replace('.', ',')}`;
}
