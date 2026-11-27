"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Mail, Lock, Eye, EyeOff, AlertCircle, Store, MonitorCheck, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Periksa parameter notice dari URL jika ada pengalihan keamanan
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("notice=admin_reauth")) {
      setSessionNotice("Sesi Admin telah berakhir atau browser baru dibuka. Demi keamanan data, silakan masukkan password Anda kembali.");
    }
  }, []);

  // Jika sudah memiliki sesi login aktif, langsung arahkan ke halaman sesuai role
  // Khusus role ADMIN: tidak auto-redirect saat browser/laptop baru dinyalakan demi keamanan data sensitif
  useEffect(() => {
    const checkActiveSession = async () => {
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role, is_active")
            .eq("id", authData.user.id)
            .single();

          if (profile && profile.is_active) {
            if (profile.role === "ADMIN") {
              // Verifikasi apakah admin berada dalam sesi browser yang aktif dan terverifikasi
              const isVerified =
                typeof window !== "undefined" &&
                sessionStorage.getItem("jenaka_admin_session_verified") === "true";

              if (isVerified) {
                router.push("/admin");
              } else {
                // Sesi browser baru / laptop baru nyala: bersihkan sesi admin lama agar wajib ketik password
                await supabase.auth.signOut();
                if (typeof window !== "undefined") {
                  sessionStorage.removeItem("jenaka_admin_session_verified");
                }
              }
            } else if (profile.role === "BARISTA") {
              router.push("/kds");
            } else {
              router.push("/pos");
            }
          }
        }
      } catch (err) {
        // Abaikan jika belum login
      }
    };
    checkActiveSession();
  }, [router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSessionNotice(null);
    setLoading(true);

    try {
      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError || !authData.user) {
        setErrorMessage("Email atau password tidak valid. Silakan coba lagi.");
        setLoading(false);
        return;
      }

      // 2. Query user profile and role
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active, full_name")
        .eq("id", authData.user.id)
        .single();

      if (profileError || !profile) {
        setErrorMessage("Profil pengguna tidak ditemukan. Hubungi administrator.");
        setLoading(false);
        return;
      }

      // 3. Verify if account is active
      if (!profile.is_active) {
        await supabase.auth.signOut();
        setErrorMessage("Akun Anda telah dinonaktifkan. Silakan hubungi Administrator.");
        setLoading(false);
        return;
      }

      // 4. Role-based auto redirect
      switch (profile.role) {
        case "ADMIN":
          // Tandai sesi browser admin aktif terverifikasi
          if (typeof window !== "undefined") {
            sessionStorage.setItem("jenaka_admin_session_verified", "true");
          }
          router.push("/admin");
          break;
        case "BARISTA":
          router.push("/kds");
          break;
        case "CASHIER":
        default:
          router.push("/pos");
          break;
      }
    } catch (err) {
      setErrorMessage("Terjadi kesalahan sistem. Silakan periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-jenaka-bg text-jenaka-charcoal font-sans">
      {/* Panel Kiri: Identitas Jenaka Coffee (Desktop & Tablet Landscape) */}
      <div className="hidden lg:flex w-full lg:w-1/2 flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-jenaka-border bg-gradient-to-br from-jenaka-bg via-white/40 to-jenaka-orange-50/30">
        <div className="space-y-6 max-w-lg">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-jenaka-surface border border-jenaka-border flex items-center justify-center rounded-2xl shadow-xs overflow-hidden p-2">
            <img
              src="/images/brand/logo-jenaka.png"
              alt="Jenaka Coffee Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-jenaka-orange-light text-jenaka-orange rounded-full text-xs font-bold mb-2">
              <Coffee className="w-3.5 h-3.5" />
              <span>Jenaka Coffee House of Taste</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-jenaka-navy">
              Jenaka Coffee
            </h1>
            <p className="text-sm font-semibold tracking-wider text-jenaka-orange uppercase mt-0.5">
              House of Taste
            </p>
            <div className="w-12 border-t-2 border-jenaka-orange/40 my-3"></div>
            <p className="text-jenaka-muted text-sm leading-relaxed">
              Sistem Kasir (Point of Sale) & Kitchen Display System real-time untuk operasional kafe yang hangat, cepat, dan terintegrasi.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="p-3.5 bg-jenaka-surface border border-jenaka-border rounded-xl shadow-xs flex items-center gap-3.5 transition-all hover:border-jenaka-navy/20">
              <div className="w-9 h-9 rounded-lg bg-jenaka-orange-light text-jenaka-orange flex items-center justify-center shrink-0">
                <Store className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="font-bold text-jenaka-navy text-sm">Cashier POS</h3>
                <p className="text-xs text-jenaka-muted mt-0.5">Katalog menu, kustomisasi pesanan & checkout instan</p>
              </div>
            </div>

            <div className="p-3.5 bg-jenaka-surface border border-jenaka-border rounded-xl shadow-xs flex items-center gap-3.5 transition-all hover:border-jenaka-navy/20">
              <div className="w-9 h-9 rounded-lg bg-jenaka-navy-light text-jenaka-navy flex items-center justify-center shrink-0">
                <MonitorCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="font-bold text-jenaka-navy text-sm">Barista KDS</h3>
                <p className="text-xs text-jenaka-muted mt-0.5">Antrean tiket dapur & pembaruan status real-time</p>
              </div>
            </div>

            <div className="p-3.5 bg-jenaka-surface border border-jenaka-border rounded-xl shadow-xs flex items-center gap-3.5 transition-all hover:border-jenaka-navy/20">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="font-bold text-jenaka-navy text-sm">Admin Dashboard</h3>
                <p className="text-xs text-jenaka-muted mt-0.5">Ringkasan KPI harian, katalog produk, staf & riwayat</p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-jenaka-border/60 mt-6">
          <p className="text-xs text-jenaka-muted">
            Jenaka Coffee POS v1.0 • House of Taste
          </p>
        </div>
      </div>

      {/* Panel Kanan: Form Login */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-4 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          {/* Header Identitas Brand Khusus Mobile (< lg) */}
          <div className="lg:hidden flex items-center justify-center gap-3 pt-4 sm:pt-0">
            <div className="w-11 h-11 bg-jenaka-surface border border-jenaka-border rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-xs shrink-0">
              <img
                src="/images/brand/logo-jenaka.png"
                alt="Jenaka Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-jenaka-navy tracking-tight leading-none">
                Jenaka Coffee
              </h1>
              <p className="text-[10px] text-jenaka-orange font-bold uppercase tracking-wider mt-0.5">
                House of Taste
              </p>
            </div>
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-jenaka-navy tracking-tight">
              Selamat Datang
            </h2>
            <p className="text-jenaka-muted text-sm mt-1">
              Masuk ke akun staf Anda untuk memulai sesi kerja
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-jenaka-surface border border-jenaka-border rounded-2xl p-6 sm:p-8 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-jenaka-charcoal tracking-wide">
                  Email Staf
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-jenaka-muted">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cashier@jenaka.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-jenaka-border rounded-lg text-sm text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-jenaka-charcoal tracking-wide">
                  Kata Sandi
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-jenaka-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-20 py-2.5 bg-white border border-jenaka-border rounded-lg text-sm text-jenaka-charcoal placeholder-jenaka-muted/50 focus:outline-none focus:ring-2 focus:ring-jenaka-navy/20 focus:border-jenaka-navy transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-semibold text-jenaka-muted hover:text-jenaka-navy px-2 transition-colors"
                  >
                    {showPassword ? (
                      <span className="flex items-center gap-1">
                        <EyeOff className="w-3.5 h-3.5" /> Sembunyi
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> Lihat
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Session Notice Alert */}
              {sessionNotice && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <span className="font-bold">Keamanan Akun: </span>
                    {sessionNotice}
                  </div>
                </div>
              )}

              {/* Error Message Alert */}
              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <span className="font-bold">Perhatian: </span>
                    {errorMessage}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-jenaka-navy hover:bg-jenaka-navy-hover active:scale-[0.99] text-white font-bold text-sm rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Memproses Masuk..." : "Masuk ke Sistem"}
              </button>
            </form>
          </div>

          {/* Auto Redirect Info Box */}
          <div className="border border-jenaka-border rounded-xl p-4 bg-jenaka-surface/70 shadow-2xs">
            <p className="text-[11px] font-bold tracking-wider text-jenaka-muted uppercase mb-2">
              Pengalihan Otomatis Berdasarkan Peran:
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-white border border-jenaka-border rounded-lg font-semibold text-jenaka-charcoal shadow-2xs">
                <span className="text-jenaka-navy font-bold">CASHIER</span>
                <span className="block text-[10px] text-jenaka-muted font-normal mt-0.5">/pos</span>
              </div>
              <div className="p-2 bg-white border border-jenaka-border rounded-lg font-semibold text-jenaka-charcoal shadow-2xs">
                <span className="text-jenaka-orange font-bold">BARISTA</span>
                <span className="block text-[10px] text-jenaka-muted font-normal mt-0.5">/kds</span>
              </div>
              <div className="p-2 bg-white border border-jenaka-border rounded-lg font-semibold text-jenaka-charcoal shadow-2xs">
                <span className="text-stone-800 font-bold">ADMIN</span>
                <span className="block text-[10px] text-jenaka-muted font-normal mt-0.5">/admin</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
