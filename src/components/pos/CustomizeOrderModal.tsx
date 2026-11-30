"use client";

import React, { useState } from "react";
import { Coffee, X, Info, Plus, Minus, Utensils } from "lucide-react";
import { Product, ItemSize, SugarLevel, IceLevel, CartItem } from "@/types";
import { formatRupiah } from "@/lib/utils/calculations";
import { getProductImageUrl } from "@/lib/utils/productImages";
import { isFoodOrSnack } from "@/lib/utils/productCategory";

interface CustomizeOrderModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
  alreadyInCart?: number;
}

export default function CustomizeOrderModal({
  product,
  onClose,
  onAddToCart,
  alreadyInCart = 0,
}: CustomizeOrderModalProps) {
  const isFood = isFoodOrSnack(product);
  const trackStock = product.track_stock ?? false;
  const currentStock = product.stock_quantity ?? 0;
  const availableStock = trackStock ? Math.max(0, currentStock - alreadyInCart) : 999;
  const isSoldOut = trackStock && availableStock <= 0;

  const [size, setSize] = useState<ItemSize>("REGULAR");
  const [sugarLevel, setSugarLevel] = useState<SugarLevel>("100%");
  const [iceLevel, setIceLevel] = useState<IceLevel>("NORMAL");
  const [specialNotes, setSpecialNotes] = useState("");
  const [quantity, setQuantity] = useState(isSoldOut ? 0 : 1);

  // Calculate unit price based on selected size
  const unitPrice =
    size === "LARGE" && !product.is_regular_only
      ? product.price_large
      : product.price_regular;

  const subtotalPrice = unitPrice * quantity;

  const handleAdd = () => {
    const newItem: CartItem = {
      id: `${product.product_id}-${size}-${sugarLevel}-${iceLevel}-${Date.now()}`,
      product,
      size,
      sugar_level: sugarLevel,
      ice_level: iceLevel,
      special_notes: specialNotes.trim(),
      quantity,
      unit_price: unitPrice,
      subtotal_price: subtotalPrice,
    };
    onAddToCart(newItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto font-sans">
        {/* Header */}
        <div className="bg-jenaka-bg/70 border-b border-jenaka-border p-3.5 sm:p-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-jenaka-navy">Customize Order</h2>
            <p className="text-[11px] sm:text-xs text-jenaka-muted font-medium">{product.product_name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Product Summary Preview */}
          <div className="p-4 bg-white border border-jenaka-border rounded-xl flex items-center gap-4 shadow-xs">
            {getProductImageUrl(product) ? (
              <img
                src={getProductImageUrl(product)!}
                alt={product.product_name}
                className="w-16 h-16 rounded-xl object-cover border border-jenaka-border shrink-0"
              />
            ) : (
              <div className="w-14 h-14 bg-jenaka-bg border border-jenaka-border rounded-lg flex items-center justify-center shrink-0">
                <Coffee className="w-7 h-7 text-jenaka-navy" />
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-extrabold text-jenaka-navy text-sm">{product.product_name}</h3>
              <p className="text-jenaka-muted text-[11px] mt-0.5 line-clamp-1">
                {product.description || "Fresh specialty selection by Jenaka Coffee"}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="text-jenaka-orange font-bold text-xs">
                  {product.is_regular_only
                    ? `Regular: ${formatRupiah(product.price_regular)}`
                    : `R: ${formatRupiah(product.price_regular)} | L: ${formatRupiah(product.price_large)}`}
                </span>
                {trackStock && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      availableStock <= 0
                        ? "bg-red-50 text-red-700 border border-red-200"
                        : availableStock <= (product.low_stock_threshold ?? 5)
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {availableStock <= 0
                      ? "Sold Out"
                      : availableStock <= (product.low_stock_threshold ?? 5)
                      ? `Only ${availableStock} left`
                      : `${availableStock} in stock`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 1. SIZE / PORTION SELECTION */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-extrabold uppercase tracking-wider text-jenaka-navy text-[11px]">
                {isFood ? "Portion" : "Size"}
              </span>
              <div className="flex-1 border-t border-dashed border-jenaka-border"></div>
            </div>

            {isFood ? (
              <div className="p-3.5 border border-jenaka-border bg-jenaka-bg/60 rounded-xl flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-jenaka-navy text-amber-50 flex items-center justify-center">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-extrabold text-jenaka-navy text-sm">Standard Portion</span>
                    <p className="text-[10px] text-jenaka-muted">Default portion size</p>
                  </div>
                </div>
                <span className="font-extrabold text-jenaka-charcoal text-sm">
                  {formatRupiah(product.price_regular)}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {/* Regular Option */}
                <label
                  onClick={() => setSize("REGULAR")}
                  className={`p-3.5 border rounded-xl flex items-center justify-between cursor-pointer transition-all ${
                    size === "REGULAR"
                      ? "border-2 border-jenaka-navy bg-jenaka-navy/5 shadow-xs"
                      : "border-jenaka-border bg-white hover:border-jenaka-navy/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        size === "REGULAR" ? "border-jenaka-navy bg-jenaka-navy" : "border-jenaka-border"
                      }`}
                    >
                      {size === "REGULAR" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-jenaka-navy text-sm">Regular (R)</span>
                    </div>
                  </div>
                  <span className="font-bold text-jenaka-charcoal text-xs">
                    {formatRupiah(product.price_regular)}
                  </span>
                </label>

                {/* Large Option */}
                <label
                  onClick={() => {
                    if (!product.is_regular_only) setSize("LARGE");
                  }}
                  className={`p-3.5 border rounded-xl flex items-center justify-between transition-all ${
                    product.is_regular_only
                      ? "opacity-50 cursor-not-allowed bg-stone-100 border-dashed border-jenaka-border"
                      : size === "LARGE"
                      ? "border-2 border-jenaka-navy bg-jenaka-navy/5 shadow-xs cursor-pointer"
                      : "border-jenaka-border bg-white hover:border-jenaka-navy/40 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        size === "LARGE" ? "border-jenaka-navy bg-jenaka-navy" : "border-jenaka-border"
                      }`}
                    >
                      {size === "LARGE" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-jenaka-navy text-sm">Large (L)</span>
                    </div>
                  </div>
                  <span className="font-bold text-jenaka-charcoal text-xs">
                    {product.is_regular_only ? "—" : formatRupiah(product.price_large)}
                  </span>
                </label>
              </div>
            )}

            {/* Note for Regular-only products (Minuman) */}
            {!isFood && product.is_regular_only && (
              <div className="p-2.5 bg-jenaka-orange-50 border border-dashed border-jenaka-orange/40 rounded-lg flex items-center gap-2 text-[11px] text-jenaka-orange-hover">
                <Info className="w-4 h-4 shrink-0 text-jenaka-orange" />
                <span>
                  Special for <strong>{product.product_name}</strong>: Regular size only (
                  {formatRupiah(product.price_regular)}).
                </span>
              </div>
            )}
          </div>

          {/* 2. SUGAR & ICE LEVEL (Hanya untuk Minuman, Tersembunyi untuk Makanan/Snack) */}
          {!isFood && (
            <>
              {/* SUGAR LEVEL */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-jenaka-navy text-[11px]">
                    Sugar Level
                  </span>
                  <div className="flex-1 border-t border-dashed border-jenaka-border"></div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { level: "100%" as SugarLevel, title: "Normal Sugar", desc: "100%" },
                    { level: "50%" as SugarLevel, title: "Less Sugar", desc: "50%" },
                    { level: "0%" as SugarLevel, title: "No Sugar", desc: "0%" },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.level}
                      onClick={() => setSugarLevel(opt.level)}
                      className={`p-3 border rounded-xl text-center transition-all ${
                        sugarLevel === opt.level
                          ? "border-2 border-jenaka-navy bg-jenaka-navy/5 shadow-xs font-bold text-jenaka-navy"
                          : "border-jenaka-border bg-white hover:border-jenaka-navy/30 text-jenaka-charcoal font-semibold"
                      }`}
                    >
                      <div className="text-xs">{opt.title}</div>
                      <div className="text-[10px] text-jenaka-muted mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ICE LEVEL */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-jenaka-navy text-[11px]">
                    Ice Level
                  </span>
                  <div className="flex-1 border-t border-dashed border-jenaka-border"></div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { level: "NORMAL" as IceLevel, title: "Normal Ice" },
                    { level: "LESS" as IceLevel, title: "Less Ice" },
                    { level: "EXTRA" as IceLevel, title: "Extra Ice" },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.level}
                      onClick={() => setIceLevel(opt.level)}
                      className={`p-3 border rounded-xl text-center transition-all ${
                        iceLevel === opt.level
                          ? "border-2 border-jenaka-navy bg-jenaka-navy/5 shadow-xs font-bold text-jenaka-navy"
                          : "border-jenaka-border bg-white hover:border-jenaka-navy/30 text-jenaka-charcoal font-semibold"
                      }`}
                    >
                      <div className="text-xs">{opt.title}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 3. SPECIAL INSTRUCTIONS */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-extrabold uppercase tracking-wider text-jenaka-navy text-[11px]">
                Special Instructions
              </span>
              <div className="flex-1 border-t border-dashed border-jenaka-border"></div>
            </div>
            <textarea
              rows={2}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder={
                isFood
                  ? "Kitchen notes (e.g., sauce on the side, not spicy, extra spoon)..."
                  : "Notes for barista (e.g., less ice, extra thick foam)..."
              }
              className="w-full p-3 bg-white border border-jenaka-border rounded-xl text-xs text-jenaka-charcoal placeholder-jenaka-muted/60 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/30 focus:border-jenaka-navy"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-jenaka-bg/70 border-t border-jenaka-border p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          {/* Quantity Selector */}
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className="font-bold text-jenaka-muted text-xs">Qty:</span>
            <div className="flex items-center border border-jenaka-border rounded-lg bg-white overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                disabled={isSoldOut || quantity <= 1}
                className="p-2 sm:p-1.5 hover:bg-jenaka-bg text-jenaka-navy transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-3 py-1 font-extrabold text-sm text-jenaka-navy min-w-[36px] text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((prev) =>
                    trackStock ? Math.min(availableStock, prev + 1) : prev + 1
                  )
                }
                disabled={isSoldOut || (trackStock && quantity >= availableStock)}
                className="p-2 sm:p-1.5 hover:bg-jenaka-bg text-jenaka-navy transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-white border border-jenaka-border hover:bg-jenaka-bg rounded-lg text-xs font-bold text-jenaka-muted hover:text-jenaka-charcoal transition-colors text-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={isSoldOut || quantity <= 0}
              className={`flex-2 sm:flex-none px-5 sm:px-6 py-2.5 rounded-lg text-xs font-bold transition-colors shadow-sm flex items-center justify-center gap-2 ${
                isSoldOut || quantity <= 0
                  ? "bg-stone-300 text-stone-500 cursor-not-allowed shadow-none"
                  : "bg-jenaka-navy hover:bg-jenaka-navy-hover text-white"
              }`}
            >
              <span>{isSoldOut ? "Sold Out" : "Add to Order"}</span>
              {!isSoldOut && (
                <>
                  <span>•</span>
                  <span>{formatRupiah(subtotalPrice)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
