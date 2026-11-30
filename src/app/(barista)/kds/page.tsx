"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coffee,
  Clock,
  CheckCircle,
  Play,
  RotateCw,
  LogOut,
  Store,
  ShieldCheck,
  Flame,
  Check,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Transaction, ItemStatus, UserProfile } from "@/types";
import { isFoodOrSnack } from "@/lib/utils/productCategory";

export default function KdsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Transaction[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "IN_PROGRESS" | "READY">("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");
  const [nowTimestamp, setNowTimestamp] = useState<number>(Date.now());

  // Live Clock & Elapsed Timer refresher
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setNowTimestamp(now.getTime());
      setCurrentTimeStr(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(now)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  // Fetch initial active orders
  const fetchActiveOrders = async () => {
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from("transactions")
        .select(`
          *,
          items:transaction_items (
            *,
            product:products (*)
          )
        `)
        .eq("transaction_status", "PAID")
        .gte("created_at", todayStart.toISOString())
        .order("created_at", { ascending: true });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error("Gagal mengambil data antrean KDS:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Check user auth safely
    const checkUser = async () => {
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser();
        if (authErr || !authData?.user) {
          router.push("/login");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .single();

        if (profile) setCurrentUser(profile);
      } catch (authCatchErr) {
        console.warn("KDS auth check failed:", authCatchErr);
        router.push("/login");
      }
    };

    checkUser();
    fetchActiveOrders();

    // 2. Setup Supabase Realtime Subscription for KDS
    const channel = supabase
      .channel("kds-realtime-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions" },
        () => {
          fetchActiveOrders();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transaction_items" },
        () => {
          fetchActiveOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Compute Overall Ticket Status from Items
  const getTicketStatus = (tx: Transaction): ItemStatus => {
    if (!tx.items || tx.items.length === 0) return "PENDING";
    const allReady = tx.items.every((item) => item.item_status === "READY");
    if (allReady) return "READY";
    const anyInProgress = tx.items.some(
      (item) => item.item_status === "IN_PROGRESS" || item.item_status === "READY"
    );
    if (anyInProgress) return "IN_PROGRESS";
    return "PENDING";
  };

  // Format Elapsed Time (e.g. '3 mins ago' / 'just now')
  const getElapsedTimeStr = (createdAt: string): string => {
    const diffMs = nowTimestamp - new Date(createdAt).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} mins ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  };

  // Update Status Action (OD-01 & OD-02)
  const handleUpdateOrderStatus = async (tx: Transaction, targetStatus: ItemStatus) => {
    try {
      if (!tx.items || tx.items.length === 0) return;

      const itemIds = tx.items.map((i) => i.item_id);

      const { error } = await supabase
        .from("transaction_items")
        .update({ item_status: targetStatus, updated_at: new Date().toISOString() })
        .in("item_id", itemIds);

      if (error) throw error;

      // Optimistic update
      setOrders((prev) =>
        prev.map((order) => {
          if (order.transaction_id === tx.transaction_id) {
            return {
              ...order,
              items: order.items?.map((item) => ({
                ...item,
                item_status: targetStatus,
              })),
            };
          }
          return order;
        })
      );
    } catch (err: any) {
      alert("Failed to update order status: " + err.message);
    }
  };

  // Active tickets (not archived)
  const activeOrders = orders.filter((tx) => {
    const st = getTicketStatus(tx);
    if (statusFilter === "ALL") return true;
    return st === statusFilter;
  });

  const totalActiveCount = orders.filter((tx) => getTicketStatus(tx) !== "READY").length;

  return (
    <div className="min-h-screen bg-jenaka-bg text-jenaka-charcoal font-sans flex flex-col">
      {/* 1. TOP HEADER */}
      <header className="bg-jenaka-surface border-b border-jenaka-border px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between shadow-xs sticky top-0 z-20">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white border border-jenaka-border rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-2xs shrink-0">
            <img
              src="/images/brand/logo-jenaka.png"
              alt="Jenaka Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-sm sm:text-base md:text-lg font-black uppercase tracking-wide text-jenaka-navy leading-none">
              Jenaka Barista Display
            </h1>
            <p className="text-[10px] sm:text-xs text-jenaka-orange font-bold mt-0.5">Kitchen Display System</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-xs">
          {/* Active Orders Badge */}
          <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 bg-jenaka-navy text-white rounded-xl font-bold shadow-xs text-[11px] sm:text-xs">
            <span className="w-5 h-5 bg-jenaka-orange text-white rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-black">
              {totalActiveCount}
            </span>
            <span className="hidden xs:inline">Active Orders</span>
          </div>

          {/* Time Badge */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-jenaka-bg/60 border border-jenaka-border rounded-xl font-semibold text-jenaka-charcoal">
            <Clock className="w-3.5 h-3.5 text-jenaka-muted" />
            <span>{currentTimeStr || "Loading time..."}</span>
          </div>

          {/* Refresh Action */}
          <button
            onClick={fetchActiveOrders}
            title="Refresh Queue"
            className="p-1.5 sm:p-2 hover:bg-jenaka-bg border border-jenaka-border rounded-xl text-jenaka-muted hover:text-jenaka-navy transition-colors"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* Admin Navigation Shortcuts */}
          {currentUser?.role === "ADMIN" && (
            <div className="flex items-center gap-1">
              <Link
                href="/admin"
                className="px-2 sm:px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-bold transition-colors text-[11px] sm:text-xs"
              >
                Admin
              </Link>
              <Link
                href="/pos"
                className="px-2 sm:px-2.5 py-1.5 bg-white border border-jenaka-border hover:border-jenaka-navy/40 hover:text-jenaka-navy rounded-lg text-jenaka-charcoal font-bold transition-colors text-[11px] sm:text-xs"
              >
                POS
              </Link>
            </div>
          )}

          {/* Logout */}
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            title="Sign Out"
            className="p-1.5 sm:p-2 hover:bg-red-50 text-jenaka-muted hover:text-jenaka-red rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. QUEUE STATUS FILTER BAR */}
      <div className="bg-jenaka-surface/80 border-b border-jenaka-border px-3.5 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 text-xs">
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          <span className="font-bold uppercase tracking-wider text-jenaka-navy text-[10px] sm:text-[11px] shrink-0">
            Queue:
          </span>

          <div className="flex items-center gap-1 bg-jenaka-bg p-1 border border-jenaka-border rounded-xl shrink-0">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all ${
                statusFilter === "ALL"
                  ? "bg-jenaka-navy text-white shadow-2xs"
                  : "text-jenaka-muted hover:text-jenaka-navy"
              }`}
            >
              All ({orders.length})
            </button>
            <button
              onClick={() => setStatusFilter("PENDING")}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all ${
                statusFilter === "PENDING"
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "text-jenaka-muted hover:text-jenaka-navy"
              }`}
            >
              Pending ({orders.filter((o) => getTicketStatus(o) === "PENDING").length})
            </button>
            <button
              onClick={() => setStatusFilter("IN_PROGRESS")}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all ${
                statusFilter === "IN_PROGRESS"
                  ? "bg-jenaka-navy text-white shadow-2xs"
                  : "text-jenaka-muted hover:text-jenaka-navy"
              }`}
            >
              In Progress ({orders.filter((o) => getTicketStatus(o) === "IN_PROGRESS").length})
            </button>
            <button
              onClick={() => setStatusFilter("READY")}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all ${
                statusFilter === "READY"
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "text-jenaka-muted hover:text-jenaka-navy"
              }`}
            >
              Ready ({orders.filter((o) => getTicketStatus(o) === "READY").length})
            </button>
          </div>
        </div>

        <span className="text-[11px] sm:text-xs text-jenaka-muted font-medium text-right sm:text-left">
          Showing {activeOrders.length} of {orders.length} active orders
        </span>
      </div>

      {/* 3. ORDER CARDS GRID */}
      <main className="flex-1 p-3 sm:p-6 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-jenaka-muted text-sm font-semibold">
            Connecting to Supabase Realtime KDS...
          </div>
        ) : activeOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-72 text-center">
            <Coffee className="w-16 h-16 text-jenaka-border mb-3" />
            <h3 className="text-base font-black text-jenaka-navy">No orders in queue</h3>
            <p className="text-xs text-jenaka-muted mt-1 max-w-sm">
              New orders paid at Cashier POS will appear here in real-time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5">
            {activeOrders.map((tx) => {
              const ticketStatus = getTicketStatus(tx);
              const elapsedStr = getElapsedTimeStr(tx.created_at);

              return (
                <div
                  key={tx.transaction_id}
                  className={`bg-jenaka-surface border rounded-2xl flex flex-col justify-between overflow-hidden shadow-xs transition-all ${
                    ticketStatus === "READY"
                      ? "border-emerald-400 bg-emerald-50/20"
                      : ticketStatus === "IN_PROGRESS"
                      ? "border-2 border-jenaka-navy bg-jenaka-navy/5"
                      : "border-jenaka-border hover:border-jenaka-navy/40"
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-jenaka-border/60 bg-jenaka-bg/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-jenaka-navy">
                          Order {tx.ticket_number}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                            tx.order_type === "DINE_IN"
                              ? "bg-jenaka-navy text-white"
                              : "bg-white border border-jenaka-border text-jenaka-charcoal"
                          }`}
                        >
                          {tx.order_type === "DINE_IN" ? "Dine-in" : "Takeaway"}
                        </span>
                      </div>

                      {/* Elapsed Time */}
                      <div className="flex items-center gap-1 px-2 py-0.5 bg-white border border-dashed border-jenaka-border rounded-md text-[11px] font-semibold text-jenaka-muted">
                        <Clock className="w-3 h-3 text-jenaka-muted" />
                        <span>{elapsedStr}</span>
                      </div>
                    </div>

                    {/* Customer Name */}
                    <div className="mt-2 text-xs font-semibold text-jenaka-muted">
                      Customer: <span className="font-black text-jenaka-navy">{tx.customer_name}</span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="p-4 flex-1 space-y-3.5 divide-y divide-jenaka-border/40">
                    {tx.items?.map((item) => (
                      <div key={item.item_id} className="pt-2.5 first:pt-0 space-y-1">
                        <div className="flex items-start gap-2">
                          {/* Quantity Badge */}
                          <div className="w-5 h-5 bg-jenaka-bg border border-jenaka-border rounded-md flex items-center justify-center font-black text-xs text-jenaka-navy shrink-0 mt-0.5">
                            {item.quantity}
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <h4 className="font-bold text-xs text-jenaka-navy leading-tight">
                                {item.product?.product_name || "Order Item"}
                              </h4>
                              {isFoodOrSnack(item.product) ? (
                                <span className="px-1.5 py-0.5 bg-jenaka-orange-50 text-jenaka-orange-hover border border-jenaka-orange/20 rounded text-[10px] font-bold">
                                  Kitchen
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 bg-jenaka-bg border border-jenaka-border rounded text-[10px] font-bold text-jenaka-charcoal">
                                  Size: {item.size === "LARGE" ? "L" : "R"}
                                </span>
                              )}
                            </div>

                            {/* Customization Details (Hanya untuk Minuman) */}
                            {!isFoodOrSnack(item.product) && (
                              <p className="text-[11px] text-jenaka-muted mt-0.5">
                                {item.sugar_level === "100%" ? "Normal Sugar" : item.sugar_level === "50%" ? "Less Sugar" : "No Sugar"}
                                {" · "}
                                {item.ice_level === "NORMAL" ? "Normal Ice" : item.ice_level === "LESS" ? "Less Ice" : "Extra Ice"}
                              </p>
                            )}

                            {/* Special Notes */}
                            {item.special_notes && (
                              <p className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mt-1 italic font-medium">
                                "{item.special_notes}"
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons (OD-01 & OD-02) */}
                  <div className="p-3 bg-jenaka-bg/50 border-t border-jenaka-border/60">
                    {ticketStatus === "PENDING" && (
                      <button
                        onClick={() => handleUpdateOrderStatus(tx, "IN_PROGRESS")}
                        className="w-full py-2.5 px-4 bg-jenaka-orange hover:bg-jenaka-orange-hover text-white font-black text-xs rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Preparing</span>
                      </button>
                    )}

                    {ticketStatus === "IN_PROGRESS" && (
                      <button
                        onClick={() => handleUpdateOrderStatus(tx, "READY")}
                        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Mark as Ready</span>
                      </button>
                    )}

                    {ticketStatus === "READY" && (
                      <div className="w-full py-2 px-4 bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>Order Ready for Pickup</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
