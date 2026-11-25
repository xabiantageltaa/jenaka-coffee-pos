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
  const [loading, setLoading] = useState(false);

  // Jika sudah memiliki sesi login aktif, langsung arahkan ke halaman sesuai role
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
            switch (profile.role) {
              case "ADMIN":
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
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-[#FAF6F0] text-stone-900 font-sans">
      {/* Panel Kiri: Identitas Jenaka Coffee */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-stone-300">
        <div className="space-y-6">
          <div className="w-24 h-24 border-2 border-stone-800 bg-[#EFE9E0] flex items-center justify-center rounded-2xl shadow-sm overflow-hidden p-2">
            <img
              src="/images/brand/logo-jenaka.png"
              alt="Jenaka Coffee Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wide uppercase text-stone-900">
              Jenaka Coffee
            </h1>
            <p className="text-lg font-bold tracking-widest text-stone-700 uppercase mt-1">
              House of Taste
            </p>
            <div className="w-16 border-t-2 border-dashed border-stone-500 my-3"></div>
            <p className="text-stone-600 text-sm font-medium">
              Point of Sale & Kitchen Display System
            </p>
          </div>

          <div className="space-y-3 pt-4 max-w-md">
            <div className="p-4 bg-white/70 border border-stone-300 rounded-xl shadow-xs">
              <div className="flex items-center gap-3">
                <Store className="w-5 h-5 text-stone-700" />
                <h3 className="font-bold text-stone-800 text-sm">Cashier POS</h3>
              </div>
              <p className="text-xs text-stone-500 mt-1 pl-8">Order & payment management</p>
            </div>

            <div className="p-4 bg-white/70 border border-stone-300 rounded-xl shadow-xs">
              <div className="flex items-center gap-3">
                <MonitorCheck className="w-5 h-5 text-stone-700" />
                <h3 className="font-bold text-stone-800 text-sm">Barista KDS</h3>
              </div>
              <p className="text-xs text-stone-500 mt-1 pl-8">Kitchen order display</p>
            </div>

            <div className="p-4 bg-white/70 border border-stone-300 rounded-xl shadow-xs">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-stone-700" />
                <h3 className="font-bold text-stone-800 text-sm">Admin Dashboard</h3>
              </div>
              <p className="text-xs text-stone-500 mt-1 pl-8">Reports & management</p>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <p className="text-xs text-stone-500">
            Jenaka Coffee POS v1.0 • Powered by Next.js + Supabase
          </p>
        </div>
      </div>

      {/* Panel Kanan: Form Login */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center sm:text-left">
            <h2 className="text-3xl font-extrabold text-stone-900">Welcome Back</h2>
            <p className="text-stone-600 text-sm mt-1">
              Sign in to your account to continue
            </p>
          </div>

          {/* Form Card */}
          <div className="bg-[#EFE9E0] border-2 border-stone-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cashier@jenaka.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-800 focus:border-stone-800"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-20 py-2.5 bg-white border border-stone-400 rounded-lg text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-800 focus:border-stone-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-semibold text-stone-600 hover:text-stone-900 px-2"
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

              {/* Error Message Alert */}
              {errorMessage && (
                <div className="p-3 bg-red-50 border border-dashed border-red-400 rounded-lg flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <span className="font-bold">Error: </span>
                    {errorMessage}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#262626] hover:bg-black text-white font-bold text-sm rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Memproses Masuk..." : "Sign In"}
              </button>
            </form>
          </div>

          {/* Auto Redirect Info Box */}
          <div className="border border-dashed border-stone-400 rounded-xl p-4 bg-white/40">
            <p className="text-[11px] font-bold tracking-wider text-stone-600 uppercase mb-2">
              Auto Redirect After Login:
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-1.5 bg-white border border-stone-300 rounded font-semibold text-stone-800">
                CASHIER <span className="block text-[10px] text-stone-500 font-normal">/pos</span>
              </div>
              <div className="p-1.5 bg-white border border-stone-300 rounded font-semibold text-stone-800">
                BARISTA <span className="block text-[10px] text-stone-500 font-normal">/kds</span>
              </div>
              <div className="p-1.5 bg-white border border-stone-300 rounded font-semibold text-stone-800">
                ADMIN <span className="block text-[10px] text-stone-500 font-normal">/admin</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
