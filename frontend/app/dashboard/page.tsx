"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Summary = {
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

type Transaction = {
  id: number;
  amount: string;
  type: "income" | "expense";
  description: string | null;
  transactionDate: string;
  category?: {
    id: number;
    name: string;
    type: string;
  };
};

type Budget = {
  id: number;
  amount: string;
  startDate: string;
  endDate: string;
  category?: {
    id: number;
    name: string;
  };
};

type BudgetSummary = {
  budgetAmount: string;
  spentAmount: string;
  remainingAmount: string;
  spentPercentage: number;
};

type FinancialGoal = {
  id: number;
  title: string;
  targetAmount: string;
  deadline: string;
  description: string | null;
  status: "active" | "completed";
};

type GoalSummary = {
  targetAmount: string;
  savedAmount: string;
  remainingAmount: string;
  progressPercentage: number;
  status: string;
};

type ApiResult<T> = {
  ok: boolean;
  status: number;
  data: T | null;
};

const navigation = [
  { label: "Overview", icon: "◫", active: true },
  { label: "Transactions", icon: "↔", active: false },
  { label: "Categories", icon: "▦", active: false },
  { label: "Budgets", icon: "◷", active: false },
  { label: "Financial Goals", icon: "✧", active: false },
  { label: "Reports", icon: "▥", active: false },
];

async function fetchApi<T>(url: string): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
    });

    const text = await response.text();
    let data: T | null = null;

    if (text) {
      try {
        data = JSON.parse(text) as T;
      } catch {
        data = null;
      }
    }

    return {
      ok: response.ok,
      status: response.status,
      data,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
    };
  }
}

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatAmount(value: string | number | null | undefined): string {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return "0";
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(100, Math.max(0, value));
}

function getErrorMessage(data: unknown): string {
  if (
    data &&
    typeof data === "object" &&
    "message" in data
  ) {
    const message = (data as { message?: unknown }).message;

    if (typeof message === "string") {
      return message;
    }

    if (Array.isArray(message)) {
      return message.join(", ");
    }
  }

  return "Something went wrong while loading your financial data.";
}

