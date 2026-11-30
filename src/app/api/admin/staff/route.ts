import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { email, password, full_name, role } = await req.json();

    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is not configured in .env.local." },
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
        { error: authError?.message || "Failed to create staff account." },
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
        { error: "Account created but failed to save profile: " + profileError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, user: authData.user });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal server error occurred." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: "Staff ID is required." },
        { status: 400 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is not configured in .env.local." },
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
        { error: "Failed to check staff transaction history: " + countError.message },
        { status: 500 }
      );
    }

    if (count && count > 0) {
      return NextResponse.json(
        {
          error: `This staff member has ${count} cashier transaction records. For financial audit integrity, staff records cannot be permanently deleted. Please use the Disable option instead.`,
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
        { error: "Failed to delete staff profile: " + profileDeleteError.message },
        { status: 500 }
      );
    }

    // 3. Hapus user dari Supabase Auth
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authDeleteError) {
      return NextResponse.json(
        { error: "Profile deleted but failed to delete auth user: " + authDeleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal server error occurred." },
      { status: 500 }
    );
  }
}
