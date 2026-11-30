"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coffee,
  Search,
  Plus,
  Minus,
  Trash2,
  Clock,
  LogOut,
  ShoppingBag,
  Store,
  MonitorCheck,
  ShieldCheck,
  CheckCircle,
  History,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Product, Category, CartItem, OrderType, UserProfile } from "@/types";
import { calculateTotals, formatRupiah } from "@/lib/utils/calculations";
import { getProductImageUrl } from "@/lib/utils/productImages";
import { isFoodOrSnack } from "@/lib/utils/productCategory";
import CustomizeOrderModal from "@/components/pos/CustomizeOrderModal";
import PaymentCheckoutModal from "@/components/pos/PaymentCheckoutModal";
import DigitalReceiptModal, { ReceiptData } from "@/components/pos/DigitalReceiptModal";
import OrderHistoryModal from "@/components/pos/OrderHistoryModal";

export default function PosPage() {
  const router = useRouter();
  const supabase = createClient();

  // Authentication & Staff State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // Catalog Data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Cart & Order State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState<string>("");
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [orderNumber, setOrderNumber] = useState<string>("#001");
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Modals State
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrderHistoryOpen, setIsOrderHistoryOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

  // Clock
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Jakarta",
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(now)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  // Helper untuk mendapatkan nomor antrean harian sekuensial (#001, #002, dst.)
  const fetchNextQueueNumber = async (): Promise<string> => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Ambil transaksi terakhir hari ini untuk memastikan nomor urut selalu berurutan naik
      const { data: latestTodayTx } = await supabase
        .from("transactions")
        .select("ticket_number")
        .gte("created_at", today.toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      let nextQueueNum = 1;
      if (latestTodayTx && latestTodayTx.length > 0 && latestTodayTx[0].ticket_number?.startsWith("#")) {
        const parsed = parseInt(latestTodayTx[0].ticket_number.replace("#", ""), 10);
        if (!isNaN(parsed)) {
          nextQueueNum = parsed + 1;
        }
      } else {
        // Jika belum ada pesanan berformat '#' hari ini, gunakan total pesanan hari ini + 1
        const { count } = await supabase
          .from("transactions")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today.toISOString());
        nextQueueNum = (count || 0) + 1;
      }

      return `#${String(nextQueueNum).padStart(3, "0")}`;
    } catch (err) {
      console.error("Gagal mendapatkan nomor antrean:", err);
      return "#001";
    }
  };

  // Fetch initial data
  useEffect(() => {
    const initPOS = async () => {
      setLoading(true);
      try {
        // 1. Check user
        let authUser = null;
        try {
          const { data: authData, error: authErr } = await supabase.auth.getUser();
          if (authErr || !authData?.user) {
            router.push("/login");
            return;
          }
          authUser = authData.user;
        } catch (authCatchErr) {
          console.warn("POS auth check failed, redirecting to login:", authCatchErr);
          router.push("/login");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

        if (profile) setCurrentUser(profile);

        // 2. Fetch categories
        const { data: catData } = await supabase
          .from("categories")
          .select("*")
          .order("category_name", { ascending: true });

        setCategories(catData || []);

        // 3. Fetch products (available only)
        const { data: prodData } = await supabase
          .from("products")
          .select("*, category:categories(*)")
          .eq("is_available", true)
          .order("product_name", { ascending: true });

        setProducts(prodData || []);

        // Dapatkan nomor antrean harian sekuensial (#001, #002, dst.)
        const initialOrderNumber = await fetchNextQueueNumber();
        setOrderNumber(initialOrderNumber);
      } catch (err) {
        console.error("Error loading POS:", err);
      } finally {
        setLoading(false);
      }
    };

    initPOS();

    // Supabase Realtime subscription for live stock updates
    const productChannel = supabase
      .channel("pos-products-stock-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const updated = payload.new as Product;
            setProducts((prev) =>
              prev.map((p) =>
                p.product_id === updated.product_id
                  ? {
                      ...p,
                      stock_quantity: updated.stock_quantity,
                      track_stock: updated.track_stock,
                      low_stock_threshold: updated.low_stock_threshold,
                      is_available: updated.is_available,
                      price_regular: updated.price_regular,
                      price_large: updated.price_large,
                    }
                  : p
              )
            );
          } else if (payload.eventType === "INSERT") {
            const inserted = payload.new as Product;
            if (inserted.is_available) {
              setProducts((prev) => [...prev, inserted]);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(productChannel);
    };
  }, []);

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesCat =
      selectedCategory === "ALL" || p.category_id === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === "" ||
      p.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Cart Calculations
  const { subtotal, taxAmount, grandTotal } = calculateTotals(cart);

  // Cart Actions
  const handleAddToCart = (item: CartItem) => {
    // Validasi stok jika track_stock aktif
    if (item.product.track_stock) {
      const alreadyInCart = cart
        .filter((i) => i.product.product_id === item.product.product_id)
        .reduce((s, i) => s + i.quantity, 0);
      const available = item.product.stock_quantity ?? 0;
      if (alreadyInCart + item.quantity > available) {
        alert(`Cannot add more "${item.product.product_name}". Only ${available} available in stock.`);
        return;
      }
    }

    setCart((prev) => {
      // Check if exact same product + customization already exists in cart
      const existingIdx = prev.findIndex(
        (i) =>
          i.product.product_id === item.product.product_id &&
          i.size === item.size &&
          i.sugar_level === item.sugar_level &&
          i.ice_level === item.ice_level &&
          i.special_notes === item.special_notes
      );

      if (existingIdx > -1) {
        const updated = [...prev];
        const newQty = updated[existingIdx].quantity + item.quantity;
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
          subtotal_price: updated[existingIdx].unit_price * newQty,
        };
        return updated;
      }
      return [...prev, item];
    });
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const targetItem = cart[index];
    if (!targetItem) return;

    // Validasi penambahan kuantitas terhadap stok
    if (delta > 0 && targetItem.product.track_stock) {
      const currentTotalForProduct = cart
        .filter((i) => i.product.product_id === targetItem.product.product_id)
        .reduce((s, i) => s + i.quantity, 0);
      const available = targetItem.product.stock_quantity ?? 0;
      if (currentTotalForProduct + delta > available) {
        alert(`Maximum stock reached for "${targetItem.product.product_name}". Only ${available} available in stock.`);
        return;
      }
    }

    setCart((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        return updated.filter((_, idx) => idx !== index);
      }
      updated[index] = {
        ...updated[index],
        quantity: newQty,
        subtotal_price: updated[index].unit_price * newQty,
      };
      return updated;
    });
  };

  const handleClearOrder = () => {
    if (cart.length === 0) return;
    if (confirm("Are you sure you want to clear the cart?")) {
      setCart([]);
      setCustomerName("");
    }
  };

  // Complete Payment & Dispatch to Database
  const handleConfirmPayment = async (details: {
    paymentMethod: "CASH" | "QRIS";
    cashReceived: number;
    changeGiven: number;
  }) => {
    const { data: authData } = await supabase.auth.getUser();
    const activeUserId = authData.user?.id || currentUser?.id;
    if (!activeUserId) throw new Error("Cashier session is invalid or has expired.");

    // Dapatkan nomor antrean harian berurutan (#001, #002, dst.) yang me-reset setiap hari
    let ticketNumber = await fetchNextQueueNumber();
    const custName = customerName.trim() || "Customer";

    // 1. Insert Transaction Header
    let { data: tx, error: txError } = await supabase
      .from("transactions")
      .insert({
        cashier_id: activeUserId,
        ticket_number: ticketNumber,
        customer_name: custName,
        order_type: orderType,
        subtotal,
        tax_amount: taxAmount,
        grand_total: grandTotal,
        payment_method: details.paymentMethod,
        cash_received: details.cashReceived,
        change_given: details.changeGiven,
        transaction_status: "PAID",
      })
      .select()
      .single();

    // Fallback otomatis jika terjadi benturan nomor tiket
    if (txError && txError.code === "23505") {
      const parsed = parseInt(ticketNumber.replace("#", ""), 10) || 1;
      ticketNumber = `#${String(parsed + 1).padStart(3, "0")}`;
      const retryResult = await supabase
        .from("transactions")
        .insert({
          cashier_id: activeUserId,
          ticket_number: ticketNumber,
          customer_name: custName,
          order_type: orderType,
          subtotal,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          payment_method: details.paymentMethod,
          cash_received: details.cashReceived,
          change_given: details.changeGiven,
          transaction_status: "PAID",
        })
        .select()
        .single();

      if (!retryResult.error && retryResult.data) {
        tx = retryResult.data;
        txError = null;
      }
    }

    if (txError || !tx) throw txError;

    // 2. Insert Transaction Items
    const itemsToInsert = cart.map((item) => ({
      transaction_id: tx.transaction_id,
      product_id: item.product.product_id,
      size: item.size,
      sugar_level: item.sugar_level,
      ice_level: item.ice_level,
      special_notes: item.special_notes || null,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal_price: item.subtotal_price,
      item_status: "PENDING",
    }));

    const { error: itemsError } = await supabase
      .from("transaction_items")
      .insert(itemsToInsert);

    if (itemsError) throw itemsError;

    // 3. Decrement Product Stock for Tracked Items (Minuman & Makanan/Snack)
    const productQuantities: Record<string, number> = {};
    for (const item of cart) {
      productQuantities[item.product.product_id] =
        (productQuantities[item.product.product_id] || 0) + item.quantity;
    }

    for (const [prodId, totalQty] of Object.entries(productQuantities)) {
      const prod = products.find((p) => p.product_id === prodId);
      if (prod && prod.track_stock) {
        try {
          const { error: rpcErr } = await supabase.rpc("decrement_product_stock", {
            p_product_id: prodId,
            p_quantity: totalQty,
          });

          if (rpcErr) {
            // Fallback direct update jika RPC belum dieksekusi di Supabase
            const currentStock = prod.stock_quantity ?? 0;
            const newStock = Math.max(0, currentStock - totalQty);
            await supabase
              .from("products")
              .update({ stock_quantity: newStock })
              .eq("product_id", prodId);
          }
        } catch (stockErr) {
          console.warn("Stock decrement error:", prod.product_name, stockErr);
        }
      }
    }

    // Update local products state immediately for instant responsive feedback
    setProducts((prev) =>
      prev.map((p) => {
        const qtyBought = productQuantities[p.product_id];
        if (qtyBought && p.track_stock) {
          return {
            ...p,
            stock_quantity: Math.max(0, (p.stock_quantity ?? 0) - qtyBought),
          };
        }
        return p;
      })
    );

    // 4. Prepare Digital Receipt
    const receipt: ReceiptData = {
      ticketNumber,
      customerName: custName,
      orderType,
      cashierName: currentUser?.full_name || "Cashier",
      paymentMethod: details.paymentMethod,
      cashReceived: details.cashReceived,
      changeGiven: details.changeGiven,
      subtotal,
      taxAmount,
      grandTotal,
      createdAt: new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date()),
      items: cart.map((item) => ({
        productName: item.product.product_name,
        size: item.size,
        sugarLevel: item.sugar_level,
        iceLevel: item.ice_level,
        specialNotes: item.special_notes,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        subtotalPrice: item.subtotal_price,
      })),
    };

    // Close checkout, reset cart, perbarui nomor antrean ke nomor berikutnya
    setIsCheckoutOpen(false);
    setCart([]);
    setCustomerName("");
    const nextTicket = await fetchNextQueueNumber();
    setOrderNumber(nextTicket);
    setActiveReceipt(receipt);
  };

  return (
    <div className="flex h-screen bg-jenaka-bg text-jenaka-charcoal font-sans overflow-hidden">
      {/* =================================================================== */}
      {/* 1. LEFT MAIN AREA: CATALOG & ORDERING                               */}
      {/* =================================================================== */}
      <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-jenaka-border">
        {/* Top Header */}
        <header className="bg-jenaka-surface border-b border-jenaka-border px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white border border-jenaka-border rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-2xs shrink-0">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-jenaka-navy leading-none">
                Jenaka Coffee
              </h1>
              <p className="text-[10px] sm:text-[11px] text-jenaka-orange font-semibold tracking-wider uppercase mt-0.5">
                Point of Sale
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 text-xs">
            {/* Cashier Badge */}
            <div className="hidden xs:block px-2.5 sm:px-3 py-1.5 bg-white border border-jenaka-border rounded-lg font-medium text-jenaka-charcoal shadow-2xs text-[11px] sm:text-xs">
              <span className="hidden sm:inline">Cashier: </span>
              <span className="font-bold text-jenaka-navy">{currentUser?.full_name || "Cashier"}</span>
            </div>

            {/* Order History Button */}
            <button
              onClick={() => setIsOrderHistoryOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg font-semibold text-jenaka-charcoal transition-all shadow-2xs text-[11px] sm:text-xs"
            >
              <History className="w-3.5 h-3.5 text-jenaka-orange shrink-0" />
              <span className="hidden sm:inline">Order History</span>
            </button>

            {/* Live Time */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-white border border-jenaka-border rounded-lg font-medium text-jenaka-muted shadow-2xs">
              <Clock className="w-3.5 h-3.5 text-jenaka-muted shrink-0" />
              <span className="truncate max-w-[130px]">{currentTimeStr || "Loading time..."}</span>
            </div>

            {/* Shortcuts for Admin */}
            {currentUser?.role === "ADMIN" && (
              <div className="flex items-center gap-1">
                <Link
                  href="/admin"
                  className="px-2 sm:px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-semibold shadow-2xs transition-colors text-[11px] sm:text-xs"
                >
                  Admin
                </Link>
                <Link
                  href="/kds"
                  className="px-2 sm:px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-semibold shadow-2xs transition-colors text-[11px] sm:text-xs"
                >
                  KDS
                </Link>
              </div>
            )}

            {/* Tombol Buka Keranjang Khusus Layar Tablet & Mobile */}
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(true)}
              className="lg:hidden relative p-2 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-lg flex items-center justify-center shadow-xs transition-colors"
              title="Open Cart"
            >
              <ShoppingBag className="w-4 h-4 text-jenaka-orange" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-jenaka-orange text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white shadow-2xs">
                  {cart.reduce((s, i) => s + i.quantity, 0)}
                </span>
              )}
            </button>

            <button
              onClick={async () => {
                await supabase.auth.signOut();
                router.push("/login");
              }}
              title="Sign Out"
              className="p-1.5 hover:bg-red-50 hover:text-red-700 rounded-lg text-jenaka-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Sub-header Filter & Search Bar */}
        <div className="bg-jenaka-bg border-b border-jenaka-border p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Search Box */}
          <div className="relative w-full sm:w-64 md:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-jenaka-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search drinks & food..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-jenaka-border rounded-xl text-xs text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy shadow-2xs transition-all"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto w-full pb-1 sm:pb-0 scrollbar-none">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "ALL"
                  ? "bg-jenaka-navy text-white shadow-xs"
                  : "bg-white border border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40 shadow-2xs"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category_id}
                onClick={() => setSelectedCategory(cat.category_id)}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  selectedCategory === cat.category_id
                    ? "bg-jenaka-navy text-white shadow-xs"
                    : "bg-white border border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40 shadow-2xs"
                }`}
              >
                {cat.category_name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Catalog Grid */}
        <div className="flex-1 p-3 sm:p-6 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-jenaka-muted text-sm font-medium">
              Loading Jenaka Coffee menu...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-jenaka-muted text-center">
              <Coffee className="w-12 h-12 text-jenaka-border mb-2" />
              <p className="text-sm font-bold text-jenaka-navy">No products found.</p>
              <p className="text-xs text-jenaka-muted mt-0.5">
                Try adjusting your search keyword or category filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {filteredProducts.map((product) => {
                const imgUrl = getProductImageUrl(product);
                const isTracked = product.track_stock ?? false;
                const stockQty = product.stock_quantity ?? 0;
                const isSoldOut = isTracked && stockQty <= 0;
                const isLowStock =
                  isTracked &&
                  stockQty > 0 &&
                  stockQty <= (product.low_stock_threshold ?? 5);

                return (
                  <div
                    key={product.product_id}
                    onClick={() => !isSoldOut && setCustomizingProduct(product)}
                    className={`bg-jenaka-surface border rounded-2xl overflow-hidden flex flex-col justify-between group shadow-2xs transition-all ${
                      isSoldOut
                        ? "opacity-60 border-jenaka-border cursor-not-allowed bg-stone-50"
                        : "border-jenaka-border hover:border-jenaka-orange/60 hover:shadow-md cursor-pointer"
                    }`}
                  >
                    {/* Thumbnail Image / Placeholder */}
                    <div className="h-28 sm:h-36 bg-[#F5ECE1] border-b border-jenaka-border relative overflow-hidden flex items-center justify-center">
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={product.product_name}
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            isSoldOut ? "grayscale-50" : "group-hover:scale-105"
                          }`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/80 border border-jenaka-border rounded-xl flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                          <Coffee className="w-6 h-6 sm:w-8 sm:h-8 text-jenaka-orange" />
                        </div>
                      )}

                      {/* Sold Out Overlay */}
                      {isSoldOut && (
                        <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-[1px] flex items-center justify-center p-2 z-10">
                          <span className="px-3 py-1 bg-red-600 text-white font-black text-xs uppercase tracking-wider rounded-lg shadow-md border border-white/30">
                            Sold Out
                          </span>
                        </div>
                      )}

                      {/* Low Stock Indicator Badge */}
                      {isLowStock && !isSoldOut && (
                        <div className="absolute top-2 left-2 z-10">
                          <span className="px-2 py-0.5 bg-amber-500 text-white font-black text-[10px] rounded-md shadow-xs border border-white/20">
                            Only {stockQty} left
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3
                          className={`font-bold text-xs sm:text-sm leading-tight line-clamp-1 transition-colors ${
                            isSoldOut
                              ? "text-jenaka-muted"
                              : "text-jenaka-charcoal group-hover:text-jenaka-navy"
                          }`}
                        >
                          {product.product_name}
                        </h3>
                        <p className="text-[10px] sm:text-[11px] text-jenaka-muted line-clamp-2 mt-0.5 sm:mt-1 leading-snug">
                          {product.description || "Special selection by Jenaka Coffee House of Taste"}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-jenaka-border/60 flex items-center justify-between">
                        <span className="font-extrabold text-[11px] sm:text-xs text-jenaka-navy">
                          {isFoodOrSnack(product)
                            ? formatRupiah(product.price_regular)
                            : product.is_regular_only
                            ? `R: ${formatRupiah(product.price_regular)}`
                            : `R: ${formatRupiah(product.price_regular)} | L: ${formatRupiah(product.price_large)}`}
                        </span>
                        {isSoldOut ? (
                          <span className="text-[10px] font-black text-red-600 uppercase tracking-wide">
                            Sold Out
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[10px] font-extrabold text-amber-600 group-hover:underline">
                            + Add ({stockQty})
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-jenaka-orange group-hover:underline">
                            + Add
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Mobile/Tablet Bottom Bar when cart has items */}
        {cart.length > 0 && (
          <div className="lg:hidden bg-jenaka-surface border-t border-jenaka-border px-4 py-3 flex items-center justify-between shadow-lg shrink-0 z-20">
            <div>
              <p className="text-[11px] font-bold text-jenaka-muted">
                {cart.reduce((sum, item) => sum + item.quantity, 0)} Items • Order {orderNumber}
              </p>
              <p className="text-sm font-black text-jenaka-orange">
                {formatRupiah(grandTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(true)}
              className="px-4 py-2.5 bg-jenaka-navy hover:bg-jenaka-navy-hover text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-jenaka-orange" />
              <span>View Order</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-2xs transition-opacity"
          onClick={() => setIsMobileCartOpen(false)}
        />
      )}

      {/* =================================================================== */}
      {/* 2. RIGHT SIDEBAR: CURRENT ORDER (CART)                             */}
      {/* =================================================================== */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-jenaka-surface flex flex-col justify-between h-full shadow-2xl border-l border-jenaka-border transition-transform duration-300 lg:static lg:translate-x-0 lg:w-80 xl:w-96 lg:shadow-lg ${
          isMobileCartOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Cart Header */}
        <div className="p-4 border-b border-jenaka-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-base text-jenaka-navy">Current Order</h2>
              <span className="text-xs font-bold text-jenaka-orange bg-jenaka-orange-50 px-2.5 py-0.5 rounded-full border border-jenaka-orange/30 font-mono">
                Order {orderNumber}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(false)}
              className="lg:hidden p-1.5 hover:bg-jenaka-navy/10 rounded-lg text-jenaka-muted hover:text-jenaka-navy transition-colors"
              title="Close Cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Customer Name Input */}
          <div className="mt-3 space-y-1">
            <label className="block text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
              Customer Name
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name..."
              className="w-full px-3 py-2 bg-white border border-jenaka-border rounded-lg text-xs font-medium text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy transition-all shadow-2xs"
            />
          </div>

          {/* Order Type Tabs */}
          <div className="mt-3 space-y-1">
            <label className="block text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
              Order Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderType("DINE_IN")}
                className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                  orderType === "DINE_IN"
                    ? "bg-jenaka-navy text-white border-jenaka-navy shadow-xs"
                    : "bg-white border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40"
                }`}
              >
                Dine-in
              </button>
              <button
                type="button"
                onClick={() => setOrderType("TAKEAWAY")}
                className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                  orderType === "TAKEAWAY"
                    ? "bg-jenaka-navy text-white border-jenaka-navy shadow-xs"
                    : "bg-white border-jenaka-border text-jenaka-charcoal hover:border-jenaka-navy/40"
                }`}
              >
                Takeaway
              </button>
            </div>
          </div>
        </div>

        {/* Cart Itemized List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          <p className="text-[10px] font-bold text-jenaka-muted uppercase tracking-wider">
            Order Items ({cart.reduce((sum, item) => sum + item.quantity, 0)})
          </p>

          {cart.length === 0 ? (
            <div className="h-48 border border-dashed border-jenaka-border rounded-2xl flex flex-col items-center justify-center p-4 text-center bg-white/50">
              <ShoppingBag className="w-8 h-8 text-jenaka-border mb-1.5" />
              <p className="text-xs font-bold text-jenaka-navy">+ Click a product to add</p>
              <p className="text-[10px] text-jenaka-muted mt-0.5">Cart is currently empty</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cart.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3 bg-white border border-jenaka-border rounded-xl space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-jenaka-navy leading-tight">
                        {item.product.product_name}
                      </h4>
                      {isFoodOrSnack(item.product) ? (
                        <p className="text-[10px] text-jenaka-muted">
                          Portion: <span className="font-bold text-jenaka-charcoal">Standard</span>
                        </p>
                      ) : (
                        <p className="text-[10px] text-jenaka-muted">
                          Size: <span className="font-bold text-jenaka-charcoal">{item.size === "LARGE" ? "L" : "R"}</span> · Sugar: {item.sugar_level} · Ice: {item.ice_level}
                        </p>
                      )}
                      {item.special_notes && (
                        <p className="text-[10px] text-jenaka-orange italic">
                          "{item.special_notes}"
                        </p>
                      )}
                    </div>

                    <span className="font-bold text-xs text-jenaka-navy">
                      {formatRupiah(item.subtotal_price)}
                    </span>
                  </div>

                  {/* Quantity Control & Remove */}
                  <div className="flex items-center justify-between pt-1 border-t border-jenaka-border/60">
                    <span className="text-[10px] text-jenaka-muted">
                      @ {formatRupiah(item.unit_price)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center border border-jenaka-border rounded-md bg-jenaka-bg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, -1)}
                          className="px-2 py-0.5 hover:bg-jenaka-surface text-jenaka-charcoal transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-bold text-xs text-jenaka-navy min-w-[20px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, 1)}
                          className="px-2 py-0.5 hover:bg-jenaka-surface text-jenaka-charcoal transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(idx, -item.quantity)}
                        className="p-1 hover:bg-red-50 text-jenaka-muted hover:text-jenaka-red rounded transition-colors"
                        title="Remove Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Calculations & Checkout Buttons Footer */}
        <div className="p-4 bg-jenaka-bg border-t border-jenaka-border space-y-3">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-jenaka-muted">
              <span>Subtotal:</span>
              <span className="font-semibold text-jenaka-charcoal">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-jenaka-muted">
              <span>PB1 Tax (10%):</span>
              <span className="font-semibold text-jenaka-charcoal">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-jenaka-navy font-extrabold text-base pt-1.5 border-t border-jenaka-border">
              <span>Total Due:</span>
              <span className="text-jenaka-orange">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleClearOrder}
              disabled={cart.length === 0}
              className="py-2.5 px-3 bg-white border border-jenaka-border hover:border-red-300 hover:text-red-700 hover:bg-red-50 text-jenaka-muted font-bold text-xs rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
            >
              Clear Order
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMobileCartOpen(false);
                setIsCheckoutOpen(true);
              }}
              disabled={cart.length === 0}
              className="py-2.5 px-3 bg-jenaka-orange hover:bg-jenaka-orange-hover active:scale-[0.99] text-white font-extrabold text-xs rounded-xl transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Process Payment
            </button>
          </div>
        </div>
      </aside>

      {/* =================================================================== */}
      {/* 3. MODALS                                                           */}
      {/* =================================================================== */}
      {/* Customize Order Modal */}
      {customizingProduct && (
        <CustomizeOrderModal
          product={customizingProduct}
          alreadyInCart={cart
            .filter((i) => i.product.product_id === customizingProduct.product_id)
            .reduce((s, i) => s + i.quantity, 0)}
          onClose={() => setCustomizingProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Payment Checkout Modal */}
      {isCheckoutOpen && (
        <PaymentCheckoutModal
          orderNumber={orderNumber}
          customerName={customerName}
          orderType={orderType}
          grandTotal={grandTotal}
          onClose={() => setIsCheckoutOpen(false)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      {/* Order History Modal */}
      {isOrderHistoryOpen && (
        <OrderHistoryModal
          isOpen={isOrderHistoryOpen}
          onClose={() => setIsOrderHistoryOpen(false)}
          onViewReceipt={(receipt) => {
            setIsOrderHistoryOpen(false);
            setActiveReceipt(receipt);
          }}
        />
      )}

      {/* Digital Receipt Modal */}
      {activeReceipt && (
        <DigitalReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
