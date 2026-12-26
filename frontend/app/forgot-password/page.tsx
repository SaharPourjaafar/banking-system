"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";

type Step = 1 | 2 | 3;

function getErrorMessage(data: { message?: string | string[] }) {
  if (Array.isArray(data.message)) return data.message.join(" ");
  return data.message || "Something went wrong. Please try again.";
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);

  async function handleRequestOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(getErrorMessage(data));
        return;
      }

      setEmail(normalizedEmail);
      setStep(2);
      setOtp("");
      setMessage(data.message || "If your account exists, a verification code has been sent.");
    } catch {
      setError("Unable to contact the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(getErrorMessage(data));
        return;
      }

      if (!data.reset_token) {
        setError("The server did not return a password reset token. Please try again.");
        return;
      }

      setResetToken(data.reset_token);
      setStep(3);
      setMessage("");
    } catch {
      setError("Unable to contact the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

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

    if (!resetToken) {
      setError("Your verification session is missing. Please verify your code again.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resetToken,
          newPassword: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(getErrorMessage(data));
        return;
      }

      setResetComplete(true);
      setMessage(data.message || "Your password has been reset successfully.");
      setResetToken("");
      setOtp("");
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Unable to contact the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(getErrorMessage(data));
        return;
      }

      setOtp("");
      setMessage(data.message || "If your account exists, a new verification code has been sent.");
    } catch {
      setError("Unable to contact the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function goBack() {
    setError("");
    setMessage("");

    if (step === 3) {
      setStep(2);
      setResetToken("");
      setPassword("");
      setConfirmPassword("");
    } else {
      setStep(1);
      setOtp("");
    }
  }

  const inputClass =
    "w-full rounded-2xl border border-[#e2ece8] bg-[#fbfdfc] px-4 py-3.5 text-sm text-[#244b40] outline-none transition placeholder:text-[#b0c0ba] focus:border-[#65c6a5] focus:ring-4 focus:ring-[#65c6a5]/15";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5faf8] p-4 md:p-8">
      <div className="grid min-h-[650px] w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_70px_rgba(30,80,65,0.08)] lg:grid-cols-2">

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
              Your security matters
            </div>

            <h1 className="text-5xl font-bold leading-[1.15] tracking-tight text-[#174c40]">
              A fresh start is
              <span className="mt-2 block text-[#279879]">
                just a few steps away.
              </span>
            </h1>

            <p className="mt-6 max-w-sm text-base leading-8 text-[#54776e]">
              Forgot your password? No worries. Follow a few simple steps to
              securely get back into your Mintly account.
            </p>

            <div className="mt-10 rounded-3xl border border-white/80 bg-white/65 p-6 shadow-sm backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d9f5e9] text-2xl">
                  🔒
                </div>
                <div>
                  <p className="font-bold text-[#285448]">
                    Your account, protected
                  </p>
                  <p className="mt-1 text-sm text-[#78948c]">
                    Secure password recovery
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-[#729087]">
            Your financial journey matters to us.
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <Link
              href="/"
              className="mb-10 inline-flex items-center gap-2 lg:hidden"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16876b] text-lg font-bold text-white">
                m
              </span>
              <span className="text-2xl font-bold text-[#174c40]">mintly</span>
            </Link>

            <div className="mb-10">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#82958f]">
                  Password recovery
                </span>
                <span className="text-xs font-semibold text-[#279879]">
                  Step {step} of 3
                </span>
              </div>

              <div className="flex gap-2">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className={`h-1.5 flex-1 rounded-full ${
                      item <= step ? "bg-[#279879]" : "bg-[#e6efeb]"
                    }`}
                  />
                ))}
              </div>
            </div>

            {resetComplete ? (
              <div>
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f6ed] text-2xl">
                  ✓
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-[#183f36]">
                  Password updated!
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#82958f]">
                  {message}
                </p>
                <Link
                  href="/login"
                  className="mt-7 block w-full rounded-2xl bg-[#16876b] px-5 py-4 text-center text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:bg-[#11765c]"
                >
                  Back to sign in
                </Link>
              </div>
            ) : (
              <>
                {step === 1 && (
                  <>
                    <div className="mb-8">
                      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f6ed] text-2xl">
                        ✉
                      </div>
                      <h2 className="text-3xl font-bold tracking-tight text-[#183f36]">
                        Forgot password?
                      </h2>
                      <p className="mt-3 text-sm leading-6 text-[#82958f]">
                        Enter the email address associated with your account.
                        We&apos;ll send you a verification code.
                      </p>
                    </div>

                    <form onSubmit={handleRequestOtp} className="space-y-5">
                      <div>
                        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#35594f]">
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
                          className={inputClass}
                        />
                      </div>

                      {error && <ErrorMessage>{error}</ErrorMessage>}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-2xl bg-[#16876b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:-translate-y-0.5 hover:bg-[#11765c] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loading ? "Sending..." : "Send verification code"}
                      </button>
                    </form>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="mb-8">
                      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f6ed] text-2xl">
                        💌
                      </div>
                      <h2 className="text-3xl font-bold tracking-tight text-[#183f36]">
                        Check your email
                      </h2>
                      <p className="mt-3 text-sm leading-6 text-[#82958f]">
                        Enter the 6-digit verification code sent to{" "}
                        <span className="font-semibold text-[#35594f]">{email}</span>.
                      </p>
                    </div>

                    <form onSubmit={handleVerifyOtp} className="space-y-5">
                      <div>
                        <label htmlFor="otp" className="mb-2 block text-sm font-semibold text-[#35594f]">
                          Verification code
                        </label>
                        <input
                          id="otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          required
                          maxLength={6}
                          placeholder="000000"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          className={`${inputClass} py-4 text-center text-2xl font-bold tracking-[0.5em] placeholder:text-[#c3d0ca]`}
                        />
                      </div>

                      {error && <ErrorMessage>{error}</ErrorMessage>}
                      {message && <SuccessMessage>{message}</SuccessMessage>}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-2xl bg-[#16876b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:-translate-y-0.5 hover:bg-[#11765c] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loading ? "Verifying..." : "Verify code"}
                      </button>

                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={loading}
                        className="w-full py-2 text-sm font-semibold text-[#279879] hover:text-[#176b55] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Resend code
                      </button>
                    </form>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="mb-8">
                      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e1f6ed] text-2xl">
                        🔑
                      </div>
                      <h2 className="text-3xl font-bold tracking-tight text-[#183f36]">
                        Create new password
                      </h2>
                      <p className="mt-3 text-sm leading-6 text-[#82958f]">
                        Choose a strong password that you haven&apos;t used before.
                      </p>
                    </div>

                    <form onSubmit={handleResetPassword} className="space-y-5">
                      <div>
                        <label htmlFor="newPassword" className="mb-2 block text-sm font-semibold text-[#35594f]">
                          New password
                        </label>
                        <div className="relative">
                          <input
                            id="newPassword"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            required
                            minLength={8}
                            maxLength={72}
                            placeholder="At least 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${inputClass} pr-20`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#279879]"
                          >
                            {showPassword ? "Hide" : "Show"}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-[#35594f]">
                          Confirm new password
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
                            className={`${inputClass} pr-20`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#279879]"
                          >
                            {showConfirmPassword ? "Hide" : "Show"}
                          </button>
                        </div>
                      </div>

                      {error && <ErrorMessage>{error}</ErrorMessage>}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-2xl bg-[#16876b] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#16876b]/20 transition hover:-translate-y-0.5 hover:bg-[#11765c] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loading ? "Resetting password..." : "Reset password"}
                      </button>
                    </form>
                  </>
                )}
              </>
            )}

            {!resetComplete && (
              <div className="mt-8 text-center">
                {step === 1 ? (
                  <Link
                    href="/login"
                    className="text-sm font-semibold text-[#279879] hover:text-[#176b55]"
                  >
                    ← Back to sign in
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={loading}
                    className="text-sm font-semibold text-[#279879] hover:text-[#176b55] disabled:opacity-50"
                  >
                    ← Back to previous step
                  </button>
                )}
              </div>
            )}

            <p className="mt-12 text-center text-xs text-[#a2b1ab]">
              © 2026 Mintly. All rights reserved.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
      {children}
    </p>
  );
}

function SuccessMessage({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-[#e8f8ef] px-4 py-3 text-sm text-[#16876b]">
      {children}
    </p>
  );
}