export default function DashboardPage() {
  const router = useRouter();

  const [summary, setSummary] = useState<Summary | null>(null);
  const [categories, setCategories] = useState<CategoryExpense[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<
    { budget: Budget; summary: BudgetSummary | null }[]
  >([]);
  const [goals, setGoals] = useState<
    { goal: FinancialGoal; summary: GoalSummary | null }[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const currentDate = new Date();
  const monthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(currentDate);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      const now = new Date();
      const startDate = localDateString(
        new Date(now.getFullYear(), now.getMonth(), 1),
      );
      const endDate = localDateString(
        new Date(now.getFullYear(), now.getMonth() + 1, 0),
      );

      const query = `startDate=${startDate}&endDate=${endDate}`;

      try {
        const [
          summaryResult,
          categoryResult,
          transactionResult,
          budgetResult,
          goalResult,
        ] = await Promise.all([
          fetchApi<Summary>(`/api/reports/summary?${query}`),
          fetchApi<{
            categories?: CategoryExpense[];
          }>(`/api/reports/expenses-by-category?${query}`),
          fetchApi<Transaction[]>("/api/transactions"),
          fetchApi<Budget[]>("/api/budgets"),
          fetchApi<FinancialGoal[]>("/api/financial-goals"),
        ]);

        if (cancelled) return;

        const results = [
          summaryResult,
          categoryResult,
          transactionResult,
          budgetResult,
          goalResult,
        ];

        if (results.some((result) => result.status === 401)) {
          router.replace("/login");
          router.refresh();
          return;
        }

        const failedResult = results.find(
          (result) => !result.ok && result.status !== 0,
        );

        if (failedResult) {
          setError(getErrorMessage(failedResult.data));
        } else if (results.some((result) => result.status === 0)) {
          setError("Unable to connect to the server. Please try again.");
        }

        if (summaryResult.ok && summaryResult.data) {
          setSummary(summaryResult.data);
        }

        if (categoryResult.ok && categoryResult.data) {
          setCategories(categoryResult.data.categories ?? []);
        }

        if (
          transactionResult.ok &&
          Array.isArray(transactionResult.data)
        ) {
          setTransactions(transactionResult.data);
        }

        const budgetList =
          budgetResult.ok && Array.isArray(budgetResult.data)
            ? budgetResult.data
            : [];

        const goalList =
          goalResult.ok && Array.isArray(goalResult.data)
            ? goalResult.data
            : [];

        const budgetDetails = await Promise.all(
          budgetList.map(async (budget) => {
            const result = await fetchApi<BudgetSummary>(
              `/api/budgets/${budget.id}/summary`,
            );

            if (result.status === 401) {
              return { budget, summary: null, unauthorized: true };
            }

            return {
              budget,
              summary: result.ok ? result.data : null,
              unauthorized: false,
            };
          }),
        );

        const goalDetails = await Promise.all(
          goalList.map(async (goal) => {
            const result = await fetchApi<GoalSummary>(
              `/api/financial-goals/${goal.id}/summary`,
            );

            if (result.status === 401) {
              return { goal, summary: null, unauthorized: true };
            }

            return {
              goal,
              summary: result.ok ? result.data : null,
              unauthorized: false,
            };
          }),
        );

        if (cancelled) return;

        if (
          budgetDetails.some((item) => item.unauthorized) ||
          goalDetails.some((item) => item.unauthorized)
        ) {
          router.replace("/login");
          router.refresh();
          return;
        }

        setBudgets(
          budgetDetails.map(({ budget, summary: budgetSummary }) => ({
            budget,
            summary: budgetSummary,
          })),
        );

        setGoals(
          goalDetails.map(({ goal, summary: goalSummary }) => ({
            goal,
            summary: goalSummary,
          })),
        );
      } catch {
        if (!cancelled) {
          setError("Unable to load your dashboard. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router]);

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

  const recentTransactions = transactions.slice(0, 5);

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
            {navigation.map((item) => (
              (item.label === "Transactions" || item.label === "Categories" || item.label === "Budgets" || item.label === "Financial Goals") ? (
                <Link
                  key={item.label}
                  href={item.label === "Transactions" ? "/transactions" : item.label === "Categories" ? "/categories" : item.label === "Budgets" ? "/budgets" : "/financial-goals"}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#e4f6ed] hover:text-[#16876b]"
                >
                  <span className="text-lg">{item.label === "Transactions" ? "↔" : item.label === "Categories" ? "▦" : item.label === "Budgets" ? "◷" : "◎"}</span>
                  {item.label}
                </Link>
              ) : (
                <div
                  key={item.label}
                  title={
                    item.active
                      ? "Current page"
                      : "This section will be implemented next"
                  }
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
                    item.active
                      ? "bg-[#e4f6ed] text-[#16876b]"
                      : "text-[#849890] opacity-70"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  {item.label}
                  {!item.active && (
                    <span className="ml-auto text-[10px] text-[#a9b8b2]">
                      Soon
                    </span>
                  )}
                </div>
              )
            ))}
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
          <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#91a49c]">
                Personal Finance
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#183f36] sm:text-3xl">
                Financial Overview
              </h1>
              <p className="mt-2 text-sm text-[#91a49c]">
                Your finances, all in one place.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden rounded-xl border border-[#e5eeea] bg-white px-4 py-2.5 text-sm text-[#71877f] sm:block">
                {monthName}
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#dff3e9] font-bold text-[#16876b]">
                M
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="rounded-xl border border-[#e5eeea] bg-white px-3 py-2.5 text-xs font-semibold text-[#71877f] hover:text-[#16876b] lg:hidden"
              >
                {signingOut ? "..." : "Sign out"}
              </button>
            </div>
          </header>

          {error && (
            <div className="mb-6 rounded-2xl border border-[#f3d9d0] bg-[#fff7f4] px-5 py-4 text-sm text-[#b65d43]">
              {error}
            </div>
          )}

          {loading && (
            <div className="mb-6 rounded-2xl border border-[#dceee5] bg-white px-5 py-4 text-sm text-[#648177]">
              Loading your financial data...
            </div>
          )}

          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: "Total Income",
                value: summary?.totalIncome,
                subtitle: "Selected month",
                icon: "↗",
                color: "bg-[#e2f6ec] text-[#16876b]",
              },
              {
                title: "Total Expenses",
                value: summary?.totalExpense,
                subtitle: "Selected month",
                icon: "↘",
                color: "bg-[#fff0e9] text-[#d77b55]",
              },
              {
                title: "Balance",
                value: summary?.balance,
                subtitle: "Income minus expenses",
                icon: "◈",
                color: "bg-[#e9efff] text-[#6685c7]",
              },
            ].map((card) => (
              <article
                key={card.title}
                className="rounded-2xl border border-[#edf2ef] bg-white p-5 shadow-[0_5px_25px_rgba(30,80,65,0.025)]"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#82958f]">
                    {card.title}
                  </p>
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${card.color}`}
                  >
                    {card.icon}
                  </span>
                </div>
                <p className="mt-5 text-3xl font-bold tracking-tight text-[#244b40]">
                  {loading && !summary
                    ? "..."
                    : formatAmount(card.value)}
                </p>
                <p className="mt-2 text-xs text-[#a0b1aa]">
                  {card.subtitle}
                </p>
              </article>
            ))}
          </div>

          <div className="mb-8 grid gap-5 xl:grid-cols-5">
            <article className="rounded-2xl border border-[#edf2ef] bg-white p-6 xl:col-span-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#285448]">
                    Monthly Report
                  </h2>
                  <p className="mt-1 text-xs text-[#9aaba4]">
                    Income, expenses and balance
                  </p>
                </div>
                <span className="rounded-lg bg-[#f2f8f5] px-3 py-2 text-xs text-[#82958f]">
                  {monthName}
                </span>
              </div>

              {summary ? (
                <div className="mt-8 space-y-6">
                  {[
                    {
                      label: "Income",
                      value: Number(summary.totalIncome),
                      color: "bg-[#62b99a]",
                    },
                    {
                      label: "Expenses",
                      value: Number(summary.totalExpense),
                      color: "bg-[#e9a181]",
                    },
                  ].map((item) => {
                    const maximum = Math.max(
                      Number(summary.totalIncome),
                      Number(summary.totalExpense),
                      1,
                    );
                    const width = Math.min(
                      100,
                      Math.max(0, (item.value / maximum) * 100),
                    );

                    return (
                      <div key={item.label}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-medium text-[#648177]">
                            {item.label}
                          </span>
                          <span className="font-semibold text-[#35594f]">
                            {formatAmount(item.value)}
                          </span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-[#f0f5f2]">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div className="rounded-xl bg-[#f5faf8] p-4">
                    <p className="text-xs text-[#82958f]">
                      Net balance this month
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#285448]">
                      {formatAmount(summary.balance)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-8 flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[#dceae3] bg-[#fbfdfc]">
                  <span className="text-3xl text-[#9bcfba]">▥</span>
                  <p className="mt-3 text-sm font-semibold text-[#648177]">
                    No report data available
                  </p>
                  <p className="mt-1 text-xs text-[#a0b1aa]">
                    Your monthly report will appear here.
                  </p>
                </div>
              )}
            </article>

            <article className="rounded-2xl border border-[#edf2ef] bg-white p-6 xl:col-span-2">
              <h2 className="font-bold text-[#285448]">
                Expenses by Category
              </h2>
              <p className="mt-1 text-xs text-[#9aaba4]">
                Expense distribution this month
              </p>

              {categories.length > 0 ? (
                <div className="mt-7 space-y-5">
                  {categories.slice(0, 6).map((category) => (
                    <div key={category.categoryId}>
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-[#648177]">
                          {category.categoryName}
                        </span>
                        <span className="shrink-0 text-[#82958f]">
                          {formatAmount(category.totalExpense)} آ·{" "}
                          {Math.round(category.percentage)}%
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#f0f5f2]">
                        <div
                          className="h-full rounded-full bg-[#78bea2]"
                          style={{
                            width: `${clampPercentage(category.percentage)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-8 flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[#dceae3] bg-[#fbfdfc]">
                  <span className="text-3xl text-[#9bcfba]">◉</span>
                  <p className="mt-3 text-sm font-semibold text-[#648177]">
                    No expense data yet
                  </p>
                  <p className="mt-1 text-center text-xs text-[#a0b1aa]">
                    Category breakdown will appear here.
                  </p>
                </div>
              )}
            </article>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <article className="rounded-2xl border border-[#edf2ef] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#285448]">
                    Recent Transactions
                  </h2>
                  <p className="mt-1 text-xs text-[#9aaba4]">
                    Your latest income and expenses
                  </p>
                </div>
                <span className="text-lg text-[#9bcfba]">↔</span>
              </div>

              {recentTransactions.length > 0 ? (
                <div className="mt-5 divide-y divide-[#edf2ef]">
                  {recentTransactions.map((transaction) => {
                    const isIncome = transaction.type === "income";

                    return (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between gap-3 py-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              isIncome
                                ? "bg-[#e2f6ec] text-[#16876b]"
                                : "bg-[#fff0e9] text-[#d77b55]"
                            }`}
                          >
                            {isIncome ? "↗" : "↘"}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#35594f]">
                              {transaction.description ||
                                transaction.category?.name ||
                                "Transaction"}
                            </p>
                            <p className="mt-1 text-xs text-[#a0b1aa]">
                              {formatDate(transaction.transactionDate)}
                            </p>
                          </div>
                        </div>
                        <p
                          className={`shrink-0 text-sm font-bold ${
                            isIncome ? "text-[#16876b]" : "text-[#d77b55]"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatAmount(transaction.amount)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-[#dceae3] px-4 py-9 text-center">
                  <p className="text-sm font-semibold text-[#648177]">
                    No transactions yet
                  </p>
                  <p className="mt-2 text-xs text-[#a0b1aa]">
                    Your recent transactions will appear here.
                  </p>
                </div>
              )}
            </article>

            <article className="rounded-2xl border border-[#edf2ef] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-[#285448]">
                    Budget & Financial Goals
                  </h2>
                  <p className="mt-1 text-xs text-[#9aaba4]">
                    Track your plans and progress
                  </p>
                </div>
                <span className="text-lg text-[#9bcfba]">✧</span>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <h3 className="mb-3 text-sm font-bold text-[#648177]">
                    Budgets
                  </h3>

                  {budgets.length > 0 ? (
                    <div className="space-y-4">
                      {budgets.slice(0, 3).map(({ budget, summary: budgetSummary }) => (
                        <div
                          key={budget.id}
                          className="rounded-xl bg-[#fbfdfc] p-4"
                        >
                          <div className="flex justify-between gap-3">
                            <p className="text-sm font-semibold text-[#648177]">
                              {budget.category?.name || "Budget"}
                            </p>
                            <p className="shrink-0 text-xs text-[#82958f]">
                              {budgetSummary
                                ? `${Math.round(budgetSummary.spentPercentage)}% used`
                                : "Details unavailable"}
                            </p>
                          </div>

                          {budgetSummary && (
                            <>
                              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eaf1ed]">
                                <div
                                  className="h-full rounded-full bg-[#78bea2]"
                                  style={{
                                    width: `${clampPercentage(budgetSummary.spentPercentage)}%`,
                                  }}
                                />
                              </div>
                              <div className="mt-2 flex justify-between text-xs text-[#91a49c]">
                                <span>
                                  Spent {formatAmount(budgetSummary.spentAmount)}
                                </span>
                                <span>
                                  Remaining {formatAmount(budgetSummary.remainingAmount)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#fbfdfc] p-4">
                      <p className="text-sm font-semibold text-[#648177]">
                        No budgets created yet
                      </p>
                      <p className="mt-1 text-xs text-[#a0b1aa]">
                        Your spending limits will appear here.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-bold text-[#648177]">
                    Financial Goals
                  </h3>

                  {goals.length > 0 ? (
                    <div className="space-y-4">
                      {goals.slice(0, 3).map(({ goal, summary: goalSummary }) => (
                        <div
                          key={goal.id}
                          className="rounded-xl bg-[#fbfdfc] p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-semibold text-[#648177]">
                              {goal.title}
                            </p>
                            <span className="shrink-0 text-xs text-[#82958f]">
                              {goalSummary
                                ? `${Math.round(goalSummary.progressPercentage)}%`
                                : goal.status}
                            </span>
                          </div>

                          {goalSummary && (
                            <>
                              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eaf1ed]">
                                <div
                                  className="h-full rounded-full bg-[#91a9d8]"
                                  style={{
                                    width: `${clampPercentage(goalSummary.progressPercentage)}%`,
                                  }}
                                />
                              </div>
                              <div className="mt-2 flex justify-between text-xs text-[#91a49c]">
                                <span>
                                  Saved {formatAmount(goalSummary.savedAmount)}
                                </span>
                                <span>
                                  Target {formatAmount(goalSummary.targetAmount)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#fbfdfc] p-4">
                      <p className="text-sm font-semibold text-[#648177]">
                        No financial goals yet
                      </p>
                      <p className="mt-1 text-xs text-[#a0b1aa]">
                        Your savings goals will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          </div>

          <footer className="mt-10 border-t border-[#e8efec] pt-6 text-center text-xs text-[#a0b1aa]">
            آ© 2026 Mintly. Personal Finance Management.
          </footer>
        </section>
      </div>
    </main>
  );
}


