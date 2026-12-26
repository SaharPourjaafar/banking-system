"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Category = {
  id: number;
  name: string;
  type: "income" | "expense";
};

type BudgetSummary = {
  budgetAmount: string;
  spentAmount: string;
  remainingAmount: string;
  spentPercentage: number;
};

type Budget = {
  id: number;
  amount: string;
  startDate: string;
  endDate: string;
  categoryId: number;
  category?: Category;
  summary?: BudgetSummary | null;
};

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatAmount(value: string | number): string {
  const amount = Number(value);

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getErrorMessage(data: unknown): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;

    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(", ");
  }

  return "Something went wrong. Please try again.";
}

async function readResponse(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function getDefaultDates() {
  const now = new Date();

  return {
    startDate: localDateString(
      new Date(now.getFullYear(), now.getMonth(), 1),
    ),
    endDate: localDateString(
      new Date(now.getFullYear(), now.getMonth() + 1, 0),
    ),
  };
}

export default function BudgetsPage() {
  const router = useRouter();

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const defaultDates = getDefaultDates();

  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [startDate, setStartDate] = useState(defaultDates.startDate);
  const [endDate, setEndDate] = useState(defaultDates.endDate);

  const expenseCategories = categories.filter(
    (category) => category.type === "expense",
  );

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [budgetResponse, categoryResponse] = await Promise.all([
        fetch("/api/budgets", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);

      const [budgetData, categoryData] = await Promise.all([
        readResponse(budgetResponse),
        readResponse(categoryResponse),
      ]);

      if (
        budgetResponse.status === 401 ||
        categoryResponse.status === 401
      ) {
        router.replace("/login");
        router.refresh();
        return;
      }

      if (!budgetResponse.ok) {
        throw new Error(getErrorMessage(budgetData));
      }

      if (!categoryResponse.ok) {
        throw new Error(getErrorMessage(categoryData));
      }

      const loadedBudgets: Budget[] = Array.isArray(budgetData)
        ? budgetData
        : [];

      const loadedCategories: Category[] = Array.isArray(categoryData)
        ? categoryData
        : [];

      const budgetsWithSummaries = await Promise.all(
        loadedBudgets.map(async (budget) => {
          try {
            const response = await fetch(
              `/api/budgets/${budget.id}/summary`,
              { cache: "no-store" },
            );

            if (response.status === 401) {
              router.replace("/login");
              router.refresh();
              return { ...budget, summary: null };
            }

            if (!response.ok) {
              return { ...budget, summary: null };
            }

            const summaryData = await readResponse(response);

            return {
              ...budget,
              summary: summaryData as BudgetSummary,
            };
          } catch {
            return { ...budget, summary: null };
          }
        }),
      );

      setBudgets(budgetsWithSummaries);
      setCategories(loadedCategories);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your budgets.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadData]);

  const filteredBudgets = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return budgets.filter((budget) => {
      const categoryName = budget.category?.name ?? "";

      return (
        !normalizedSearch ||
        categoryName.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [budgets, search]);

  const totalBudget = budgets.reduce(
    (sum, budget) => sum + Number(budget.amount),
    0,
  );

  const totalSpent = budgets.reduce(
    (sum, budget) => sum + Number(budget.summary?.spentAmount ?? 0),
    0,
  );

  const totalRemaining = budgets.reduce(
    (sum, budget) => sum + Number(budget.summary?.remainingAmount ?? 0),
    0,
  );

  function resetForm() {
    setAmount("");
    setCategoryId("");
    setStartDate(defaultDates.startDate);
    setEndDate(defaultDates.endDate);
    setEditingBudget(null);
    setShowForm(false);
  }

  function openCreateForm() {
    setError("");
    setSuccess("");
    resetForm();
    setShowForm(true);
  }

  function openEditForm(budget: Budget) {
    setError("");
    setSuccess("");
    setEditingBudget(budget);
    setAmount(budget.amount);
    setCategoryId(String(budget.categoryId));
    setStartDate(budget.startDate.slice(0, 10));
    setEndDate(budget.endDate.slice(0, 10));
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid budget amount greater than zero.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
      setError("Amount can have up to two decimal places.");
      return;
    }

    if (!categoryId) {
      setError("Please select an expense category.");
      return;
    }

    if (!startDate || !endDate) {
      setError("Please select both start and end dates.");
      return;
    }

    if (startDate > endDate) {
      setError("The end date must be on or after the start date.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        amount: numericAmount,
        categoryId: Number(categoryId),
        startDate,
        endDate,
      };

      const response = await fetch(
        editingBudget
          ? `/api/budgets/${editingBudget.id}`
          : "/api/budgets",
        {
          method: editingBudget ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await readResponse(response);

      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setSuccess(
        editingBudget
          ? "Budget updated successfully."
          : "Budget created successfully.",
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save this budget.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(budget: Budget) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the budget for ${budget.category?.name ?? "this category"}?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(budget.id);

    try {
      const response = await fetch(`/api/budgets/${budget.id}`, {
        method: "DELETE",
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setBudgets((current) =>
        current.filter((item) => item.id !== budget.id),
      );

      setSuccess("Budget deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete this budget.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6faf7] text-[#244c40]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-[#e8efea] bg-white px-5 py-7 lg:flex lg:flex-col">
          <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ddf3e9] text-xl font-bold text-[#16876b]">
              m
            </span>
            <span className="text-xl font-bold tracking-tight text-[#244c40]">
              mintly
            </span>
          </Link>

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a0b0a8]">
            Workspace
          </p>

          <nav className="space-y-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#f5faf8] hover:text-[#16876b]"
            >
              <span className="text-lg">◉</span>
              Overview
            </Link>

            <Link
              href="/transactions"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#f5faf8] hover:text-[#16876b]"
            >
              <span className="text-lg">↔</span>
              Transactions
            </Link>

            <Link
              href="/categories"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#e4f6ed] hover:text-[#16876b]"
            >
              <span className="text-lg">▦</span>
              Categories
            </Link>

            <Link
              href="/budgets"
              className="flex items-center gap-3 rounded-xl bg-[#e4f6ed] px-4 py-3 text-sm font-semibold text-[#16876b]"
            >
              <span className="text-lg">◷</span>
              Budgets
            </Link>

            <Link
              href="/financial-goals"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#e4f6ed] hover:text-[#16876b]"
            >
              <span className="text-lg">◎</span>
              Financial Goals
            </Link>

            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] opacity-60">
              <span className="text-lg">▤</span>
              Reports
              <span className="ml-auto text-[9px]">SOON</span>
            </div>
          </nav>

          <div className="mt-auto rounded-2xl bg-[#f0f8f3] p-4">
            <div className="text-sm font-semibold text-[#397d65]">
              Small steps matter
            </div>
            <p className="mt-2 text-xs leading-5 text-[#829189]">
              Keep an eye on your spending and make your money work for you.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-[#91a49c] hover:text-[#16876b]"
                >
                  Personal Finance / Overview
                </Link>

                <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#183f36] sm:text-3xl">
                  Budgets
                </h1>

                <p className="mt-2 text-sm text-[#91a49c]">
                  Plan your spending and stay on top of your limits.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#126e57]"
              >
                + Create budget
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mb-5 rounded-xl border border-[#d6eee0] bg-[#edf8f1] px-4 py-3 text-sm text-[#287553]"
              >
                {success}
              </div>
            )}

            <section className="mb-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-[0_3px_15px_rgba(36,76,64,0.03)]">
                <p className="text-xs font-medium text-[#91a49c]">
                  Total budget amount
                </p>
                <p className="mt-3 text-2xl font-bold text-[#244c40]">
                  {formatAmount(totalBudget)}
                </p>
                <p className="mt-1 text-xs text-[#a0b0a8]">
                  Across all listed budgets
                </p>
              </div>

              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-[0_3px_15px_rgba(36,76,64,0.03)]">
                <p className="text-xs font-medium text-[#91a49c]">
                  Total spent
                </p>
                <p className="mt-3 text-2xl font-bold text-[#d18a52]">
                  {formatAmount(totalSpent)}
                </p>
                <p className="mt-1 text-xs text-[#a0b0a8]">
                  Based on each budget period
                </p>
              </div>

              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-[0_3px_15px_rgba(36,76,64,0.03)]">
                <p className="text-xs font-medium text-[#91a49c]">
                  Total remaining
                </p>
                <p className="mt-3 text-2xl font-bold text-[#397d65]">
                  {formatAmount(totalRemaining)}
                </p>
                <p className="mt-1 text-xs text-[#a0b0a8]">
                  Combined remaining amounts
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-[0_3px_15px_rgba(36,76,64,0.03)] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#285448]">
                    Your budgets
                  </h2>
                  <p className="mt-1 text-xs text-[#9aaba4]">
                    {budgets.length} budget(s) created
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by category..."
                    className="w-full rounded-xl border border-[#e5eee8] bg-[#fbfdfc] px-4 py-2.5 text-sm text-[#285448] outline-none transition placeholder:text-[#a6b5ae] focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-[#82958f]">
                  Loading budgets...
                </div>
              ) : filteredBudgets.length > 0 ? (
                <div className="mt-6 grid gap-5 xl:grid-cols-2">
                  {filteredBudgets.map((budget) => {
                    const summary = budget.summary;
                    const spent = Number(summary?.spentAmount ?? 0);
                    const limit = Number(budget.amount);
                    const percentage = Number(
                      summary?.spentPercentage ?? 0,
                    );
                    const safePercentage = Number.isFinite(percentage)
                      ? Math.min(Math.max(percentage, 0), 100)
                      : 0;
                    const isOverBudget = spent > limit;
                    const categoryName =
                      budget.category?.name ?? "Uncategorized";

                    return (
                      <article
                        key={budget.id}
                        className="rounded-2xl border border-[#e8efea] bg-[#fcfefd] p-5 transition hover:border-[#d3e8dc] hover:shadow-[0_5px_20px_rgba(36,76,64,0.05)] sm:p-6"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e4f6ed] text-xl text-[#397d65]">
                              ◷
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-[#285448]">
                                {categoryName}
                              </h3>
                              <p className="mt-1 text-xs text-[#9aaba4]">
                                {formatDate(budget.startDate)} –{" "}
                                {formatDate(budget.endDate)}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(budget)}
                              aria-label={`Edit ${categoryName} budget`}
                              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#397d65] transition hover:bg-[#eaf6ef]"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDelete(budget)}
                              disabled={deletingId === budget.id}
                              aria-label={`Delete ${categoryName} budget`}
                              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#bd7770] transition hover:bg-[#fff0ee] disabled:opacity-50"
                            >
                              {deletingId === budget.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </div>

                        <div className="mt-7 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#9aaba4]">
                              Amount spent
                            </p>
                            <p className="mt-1 text-xl font-bold text-[#285448]">
                              {summary
                                ? formatAmount(summary.spentAmount)
                                : "—"}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-[#9aaba4]">
                              Budget limit
                            </p>
                            <p className="mt-1 text-base font-semibold text-[#648177]">
                              {formatAmount(budget.amount)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <span className="text-xs font-medium text-[#82958f]">
                              Spending progress
                            </span>

                            {summary ? (
                              <span
                                className={`text-xs font-bold ${
                                  isOverBudget
                                    ? "text-[#c56f64]"
                                    : "text-[#397d65]"
                                }`}
                              >
                                {formatAmount(percentage)}%
                              </span>
                            ) : (
                              <span className="text-xs text-[#a0b0a8]">
                                Unavailable
                              </span>
                            )}
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-[#edf3ef]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverBudget
                                  ? "bg-[#d9877c]"
                                  : "bg-[#73bd98]"
                              }`}
                              style={{ width: `${safePercentage}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#edf2ef] pt-4">
                          <span className="text-xs text-[#91a49c]">
                            {isOverBudget ? "Over budget" : "Remaining"}
                          </span>

                          <span
                            className={`text-sm font-bold ${
                              isOverBudget
                                ? "text-[#c56f64]"
                                : "text-[#397d65]"
                            }`}
                          >
                            {summary
                              ? formatAmount(summary.remainingAmount)
                              : "—"}
                          </span>
                        </div>

                        {isOverBudget && (
                          <p className="mt-3 rounded-lg bg-[#fff3f1] px-3 py-2 text-xs text-[#b66b61]">
                            You have exceeded this budget limit.
                          </p>
                        )}

                        {!summary && (
                          <p className="mt-3 rounded-lg bg-[#f5f8f6] px-3 py-2 text-xs text-[#82958f]">
                            Spending information could not be loaded.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-[#dceae3] bg-[#fbfdfc] px-4 py-14 text-center">
                  <div className="text-3xl text-[#9bcfba]">◷</div>

                  <p className="mt-3 text-sm font-semibold text-[#648177]">
                    {budgets.length === 0
                      ? "No budgets yet"
                      : "No matching budgets"}
                  </p>

                  <p className="mt-2 text-xs text-[#a0b1aa]">
                    {budgets.length === 0
                      ? "Create your first budget to start managing your spending."
                      : "Try another category name."}
                  </p>

                  {budgets.length === 0 && (
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="mt-5 rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57]"
                    >
                      Create your first budget
                    </button>
                  )}
                </div>
              )}
            </section>

            <p className="mt-6 text-center text-xs text-[#a0b0a8]">
              Mintly · Take control of your everyday finances
            </p>
          </div>
        </main>
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#173d32]/35 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              resetForm();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-form-title"
            className="my-auto w-full max-w-lg rounded-3xl border border-[#e8efea] bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="budget-form-title"
                  className="text-xl font-bold text-[#244c40]"
                >
                  {editingBudget ? "Edit budget" : "Create a budget"}
                </h2>

                <p className="mt-2 text-sm text-[#91a49c]">
                  Set a spending limit for an expense category.
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-xl px-3 py-2 text-lg text-[#91a49c] transition hover:bg-[#f3f8f5] hover:text-[#397d65] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="budget-amount"
                  className="mb-2 block text-xs font-semibold text-[#648177]"
                >
                  Budget amount
                </label>

                <input
                  id="budget-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="e.g. 500"
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none transition placeholder:text-[#b0beb7] focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div>
                <label
                  htmlFor="budget-category"
                  className="mb-2 block text-xs font-semibold text-[#648177]"
                >
                  Expense category
                </label>

                <select
                  id="budget-category"
                  required
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none transition focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                >
                  <option value="">Select a category</option>

                  {expenseCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {expenseCategories.length === 0 && (
                  <p className="mt-2 text-xs text-[#bd7770]">
                    You need an expense category before creating a budget.
                    Add one from the Transactions page.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="budget-start-date"
                    className="mb-2 block text-xs font-semibold text-[#648177]"
                  >
                    Start date
                  </label>

                  <input
                    id="budget-start-date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-3 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="budget-end-date"
                    className="mb-2 block text-xs font-semibold text-[#648177]"
                  >
                    End date
                  </label>

                  <input
                    id="budget-end-date"
                    type="date"
                    min={startDate || undefined}
                    required
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-3 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#f0f8f3] px-4 py-3 text-xs leading-5 text-[#648177]">
                Budgets for the same category cannot have overlapping date
                ranges.
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-xl border border-[#e3ece6] px-5 py-3 text-sm font-semibold text-[#648177] transition hover:bg-[#f7faf8] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || expenseCategories.length === 0}
                  className="rounded-xl bg-[#16876b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingBudget
                      ? "Save changes"
                      : "Create budget"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

