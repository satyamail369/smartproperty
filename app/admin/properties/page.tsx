import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Property } from "@/lib/types";
import { approveProperty, rejectProperty } from "./actions";

export default async function AdminProperties() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return (
      <main className="container py-12">
        <h1 className="text-2xl font-bold">Admin dashboard error</h1>
        <p className="mt-3 text-red-700">Could not load your admin profile: {profileError.message}</p>
      </main>
    );
  }

  if (profile?.role !== "admin") redirect("/");

  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  const rows = (data ?? []) as Property[];

  // Server-side diagnostics appear in the terminal running `npm run dev`.
  console.log("ADMIN USER:", user.id);
  console.log("ADMIN ROLE:", profile.role);
  console.log("PENDING PROPERTY COUNT:", rows.length);
  console.log("PENDING PROPERTY QUERY ERROR:", error?.message ?? null);
  console.log("PENDING PROPERTY IDS:", rows.map((property) => property.id));

  return (
    <main className="container py-12">
      <p className="text-sm font-bold uppercase tracking-wider text-emerald-700">
        Administration
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-[#10243a]">
        Property approval queue
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Review listing details before making them visible to the public.
      </p>

      {error ? (
        <div className="card mt-7 p-5 text-red-700">
          Could not load properties: {error.message}
        </div>
      ) : rows.length ? (
        <div className="mt-8 space-y-5">
          {rows.map((property) => (
            <article key={property.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#10243a]">
                    {property.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {property.locality ? `${property.locality}, ` : ""}
                    {property.city}, {property.state} · {property.property_type}
                  </p>
                  <p className="mt-2 font-bold">
                    ₹{Number(property.price).toLocaleString("en-IN")} · {property.area_value} {property.area_unit}
                  </p>
                  <p className="mt-3 max-w-3xl whitespace-pre-line text-sm text-slate-600">
                    {property.description}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Submitted {new Date(property.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
                <a
                  href={`/properties/${property.id}`}
                  className="text-sm font-semibold text-emerald-700"
                >
                  Preview listing ↗
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
                <form action={approveProperty}>
                  <input type="hidden" name="id" value={property.id} />
                  <button className="btn btn-primary">Approve &amp; publish</button>
                </form>
                <form
                  action={rejectProperty}
                  className="flex min-w-64 flex-1 flex-wrap items-center gap-2"
                >
                  <input type="hidden" name="id" value={property.id} />
                  <input
                    className="field min-w-48 flex-1"
                    name="reason"
                    placeholder="Reason for rejection (optional)"
                  />
                  <button className="btn btn-outline border-red-200 text-red-700">
                    Reject
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card mt-8 p-10 text-center">
          <h2 className="text-xl font-bold text-[#10243a]">
            No listings waiting for approval
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            New pending listings will appear here.
          </p>
        </div>
      )}
    </main>
  );
}
