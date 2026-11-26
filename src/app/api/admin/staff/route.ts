import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { email, password, full_name, role } = await req.json();

    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "Semua kolom data wajib diisi." },
        { status: 400 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di .env.local." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const username = email.split("@")[0];

    // 1. Buat user di Supabase Auth via Admin API
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email.trim(),
      password: password.trim(),
      email_confirm: true,
      user_metadata: {
        full_name: full_name.trim(),
        username,
        role,
      },
    });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message || "Gagal membuat akun staf." },
        { status: 400 }
      );
    }

    // 2. Pastikan profil di public.profiles sinkron
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: authData.user.id,
        username,
        email: email.trim(),
        full_name: full_name.trim(),
        role,
        is_active: true,
      });

    if (profileError) {
      return NextResponse.json(
        { error: "Akun dibuat tapi profil gagal disimpan: " + profileError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, user: authData.user });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Terjadi kesalahan internal server." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: "ID staf wajib disertakan." },
        { status: 400 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di .env.local." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 1. Cek apakah staf ini sudah memiliki riwayat transaksi kasir
    const { count, error: countError } = await supabaseAdmin
      .from("transactions")
      .select("*", { count: "exact", head: true })
      .eq("cashier_id", userId);

    if (countError) {
      return NextResponse.json(
        { error: "Gagal memeriksa riwayat transaksi staf: " + countError.message },
        { status: 500 }
      );
    }

    if (count && count > 0) {
      return NextResponse.json(
        {
          error: `Staf ini memiliki ${count} riwayat transaksi kasir. Demi integritas audit keuangan, data staf tidak dapat dihapus permanen. Silakan gunakan opsi Nonaktifkan (Disable).`,
          transactionCount: count,
        },
        { status: 400 }
      );
    }

    // 2. Hapus profil dari tabel public.profiles
    const { error: profileDeleteError } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileDeleteError) {
      return NextResponse.json(
        { error: "Gagal menghapus profil staf: " + profileDeleteError.message },
        { status: 500 }
      );
    }

    // 3. Hapus user dari Supabase Auth
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authDeleteError) {
      return NextResponse.json(
        { error: "Profil terhapus tetapi gagal menghapus user auth: " + authDeleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Terjadi kesalahan internal server." },
      { status: 500 }
    );
  }
}
