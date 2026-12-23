import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Account() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  const fullName = user.user_metadata?.full_name || "Not provided";
  const role = user.user_metadata?.role || "Customer";

  return (
    <main className="container py-14">
      <h1 className="text-3xl font-extrabold text-[#10243a]">My Profile</h1>
      <p className="mt-2 text-slate-500">Your SmartProperty account information.</p>

      <section className="card mt-7 max-w-2xl p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 text-xl font-bold">
            {typeof fullName === "string" && fullName !== "Not provided" ? fullName.charAt(0).toUpperCase() : (user.email?.charAt(0).toUpperCase() || "U")}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{fullName}</h2>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full name</dt><dd className="mt-1 font-medium text-slate-800">{fullName}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email address</dt><dd className="mt-1 break-all font-medium text-slate-800">{user.email}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Account type</dt><dd className="mt-1 font-medium capitalize text-slate-800">{role}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Account status</dt><dd className="mt-1 font-medium text-emerald-700">Logged in</dd></div>
        </dl>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap gap-3"><Link href="/sell" className="btn btn-primary">Post a property</Link><Link href="/my-properties" className="btn btn-outline">My properties</Link></div>
        </div>
      </section>
    </main>
  );
}
