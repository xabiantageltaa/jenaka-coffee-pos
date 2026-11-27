import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Mengekstrak path file di dalam bucket Supabase Storage dari URL publik.
 * Contoh: https://xxx.supabase.co/storage/v1/object/public/product-images/products/prod_123.jpg
 * -> 'products/prod_123.jpg'
 */
function extractStoragePath(imageUrl: string, bucketName = "product-images"): string | null {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  const bucketMarker = `/${bucketName}/`;
  const index = imageUrl.indexOf(bucketMarker);
  if (index !== -1) {
    const rawPath = imageUrl.substring(index + bucketMarker.length);
    return decodeURIComponent(rawPath.split("?")[0]);
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    // Validasi ukuran file (maksimal 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "Ukuran file terlalu besar. Maksimal 5 MB." },
        { status: 400 }
      );
    }

    // Validasi tipe mime
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Format file tidak didukung. Harap unggah foto dengan format JPG, PNG, atau WEBP." },
        { status: 400 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY atau NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const bucketName = "product-images";

    // Pastikan bucket sudah ada, jika belum buat bucket publik
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const bucketExists = buckets?.some((b) => b.name === bucketName);

    if (!bucketExists) {
      const { error: createBucketError } = await supabaseAdmin.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: MAX_SIZE,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      });

      if (createBucketError) {
        console.error("Failed to create storage bucket:", createBucketError);
        // Lanjutkan mencoba upload jika bucket sebenarnya sudah ada via migration
      }
    }

    // Generate nama file unik
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const uniqueId = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const fileName = `prod_${uniqueId}.${ext}`;
    const filePath = `products/${fileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucketName)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      return NextResponse.json(
        { error: `Gagal mengunggah foto ke storage: ${uploadError.message}` },
        { status: 500 }
      );
    }

    // Dapatkan URL publik dari file yang baru diunggah
    const { data: publicData } = supabaseAdmin.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      imageUrl: publicData.publicUrl,
      fileName,
    });
  } catch (error: any) {
    console.error("Upload API error:", error);
    return NextResponse.json(
      { error: error?.message || "Terjadi kesalahan saat memproses unggahan gambar." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { imageUrl } = await req.json();

    if (!imageUrl || typeof imageUrl !== "string") {
      return NextResponse.json(
        { error: "Parameter imageUrl wajib disertakan." },
        { status: 400 }
      );
    }

    const bucketName = "product-images";
    const filePath = extractStoragePath(imageUrl, bucketName);

    // Jika bukan file dari Supabase Storage (misal gambar lokal /images/menu/...), lewati secara aman
    if (!filePath) {
      return NextResponse.json({
        success: true,
        skipped: true,
        message: "Gambar bukan berasal dari Supabase Storage, dilewati.",
      });
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY atau NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Hapus berkas dari Supabase Storage
    const { error: removeError } = await supabaseAdmin.storage
      .from(bucketName)
      .remove([filePath]);

    if (removeError) {
      console.error("Storage delete error:", removeError);
      return NextResponse.json(
        { error: `Gagal membersihkan foto dari storage: ${removeError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      removedFile: filePath,
    });
  } catch (error: any) {
    console.error("Delete image API error:", error);
    return NextResponse.json(
      { error: error?.message || "Terjadi kesalahan saat menghapus gambar dari storage." },
      { status: 500 }
    );
  }
}
