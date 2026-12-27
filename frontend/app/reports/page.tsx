"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Summary = {
  startDate: string;
  endDate: string;
  totalIncome: string;
  totalExpense: string;
  balance: string;
};

type CategoryExpense = {
  categoryId: number;
  categoryName: string;
  totalExpense: string;
  percentage: number;
};

type ExpensesReport = {
  startDate: string;
  endDate: string;
  totalExpense: string;
  categories: CategoryExpense[];
};

type MonthlyReport = {
  year: number;
  month: number;
  totalIncome: string;
  totalExpense: string;
  balance: string;
};

type ApiError = {
  message?: string | string[];
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCurrentMonthRange() {
  const now = new Date();

  return {
    startDate: localDateString(
      new Date(now.getFullYear(), now.getMonth(), 1),
    ),
    endDate: localDateString(now),
  };
}

function getPreviousMonthRange() {
  const now = new Date();

  return {
    startDate: localDateString(
      new Date(now.getFullYear(), now.getMonth() - 1, 1),
    ),
    endDate: localDateString(
      new Date(now.getFullYear(), now.getMonth(), 0),
    ),
  };
}

function getLastThreeMonthsRange() {
  const now = new Date();

  return {
    startDate: localDateString(
      new Date(now.getFullYear(), now.getMonth() - 2, 1),
    ),
    endDate: localDateString(now),
  };
}

function formatAmount(value: string | number) {
  const amount = Number(value);

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getErrorMessage(data: ApiError | null, fallback: string) {
  if (Array.isArray(data?.message)) {
    return data.message.join(", ");
  }

  return data?.message || fallback;
}

async function readResponse<T>(response: Response): Promise<T | null> {
  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export default function ReportsPage() {
  const router = useRouter();

  const initialRange = getCurrentMonthRange();

  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [expensesReport, setExpensesReport] =
    useState<ExpensesReport | null>(null);
  const [monthlyReport, setMonthlyReport] =
    useState<MonthlyReport | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePreset, setActivePreset] = useState("This month");
  const [signingOut, setSigningOut] = useState(false);

  const loadReports = useCallback(async () => {
    if (!startDate || !endDate) return;

    if (startDate > endDate) {
      setError("Start date must be before or equal to end date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const selectedEndDate = new Date(`${endDate}T12:00:00`);

      const year = selectedEndDate.getFullYear();
      const month = selectedEndDate.getMonth() + 1;

      const query = `?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;

      const [summaryResponse, expensesResponse, monthlyResponse] =
        await Promise.all([
          fetch(`/api/reports/summary${query}`, {
            cache: "no-store",
          }),
          fetch(`/api/reports/expenses-by-category${query}`, {
            cache: "no-store",
          }),
          fetch(`/api/reports/monthly?year=${year}&month=${month}`, {
            cache: "no-store",
          }),
        ]);

      if (
        summaryResponse.status === 401 ||
        expensesResponse.status === 401 ||
        monthlyResponse.status === 401
      ) {
        router.replace("/login");
        return;
      }

      const [summaryData, expensesData, monthlyData] = await Promise.all([
        readResponse<Summary & ApiError>(summaryResponse),
        readResponse<ExpensesReport & ApiError>(expensesResponse),
        readResponse<MonthlyReport & ApiError>(monthlyResponse),
      ]);

      if (!summaryResponse.ok) {
        throw new Error(
          getErrorMessage(summaryData, "Could not load financial summary."),
        );
      }

      if (!expensesResponse.ok) {
        throw new Error(
          getErrorMessage(
            expensesData,
            "Could not load expenses by category.",
          ),
        );
      }

      if (!monthlyResponse.ok) {
        throw new Error(
          getErrorMessage(monthlyData, "Could not load monthly report."),
        );
      }

      if (!summaryData || !expensesData || !monthlyData) {
        throw new Error("The server returned an invalid report response.");
      }

      setSummary(summaryData);
      setExpensesReport(expensesData);
      setMonthlyReport(monthlyData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading reports.",
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadReports();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadReports]);

  const totalExpense = Number(summary?.totalExpense ?? 0);
  const totalIncome = Number(summary?.totalIncome ?? 0);

  const incomePercentage =
    totalIncome + totalExpense === 0
      ? 0
      : (totalIncome / (totalIncome + totalExpense)) * 100;

  const expensePercentage =
    totalIncome + totalExpense === 0
      ? 0
      : (totalExpense / (totalIncome + totalExpense)) * 100;

  const highestCategory = useMemo(() => {
    if (!expensesReport?.categories.length) return null;

    return expensesReport.categories[0];
  }, [expensesReport]);

  const monthName = monthlyReport
    ? new Date(
        monthlyReport.year,
        monthlyReport.month - 1,
        1,
      ).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";

  function applyPreset(
    preset: string,
    range: { startDate: string; endDate: string },
  ) {
    setActivePreset(preset);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  }

  function handleCustomDateChange(
    field: "startDate" | "endDate",
    value: string,
  ) {
    setActivePreset("Custom");

    if (field === "startDate") {
      setStartDate(value);
    } else {
      setEndDate(value);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <main className="min-h-screen bg-[#f5faf8] text-[#244b40]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#e8efec] bg-white px-5 py-7 lg:flex">
          <Link href="/" className="mb-12 flex items-center gap-3 px-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16876b] text-xl font-bold text-white">
              m
            </span>
            <span className="text-2xl font-bold tracking-tight text-[#174c40]">
              mintly
            </span>
          </Link>

          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#a0b1aa]">
            Workspace
          </p>

          <nav className="space-y-2">
  {[
    { label: "Overview", href: "/dashboard", icon: "◉" },
    { label: "Transactions", href: "/transactions", icon: "↔" },
    { label: "Categories", href: "/categories", icon: "▦" },
    { label: "Budgets", href: "/budgets", icon: "◷" },
    { label: "Financial Goals", href: "/financial-goals", icon: "◎" },
    { label: "Reports", href: "/reports", icon: "▥" },
  ].map((item) => {
    const isActive = item.href === "/reports";

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
          isActive
            ? "bg-[#e4f6ed] text-[#16876b]"
            : "text-[#849890] hover:bg-[#e4f6ed] hover:text-[#16876b]"
        }`}
      >
        <span className="text-lg">{item.icon}</span>
        <span>{item.label}</span>
        {isActive && (
          <span
            className="ml-auto h-2 w-2 rounded-full bg-[#16876b]"
            aria-hidden="true"
          />
        )}
      </Link>
    );
  })}
</nav>

          <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#e2f6ec] to-[#e6efff] p-5">
            <p className="text-sm font-bold text-[#285448]">
              Small steps matter
            </p>
            <p className="mt-2 text-xs leading-5 text-[#78948c]">
              Build healthier financial habits, one day at a time.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-5 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#82958f] transition hover:bg-[#f5faf8] hover:text-[#16876b] disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </aside>

        <section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#91a49c]">
                Personal Finance
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#183f36] sm:text-3xl">
                Financial Reports
              </h1>
              <p className="mt-2 text-sm text-[#91a49c]">
                Understand your spending, income, and financial progress.
              </p>
            </div>

            <Link
              href="/dashboard"
              className="rounded-xl border border-[#e3ece6] bg-white px-4 py-2.5 text-sm font-semibold text-[#55776b] transition hover:bg-[#eaf7f0]"
            >
              Back to Overview
            </Link>
          </header>

          <div className="mb-7 rounded-2xl border border-[#e6efea] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)] sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#285448]">
                Report period
              </h2>
              <p className="mt-1 text-xs text-[#91a49c]">
                Choose a period to update your financial reports.
              </p>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
              {[
                {
                  label: "This month",
                  range: getCurrentMonthRange(),
                },
                {
                  label: "Last month",
                  range: getPreviousMonthRange(),
                },
                {
                  label: "Last 3 months",
                  range: getLastThreeMonthsRange(),
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.label, preset.range)}
                  className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                    activePreset === preset.label
                      ? "bg-[#16876b] text-white"
                      : "bg-[#f3f8f5] text-[#71877f] hover:bg-[#e4f6ed] hover:text-[#16876b]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-[#71877f]">
                  Start date
                </span>
                <input
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(event) =>
                    handleCustomDateChange("startDate", event.target.value)
                  }
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none transition focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-[#71877f]">
                  End date
                </span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  max="9999-12-31"
                  onChange={(event) =>
                    handleCustomDateChange("endDate", event.target.value)
                  }
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none transition focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#91a49c]">
                {startDate && endDate
                  ? `${formatDate(startDate)} – ${formatDate(endDate)}`
                  : "Select a date range"}
              </p>

              <button
                type="button"
                onClick={() => void loadReports()}
                disabled={loading || !startDate || !endDate || startDate > endDate}
                className="rounded-xl bg-[#e4f6ed] px-5 py-2.5 text-xs font-bold text-[#16876b] transition hover:bg-[#d7f0e3] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Updating..." : "Apply filters"}
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-[#f1d6d2] bg-[#fff6f4] px-4 py-3 text-sm text-[#b75d54]">
              {error}
            </div>
          )}

          {loading && !summary ? (
            <div className="rounded-2xl border border-[#e6efea] bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#e2f1e9] border-t-[#16876b]" />
              <p className="text-sm font-medium text-[#78948c]">
                Preparing your financial reports...
              </p>
            </div>
          ) : (
            <>
              <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)]">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-medium text-[#82958d]">
                      Total Income
                    </p>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f6ed] text-lg text-[#16876b]">
                      ↗
                    </span>
                  </div>
                  <p className="text-2xl font-bold tracking-tight text-[#16876b]">
                    {formatAmount(summary?.totalIncome ?? "0")}
                  </p>
                  <p className="mt-2 text-xs text-[#9aaca4]">
                    Income during selected period
                  </p>
                </div>

                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)]">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-medium text-[#82958d]">
                      Total Expenses
                    </p>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0ed] text-lg text-[#d17b70]">
                      ↘
                    </span>
                  </div>
                  <p className="text-2xl font-bold tracking-tight text-[#d17b70]">
                    {formatAmount(summary?.totalExpense ?? "0")}
                  </p>
                  <p className="mt-2 text-xs text-[#9aaca4]">
                    Expenses during selected period
                  </p>
                </div>

                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)] sm:col-span-2 xl:col-span-1">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-medium text-[#82958d]">
                      Net Balance
                    </p>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0ff] text-lg text-[#7189c5]">
                      ◈
                    </span>
                  </div>
                  <p
                    className={`text-2xl font-bold tracking-tight ${
                      Number(summary?.balance ?? 0) >= 0
                        ? "text-[#16876b]"
                        : "text-[#d17b70]"
                    }`}
                  >
                    {formatAmount(summary?.balance ?? "0")}
                  </p>
                  <p className="mt-2 text-xs text-[#9aaca4]">
                    Income minus expenses
                  </p>
                </div>
              </div>

              <div className="mb-7 grid gap-5 xl:grid-cols-2">
                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)] sm:p-6">
                  <div className="mb-6">
                    <h2 className="text-base font-bold text-[#285448]">
                      Income vs Expenses
                    </h2>
                    <p className="mt-1 text-xs text-[#91a49c]">
                      Comparison for the selected period
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#71877f]">
                          Income
                        </span>
                        <span className="text-sm font-bold text-[#16876b]">
                          {formatAmount(summary?.totalIncome ?? "0")}
                        </span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-[#edf4ef]">
                        <div
                          className="h-full rounded-full bg-[#73c69a] transition-all"
                          style={{ width: `${incomePercentage}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#71877f]">
                          Expenses
                        </span>
                        <span className="text-sm font-bold text-[#d17b70]">
                          {formatAmount(summary?.totalExpense ?? "0")}
                        </span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-[#edf4ef]">
                        <div
                          className="h-full rounded-full bg-[#e8a096] transition-all"
                          style={{ width: `${expensePercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap gap-5 border-t border-[#edf2ef] pt-5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#73c69a]" />
                      <span className="text-xs text-[#82958d]">
                        Income
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#e8a096]" />
                      <span className="text-xs text-[#82958d]">
                        Expenses
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)] sm:p-6">
                  <div className="mb-5">
                    <h2 className="text-base font-bold text-[#285448]">
                      Monthly Snapshot
                    </h2>
                    <p className="mt-1 text-xs text-[#91a49c]">
                      {monthName
                        ? `Full month of ${monthName}`
                        : "Monthly financial summary"}
                    </p>
                  </div>

                  {monthlyReport ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-xl bg-[#f3faf6] p-4">
                        <span className="text-sm font-medium text-[#71877f]">
                          Income
                        </span>
                        <span className="font-bold text-[#16876b]">
                          {formatAmount(monthlyReport.totalIncome)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-[#fff7f5] p-4">
                        <span className="text-sm font-medium text-[#71877f]">
                          Expenses
                        </span>
                        <span className="font-bold text-[#d17b70]">
                          {formatAmount(monthlyReport.totalExpense)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-[#f3f6ff] p-4">
                        <span className="text-sm font-medium text-[#71877f]">
                          Net balance
                        </span>
                        <span
                          className={`font-bold ${
                            Number(monthlyReport.balance) >= 0
                              ? "text-[#16876b]"
                              : "text-[#d17b70]"
                          }`}
                        >
                          {formatAmount(monthlyReport.balance)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="py-8 text-center text-sm text-[#91a49c]">
                      No monthly report available.
                    </p>
                  )}
                </div>
              </div>

              <div className="mb-7 rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)] sm:p-6">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#285448]">
                      Expenses by Category
                    </h2>
                    <p className="mt-1 text-xs text-[#91a49c]">
                      How your expenses are distributed
                    </p>
                  </div>

                  <span className="rounded-xl bg-[#fff3f0] px-3 py-2 text-xs font-bold text-[#c77b70]">
                    Total: {formatAmount(expensesReport?.totalExpense ?? "0")}
                  </span>
                </div>

                {expensesReport?.categories.length ? (
                  <div className="space-y-5">
                    {expensesReport.categories.map((category) => (
                      <div key={category.categoryId}>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#55776b]">
                            {category.categoryName}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-medium text-[#91a49c]">
                              {category.percentage.toFixed(2)}%
                            </span>
                            <span className="min-w-24 text-right text-sm font-bold text-[#285448]">
                              {formatAmount(category.totalExpense)}
                            </span>
                          </div>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-[#edf4ef]">
                          <div
                            className="h-full rounded-full bg-[#8fc9a9] transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, category.percentage),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#f7faf8] px-5 py-12 text-center">
                    <div className="mb-3 text-3xl">▦</div>
                    <p className="text-sm font-semibold text-[#55776b]">
                      No expense data for this period
                    </p>
                    <p className="mt-2 text-xs text-[#91a49c]">
                      Add expense transactions to see your category breakdown.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#e5eee9] bg-white p-5 shadow-[0_4px_20px_rgba(38,84,67,0.03)]">
                  <p className="text-sm font-semibold text-[#82958d]">
                    Highest spending category
                  </p>
                  {highestCategory ? (
                    <>
                      <h3 className="mt-3 text-xl font-bold text-[#285448]">
                        {highestCategory.categoryName}
                      </h3>
                      <p className="mt-2 text-sm text-[#d17b70]">
                        {formatAmount(highestCategory.totalExpense)} ·{" "}
                        {highestCategory.percentage.toFixed(2)}% of expenses
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-[#91a49c]">
                      No spending recorded in this period.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#e5eee9] bg-gradient-to-br from-[#eaf7f0] to-[#eff3ff] p-5">
                  <p className="text-sm font-semibold text-[#55776b]">
                    Financial insight
                  </p>
                  <p className="mt-3 text-sm leading-6 text-[#71877f]">
                    {totalIncome + totalExpense === 0
                      ? "Start recording your income and expenses to discover useful insights about your finances."
                      : totalIncome >= totalExpense
                        ? "Your income is higher than your expenses during this period. Keep building healthy financial habits."
                        : "Your expenses are higher than your income during this period. Reviewing your spending categories may help you find areas to adjust."}
                  </p>
                </div>
              </div>

              <p className="mt-8 text-center text-xs text-[#a0b1aa]">
                Reports are calculated from your recorded transactions.
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
