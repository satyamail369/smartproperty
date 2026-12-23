"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: name.trim(), role: "customer" } },
        });

        if (error) throw error;

        if (data.session) {
          window.location.assign("/account");
          return;
        }

        setMessage(
          "Account created. Supabase requires email confirmation before login. Check your inbox (and spam folder), confirm your email, then return to login."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) {
          const message = error.message.toLowerCase();
          if (message.includes("invalid login credentials")) {
            throw new Error(
              "Supabase rejected this email/password combination. Check that you are using the exact registered email and password. If email confirmation is enabled, confirm the email first. Also verify that this app is connected to the same Supabase project where you registered."
            );
          }
          throw error;
        }

        window.location.assign("/account");
        return;
      }
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-md space-y-4 p-7">
      {mode === "register" && (
        <label className="block text-sm font-semibold">
          Full name
          <input className="field mt-2" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
      )}
      <label className="block text-sm font-semibold">
        Email address
        <input
          className="field mt-2"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="block text-sm font-semibold">
        Password
        <input
          className="field mt-2"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button disabled={busy} className="btn btn-primary w-full disabled:opacity-60">
        {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
      </button>
      {message && (
        <p
          role="status"
          className={`rounded-lg p-3 text-sm ${isError ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
