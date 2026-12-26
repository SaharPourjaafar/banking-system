"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");
    setRegistered(false);

    const normalizedEmail = email.trim().toLowerCase();

    if (!firstName.trim() || !lastName.trim()) {
      setError("Please enter both your first and last name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }

    if (password.length > 72) {
      setError("Your password cannot exceed 72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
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
          backendMessage || "Unable to create your account. Please try again.",
        );
        return;
      }

      setRegistered(true);
      setMessage(
        "Your account has been created successfully. You can now sign in.",
      );

      setPassword("");
      setConfirmPassword("");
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
              A fresh start begins here
            </div>

            <h1 className="text-5xl font-bold leading-[1.15] tracking-tight text-[#174c40]">
              Make room for
              <span className="mt-2 block text-[#279879]">
                better money habits.
              </span>
            </h1>

            <p className="mt-6 max-w-sm text-base leading-8 text-[#54776e]">
              Your financial goals deserve a plan. Bring your spending,
              savings, and goals together in one simple place.
            </p>

            <div className="mt-10 space-y-4 rounded-3xl border border-white/80 bg-white/65 p-6 shadow-sm backdrop-blur-sm">
              {[
                ["01", "Track your spending", "Know where your money goes."],
                ["02", "Set meaningful goals", "Turn plans into small steps."],
                ["03", "Celebrate your progress", "Every improvement counts."],
              ].map(([number, title, description]) => (
                <div key={number} className="flex items-start gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d9f5e9] text-sm font-bold text-[#16876b]">
                    {number}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#285448]">
                      {title}
                    </p>
                    <p className="mt-1 text-xs text-[#78948c]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-sm text-[#729087]">
            Your journey to financial wellness starts today.
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <Link
              href="/"
              className="mb-8 inline-flex items-center gap-2 lg:hidden"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16876b] text-lg font-bold text-white">
                m
              </span>
              <span className="text-2xl font-bold text-[#174c40]">
                mintly
              </span>
            </Link>

            <div className="mb-7">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#279879]">
                Get started for free
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#183f36] sm:text-4xl">
                Create your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#82958f]">
                Start building healthier financial habits with Mintly.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-sm font-semibold text-[#35594f]"
                  >
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    autoComplete="given-name"
                    required
                    maxLength={100}
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-2 block text-sm font-semibold text-[#35594f]"
                  >
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    autoComplete="family-name"
                    required
                    maxLength={100}
                    placeholder="Last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                  />
                </div>
              </div>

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
                  maxLength={255}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-[#35594f]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    placeholder="At least 8 characters"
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

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-[#35594f]"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 pr-20 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#279879] hover:text-[#176b55]"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              {message && (
                <p
                  role="status"
                  className="rounded-xl bg-[#e8f8ef] px-4 py-3 text-sm text-[#16876b]"
                >
                  {message}
                </p>
              )}

              {!registered && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-2xl bg-[#16876b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:-translate-y-0.5 hover:bg-[#11765c] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>
              )}

              <p className="pt-1 text-center text-xs leading-5 text-[#9aaba4]">
                By creating an account, you agree to our Terms of Service and
                Privacy Policy.
              </p>
            </form>

            <p className="mt-7 text-center text-sm text-[#82958f]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#279879] transition hover:text-[#176b55]"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-10 text-center text-xs text-[#a2b1ab]">
              © 2026 Mintly. All rights reserved.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
