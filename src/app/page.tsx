import { redirect } from "next/navigation";

/**
 * Halaman utama (/) dialihkan langsung ke halaman login (/login).
 */
export default function HomePage() {
  redirect("/login");
}
