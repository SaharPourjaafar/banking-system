"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const backendMessage = Array.isArray(data.message)
          ? data.message.join(" ")
          : data.message;

        setError(
          backendMessage || "Unable to sign in. Please try again.",
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5faf8] p-4 md:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_70px_rgba(30,80,65,0.08)] lg:grid-cols-2">

        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#d9f5e9] via-[#e5f5f2] to-[#dcecff] p-12 lg:flex">
          <div className="absolute -right-24 -top-20 h-80 w-80 rounded-full bg-white/40 blur-2xl" />
          <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-[#a8e7d0]/40 blur-2xl" />

          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16876b] text-xl font-bold text-white">
                m
              </span>
              <span className="text-2xl font-bold tracking-tight text-[#174c40]">
                mintly
              </span>
            </Link>
          </div>

          <div className="relative z-10 max-w-md">
            <div className="mb-6 inline-flex rounded-full border border-white/70 bg-white/60 px-4 py-2 text-sm font-medium text-[#28745f]">
              Your money, made simple
            </div>

            <h1 className="text-5xl font-bold leading-[1.15] tracking-tight text-[#174c40]">
              Take control of your money.
              <span className="mt-2 block text-[#279879]">
                Enjoy the journey.
              </span>
            </h1>

            <p className="mt-6 max-w-sm text-base leading-8 text-[#54776e]">
              A clearer picture of your finances starts here. Track spending,
              build better habits, and make progress toward your goals.
            </p>

            <div className="mt-10 rounded-3xl border border-white/80 bg-white/65 p-6 shadow-sm backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#54776e]">
                  Your financial journey
                </span>
                <span className="rounded-full bg-[#d9f5e9] px-3 py-1 text-xs font-semibold text-[#16876b]">
                  Looking good!
                </span>
              </div>

              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-sm text-[#78948c]">Monthly savings</p>
                  <p className="mt-1 text-3xl font-bold text-[#174c40]">
                    1,240
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#16876b]">
                  +12.8%
                </span>
              </div>

              <div className="mt-5 flex h-16 items-end gap-2">
                {[35, 52, 42, 68, 55, 78, 62, 92, 72, 100, 82, 95].map(
                  (height, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t-md bg-[#8bd7bb]"
                      style={{ height: `${height}%` }}
                    />
                  ),
                )}
              </div>

              <div className="mt-3 flex justify-between text-xs text-[#78948c]">
                <span>Jan</span>
                <span>Dec</span>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-[#729087]">
            Small steps today. Better finances tomorrow.
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <Link href="/" className="mb-12 inline-flex items-center gap-2 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16876b] text-lg font-bold text-white">
                m
              </span>
              <span className="text-2xl font-bold text-[#174c40]">mintly</span>
            </Link>

            <div className="mb-9">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#279879]">
                Welcome back
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#183f36] sm:text-4xl">
                Sign in to Mintly
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#82958f]">
                Enter your details to access your personal finance dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#35594f]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-[#35594f]"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-sm font-semibold text-[#279879] transition hover:text-[#176b55]"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 pr-20 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#279879] hover:text-[#176b55]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-[#16876b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:-translate-y-0.5 hover:bg-[#11765c] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#e8efec]" />
              <span className="text-xs text-[#a2b1ab]">NEW TO MINTLY?</span>
              <div className="h-px flex-1 bg-[#e8efec]" />
            </div>

            <p className="text-center text-sm text-[#82958f]">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-bold text-[#279879] transition hover:text-[#176b55]"
              >
                Create an account
              </Link>
            </p>

            <p className="mt-12 text-center text-xs text-[#a2b1ab]">
              © 2026 Mintly. All rights reserved.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
