import Link from "next/link";
import { CheckCircle2, Home, LogIn } from "lucide-react";

export default function LoggedOutPage() {
  return (
    <main className="container flex min-h-[65vh] items-center justify-center py-12">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 size={38} />
        </div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-emerald-700">
          SmartProperty
        </p>
        <h1 className="mb-3 text-2xl font-bold text-slate-900">
          You have been logged out
        </h1>
        <p className="mb-7 text-slate-600">
          You have successfully signed out of your SmartProperty account.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn btn-primary inline-flex items-center justify-center gap-2">
            <Home size={17} /> Go to Home
          </Link>
          <Link href="/login" className="btn btn-outline inline-flex items-center justify-center gap-2">
            <LogIn size={17} /> Log in again
          </Link>
        </div>
      </section>
    </main>
  );
}
