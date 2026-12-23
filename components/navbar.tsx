"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Menu, PlusCircle, UserCircle, LogOut } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    const loadUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!mounted) return;
      setUser(error ? null : data.user);
      setCheckingSession(false);
    };

    void loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setCheckingSession(false);
      router.refresh();
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout failed:", error.message);
      window.alert(`Logout failed: ${error.message}`);
      return;
    }

    setUser(null);
    setMenuOpen(false);

    // Use a full navigation so the logged-out confirmation route is loaded
    // with a fresh server request after Supabase clears the session cookies.
    window.location.assign("/logged-out");
  }

  const displayName =
    user?.user_metadata?.full_name?.trim() || user?.email?.split("@")[0] || "My Account";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container flex h-[74px] items-center justify-between gap-5">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight" style={{ color: "var(--navy)" }}>
          <span className="rounded-xl p-2 text-white" style={{ background: "var(--green)" }}><Building2 size={21} /></span>
          Smart<span style={{ color: "var(--green)" }}>Property</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
          <Link href="/properties?listing_type=sale">Buy</Link>
          <Link href="/properties?listing_type=rent">Rent</Link>
          <Link href="/sell">Sell Property</Link>
          <Link href="/properties?category=commercial">Commercial</Link>
          <Link href="/calculators">Calculators</Link>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/compare">Compare</Link>
        </nav>

        <div className="flex items-center gap-2">
          {!checkingSession && !user && (
            <Link href="/login" className="btn btn-outline hidden sm:inline-flex">Login</Link>
          )}

          {!checkingSession && user && (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="btn btn-outline inline-flex items-center gap-2"
                aria-expanded={menuOpen}
              >
                <UserCircle size={18} />
                <span className="max-w-[130px] truncate">{displayName}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  <Link href="/account" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">My Profile</Link>
                  <Link href="/my-properties" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">My Properties</Link>
                  <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Buyer / Seller Dashboard</Link>
                  <Link href="/saved" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Saved Properties</Link>
                  <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          )}

          <Link href="/sell" className="btn btn-primary"><PlusCircle size={17} className="mr-2" />Post Property</Link>
          <button aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)} className="rounded-lg border p-2 md:hidden"><Menu size={20} /></button>
        </div>
      </div>

      {user && (
        <div className="border-t border-slate-100 px-4 py-2 sm:hidden">
          <div className="container flex items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap gap-3"><Link href="/account" className="font-semibold text-slate-700">{displayName} · My Profile</Link><Link href="/my-properties" className="font-semibold text-emerald-700">My Properties</Link></div>
            <button type="button" onClick={handleLogout} className="font-semibold text-red-600">Logout</button>
          </div>
        </div>
      )}
    </header>
  );
}
