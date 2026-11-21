/**
 * Modul kalkulasi transaksi Jenaka Coffee POS.
 * Menggunakan nilai integer Rupiah tanpa pecahan.
 */

export const TAX_RATE = 0.10; // 10% PB1 tax

export interface CalculationResult {
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
}

/**
 * Menghitung subtotal, pajak 10%, dan grand total dari daftar harga item.
 */
export function calculateTotals(items: { subtotal_price: number }[]): CalculationResult {
  const subtotal = items.reduce((sum, item) => sum + (item.subtotal_price || 0), 0);
  const taxAmount = Math.round(subtotal * TAX_RATE);
  const grandTotal = subtotal + taxAmount;

  return {
    subtotal,
    taxAmount,
    grandTotal,
  };
}

/**
 * Menghitung kembalian uang tunai.
 */
export function calculateChange(cashReceived: number, grandTotal: number): number {
  return Math.max(0, cashReceived - grandTotal);
}

/**
 * Format angka ke format mata uang Rupiah (contoh: Rp18.000)
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
