"use client";

import React, { useState } from "react";
import { QrCode, X, Check, AlertCircle, Banknote, ShieldAlert } from "lucide-react";
import { PaymentMethod, OrderType } from "@/types";
import { formatRupiah, calculateChange } from "@/lib/utils/calculations";

interface PaymentCheckoutModalProps {
  orderNumber: string;
  customerName: string;
  orderType: OrderType;
  grandTotal: number;
  onClose: () => void;
  onConfirmPayment: (paymentDetails: {
    paymentMethod: PaymentMethod;
    cashReceived: number;
    changeGiven: number;
  }) => Promise<void>;
}

export default function PaymentCheckoutModal({
  orderNumber,
  customerName,
  orderType,
  grandTotal,
  onClose,
  onConfirmPayment,
}: PaymentCheckoutModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [cashReceived, setCashReceived] = useState<number>(grandTotal);
  const [qrisSimulatedSuccess, setQrisSimulatedSuccess] = useState<boolean>(false);
  const [printReceipt, setPrintReceipt] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Calculate change for cash
  const changeGiven = calculateChange(cashReceived, grandTotal);
  const isCashSufficient = cashReceived >= grandTotal;

  // Quick tender presets
  const quickTenderOptions = [
    grandTotal,
    Math.ceil(grandTotal / 50000) * 50000 || 50000,
    100000,
  ].filter((v, idx, arr) => v >= grandTotal && arr.indexOf(v) === idx);

  const handleConfirm = async () => {
    setErrorMessage(null);

    if (paymentMethod === "CASH" && !isCashSufficient) {
      setErrorMessage("Nominal uang yang diterima kurang dari total tagihan.");
      return;
    }

    if (paymentMethod === "QRIS" && !qrisSimulatedSuccess) {
      setErrorMessage("Silakan tekan tombol 'Simulasi Pembayaran Berhasil' terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmPayment({
        paymentMethod,
        cashReceived: paymentMethod === "CASH" ? cashReceived : grandTotal,
        changeGiven: paymentMethod === "CASH" ? changeGiven : 0,
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memproses transaksi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
      <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-3.5 sm:p-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-jenaka-navy">Select Payment Method</h2>
            <p className="text-[11px] sm:text-xs text-jenaka-muted font-medium">
              Order {orderNumber} • Customer: {customerName || "Pelanggan"} •{" "}
              {orderType === "DINE_IN" ? "Dine-in" : "Takeaway"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1 text-xs">
          {/* Total Amount Due Display */}
          <div className="p-4 bg-jenaka-navy/5 border border-jenaka-navy/20 rounded-xl flex items-center justify-between shadow-xs">
            <span className="font-extrabold uppercase tracking-wider text-jenaka-navy text-[11px]">
              Total Amount Due
            </span>
            <span className="text-2xl font-black text-jenaka-navy">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("CASH");
                setErrorMessage(null);
              }}
              className={`p-3 border rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                paymentMethod === "CASH"
                  ? "border-2 border-jenaka-navy bg-jenaka-navy text-white shadow-xs"
                  : "border-jenaka-border bg-white text-jenaka-charcoal hover:border-jenaka-navy/40"
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Cash (Tunai)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod("QRIS");
                setErrorMessage(null);
              }}
              className={`p-3 border rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                paymentMethod === "QRIS"
                  ? "border-2 border-jenaka-navy bg-jenaka-navy text-white shadow-xs"
                  : "border-jenaka-border bg-white text-jenaka-charcoal hover:border-jenaka-navy/40"
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>QRIS (Demo Simulasi)</span>
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-jenaka-red text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-jenaka-red" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. CASH PAYMENT SECTION */}
          {paymentMethod === "CASH" && (
            <div className="p-4 bg-white border border-jenaka-border rounded-xl space-y-4 shadow-xs">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-jenaka-navy uppercase tracking-wider">
                  Cash Received (Rp)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(Number(e.target.value))}
                    className="w-full pl-3 pr-10 py-2.5 bg-jenaka-bg/40 border border-jenaka-border rounded-lg text-sm font-bold text-jenaka-charcoal focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
                  />
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-bold text-jenaka-muted">
                    Rp
                  </span>
                </div>
              </div>

              {/* Quick Tender Buttons */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
                  Quick Tender
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickTenderOptions.map((amount, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCashReceived(amount)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                        cashReceived === amount
                          ? "bg-jenaka-navy text-white border-jenaka-navy"
                          : "bg-jenaka-bg/60 border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40"
                      }`}
                    >
                      {formatRupiah(amount)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Change (Kembalian) Box */}
              <div className="p-3.5 bg-jenaka-bg/60 border border-dashed border-jenaka-border rounded-xl flex items-center justify-between">
                <span className="font-bold text-jenaka-muted">Change (Kembalian):</span>
                <span
                  className={`text-lg font-black ${
                    isCashSufficient ? "text-jenaka-navy" : "text-jenaka-red"
                  }`}
                >
                  {isCashSufficient ? formatRupiah(changeGiven) : "Uang Kurang"}
                </span>
              </div>
            </div>
          )}

          {/* 2. QRIS SIMULATION SECTION */}
          {paymentMethod === "QRIS" && (
            <div className="p-5 bg-white border border-jenaka-border rounded-xl space-y-4 text-center shadow-xs">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-jenaka-orange-50 text-jenaka-orange-hover border border-jenaka-orange/20 rounded-full text-[11px] font-bold">
                <ShieldAlert className="w-3.5 h-3.5 text-jenaka-orange" />
                <span>Simulasi Pembayaran — Bukan QRIS Aktual</span>
              </div>

              {/* Dummy QR Box */}
              <div className="w-44 h-44 mx-auto border-2 border-dashed border-jenaka-border rounded-2xl flex flex-col items-center justify-center p-3 bg-jenaka-bg/40">
                <QrCode className="w-28 h-28 text-jenaka-navy" />
                <span className="text-[10px] text-jenaka-muted font-bold mt-1">
                  Scan QRIS to Pay
                </span>
              </div>

              <p className="text-[11px] text-jenaka-muted">
                {qrisSimulatedSuccess
                  ? "✓ Simulasi pembayaran sukses terverifikasi."
                  : "Menunggu kasir menekan tombol simulasi sukses di bawah..."}
              </p>

              <button
                type="button"
                onClick={() => setQrisSimulatedSuccess(true)}
                className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                  qrisSimulatedSuccess
                    ? "bg-emerald-600 text-white"
                    : "bg-jenaka-navy/10 border border-jenaka-navy/20 text-jenaka-navy hover:bg-jenaka-navy/20"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {qrisSimulatedSuccess
                    ? "Pembayaran QRIS Berhasil Disimulasikan"
                    : "Simulate Payment Success"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-jenaka-bg/70 border-t border-jenaka-border p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs shrink-0">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-jenaka-muted hover:text-jenaka-charcoal">
            <input
              type="checkbox"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
              className="w-4 h-4 rounded border-jenaka-border text-jenaka-navy focus:ring-jenaka-navy accent-jenaka-navy"
            />
            <span>Digital Receipt</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-lg font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors text-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={
                isSubmitting ||
                (paymentMethod === "CASH" && !isCashSufficient) ||
                (paymentMethod === "QRIS" && !qrisSimulatedSuccess)
              }
              className="flex-2 sm:flex-none px-5 sm:px-6 py-2.5 bg-jenaka-orange hover:bg-jenaka-orange-hover text-white font-bold rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-center"
            >
              {isSubmitting ? "Menyimpan Transaksi..." : "Confirm & Complete Payment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
