"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Category = {
  id: number;
  name: string;
  type: "income" | "expense";
};

type Transaction = {
  id: number;
  amount: string;
  type: "income" | "expense";
  description: string | null;
  transactionDate: string;
  category?: Category;
};

type FilterType = "all" | "income" | "expense";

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
  const date = new Date(value);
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

export default function TransactionsPage() {
  const router = useRouter();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [savingTransaction, setSavingTransaction] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    localDateString(new Date()),
  );

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryType, setNewCategoryType] = useState<
    "income" | "expense"
  >("expense");

  const loadData = useCallback(async () => {
    try {
      const [transactionResponse, categoryResponse] = await Promise.all([
        fetch("/api/transactions", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);

      const [transactionData, categoryData] = await Promise.all([
        readResponse(transactionResponse),
        readResponse(categoryResponse),
      ]);

      setError("");

      if (
        transactionResponse.status === 401 ||
        categoryResponse.status === 401
      ) {
        router.replace("/login");
        router.refresh();
        return;
      }

      if (!transactionResponse.ok) {
        throw new Error(getErrorMessage(transactionData));
      }

      if (!categoryResponse.ok) {
        throw new Error(getErrorMessage(categoryData));
      }

      setTransactions(
        Array.isArray(transactionData) ? transactionData as Transaction[] : [],
      );
      setCategories(
        Array.isArray(categoryData) ? categoryData as Category[] : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your transactions.",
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

  const availableCategories = categories.filter(
    (category) => category.type === type,
  );

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesType =
        filter === "all" || transaction.type === filter;

      const matchesSearch =
        !normalizedSearch ||
        (transaction.description ?? "").toLowerCase().includes(normalizedSearch) ||
        (transaction.category?.name ?? "").toLowerCase().includes(normalizedSearch);

      return matchesType && matchesSearch;
    });
  }, [transactions, filter, search]);

  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const balance = totalIncome - totalExpenses;

  async function handleCreateTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
      setError("Amount can have up to two decimal places.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    if (!transactionDate) {
      setError("Please select a transaction date.");
      return;
    }

    setSavingTransaction(true);

    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          type,
          categoryId: Number(categoryId),
          description: description.trim() || undefined,
          transactionDate,
        }),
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

      setAmount("");
      setDescription("");
      setCategoryId("");
      setTransactionDate(localDateString(new Date()));
      setShowTransactionForm(false);
      setSuccess("Transaction added successfully.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add transaction.",
      );
    } finally {
      setSavingTransaction(false);
    }
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const name = newCategoryName.trim();

    if (!name || name.length > 50) {
      setError("Category name must contain 1 to 50 characters.");
      return;
    }

    setSavingCategory(true);

    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type: newCategoryType,
        }),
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

      setNewCategoryName("");
      setShowCategoryForm(false);
      setSuccess("Category created successfully.");

      await loadData();

      if (
        data &&
        typeof data === "object" &&
        "id" in data &&
        typeof (data as { id: unknown }).id === "number"
      ) {
        const created = data as Category;
        setType(created.type);
        setCategoryId(String(created.id));
        setShowTransactionForm(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create category.",
      );
    } finally {
      setSavingCategory(false);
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
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#f5faf8] hover:text-[#16876b]"
            >
              <span className="text-lg">◉</span>
              Overview
            </Link>
            <Link
              href="/transactions"
              className="flex items-center gap-3 rounded-xl bg-[#e4f6ed] px-4 py-3 text-sm font-semibold text-[#16876b]"
            >
              <span className="text-lg">↔</span>
              Transactions
            </Link>
            <Link
              href="/budgets"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#e4f6ed] hover:text-[#16876b]"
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
            <Link
              href="/categories"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] transition hover:bg-[#e4f6ed] hover:text-[#16876b]"
            >
              <span className="text-lg">▦</span>
              Categories
            </Link>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#849890] opacity-60">
              <span className="text-lg">▤</span>
              Reports
              <span className="ml-auto text-[10px] text-[#a9b8b2]">Soon</span>
            </div>
          </nav>

          <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#e2f6ec] to-[#e6efff] p-5">
            <p className="text-sm font-bold text-[#285448]">
              Small steps matter
            </p>
            <p className="mt-2 text-xs leading-5 text-[#78948c]">
              Build healthier financial habits, one day at a time.
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-[#91a49c] hover:text-[#16876b]"
              >
                Personal Finance / Overview
              </Link>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#183f36] sm:text-3xl">
                Transactions
              </h1>
              <p className="mt-2 text-sm text-[#91a49c]">
                Keep track of where your money comes from and where it goes.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard"
                className="rounded-xl border border-[#e5eeea] bg-white px-4 py-3 text-sm font-semibold text-[#71877f] transition hover:text-[#16876b]"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setShowTransactionForm((value) => !value);
                }}
                className="rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#126e57]"
              >
                + Add Transaction
              </button>
            </div>
          </header>

          {error && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-[#f3d9d0] bg-[#fff7f4] px-5 py-4 text-sm text-[#b65d43]">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="font-bold"
                aria-label="Dismiss error"
              >
                أ—
              </button>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-[#dceee5] bg-[#f0faf4] px-5 py-4 text-sm text-[#28795c]">
              <span>{success}</span>
              <button
                type="button"
                onClick={() => setSuccess("")}
                className="font-bold"
                aria-label="Dismiss message"
              >
                أ—
              </button>
            </div>
          )}

          <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <article className="rounded-2xl border border-[#edf2ef] bg-white p-5 shadow-[0_5px_25px_rgba(30,80,65,0.025)]">
              <p className="text-sm font-medium text-[#82958f]">Total Income</p>
              <p className="mt-4 text-2xl font-bold text-[#16876b]">
                {loading ? "..." : formatAmount(totalIncome)}
              </p>
              <p className="mt-2 text-xs text-[#a0b1aa]">
                All recorded income
              </p>
            </article>
            <article className="rounded-2xl border border-[#edf2ef] bg-white p-5 shadow-[0_5px_25px_rgba(30,80,65,0.025)]">
              <p className="text-sm font-medium text-[#82958f]">Total Expenses</p>
              <p className="mt-4 text-2xl font-bold text-[#d77b55]">
                {loading ? "..." : formatAmount(totalExpenses)}
              </p>
              <p className="mt-2 text-xs text-[#a0b1aa]">
                All recorded expenses
              </p>
            </article>
            <article className="rounded-2xl border border-[#edf2ef] bg-white p-5 shadow-[0_5px_25px_rgba(30,80,65,0.025)]">
              <p className="text-sm font-medium text-[#82958f]">Net Balance</p>
              <p className="mt-4 text-2xl font-bold text-[#6685c7]">
                {loading ? "..." : formatAmount(balance)}
              </p>
              <p className="mt-2 text-xs text-[#a0b1aa]">
                Income minus expenses
              </p>
            </article>
          </div>

          {showTransactionForm && (
            <section className="mb-7 rounded-2xl border border-[#dceee5] bg-white p-6 shadow-[0_5px_25px_rgba(30,80,65,0.025)]">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#285448]">
                    Add a transaction
                  </h2>
                  <p className="mt-1 text-xs text-[#9aaba4]">
                    Enter the details of your income or expense.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTransactionForm(false)}
                  className="rounded-lg px-3 py-2 text-sm text-[#82958f] hover:bg-[#f5faf8]"
                >
                  Close أ—
                </button>
              </div>

              <form onSubmit={handleCreateTransaction} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <label className="text-sm font-medium text-[#648177]">
                  Transaction type
                  <select
                    value={type}
                    onChange={(event) => {
                      setType(event.target.value as "income" | "expense");
                      setCategoryId("");
                    }}
                    className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </label>

                <label className="text-sm font-medium text-[#648177]">
                  Amount
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    max="9999999999.99"
                    required
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="e.g. 45.50"
                    className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                  />
                </label>

                <label className="text-sm font-medium text-[#648177]">
                  Category
                  <select
                    required
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                  >
                    <option value="">Select a category</option>
                    {availableCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {availableCategories.length === 0 && (
                    <span className="mt-2 block text-xs text-[#c17a56]">
                      No {type} categories yet. Create one below.
                    </span>
                  )}
                </label>

                <label className="text-sm font-medium text-[#648177]">
                  Date
                  <input
                    type="date"
                    required
                    value={transactionDate}
                    onChange={(event) => setTransactionDate(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                  />
                </label>

                <label className="text-sm font-medium text-[#648177] sm:col-span-2">
                  Description <span className="font-normal text-[#a0b1aa]">(optional)</span>
                  <input
                    type="text"
                    maxLength={255}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What was this transaction for?"
                    className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                  />
                </label>

                <div className="flex flex-wrap items-end gap-3 sm:col-span-2 xl:col-span-3">
                  <button
                    type="submit"
                    disabled={savingTransaction || availableCategories.length === 0}
                    className="rounded-xl bg-[#16876b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingTransaction ? "Saving..." : "Save Transaction"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCategoryType(type);
                      setShowCategoryForm((value) => !value);
                    }}
                    className="rounded-xl border border-[#dceee5] bg-[#f4faf6] px-5 py-3 text-sm font-semibold text-[#16876b] transition hover:bg-[#e8f6ee]"
                  >
                    + Create Category
                  </button>
                </div>
              </form>

              {showCategoryForm && (
                <form
                  onSubmit={handleCreateCategory}
                  className="mt-5 rounded-xl border border-[#e3ece7] bg-[#f8fcf9] p-5"
                >
                  <h3 className="font-bold text-[#285448]">
                    Create a new category
                  </h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <label className="text-sm font-medium text-[#648177] sm:col-span-1">
                      Category name
                      <input
                        type="text"
                        required
                        maxLength={50}
                        value={newCategoryName}
                        onChange={(event) => setNewCategoryName(event.target.value)}
                        placeholder="e.g. Groceries"
                        className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-white px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                      />
                    </label>
                    <label className="text-sm font-medium text-[#648177]">
                      Category type
                      <select
                        value={newCategoryType}
                        onChange={(event) =>
                          setNewCategoryType(event.target.value as "income" | "expense")
                        }
                        className="mt-2 w-full rounded-xl border border-[#e3ece7] bg-white px-4 py-3 text-sm outline-none focus:border-[#78bea2]"
                      >
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                      </select>
                    </label>
                    <div className="flex items-end gap-2">
                      <button
                        type="submit"
                        disabled={savingCategory}
                        className="rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#126e57] disabled:opacity-50"
                      >
                        {savingCategory ? "Creating..." : "Create"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCategoryForm(false)}
                        className="rounded-xl border border-[#e3ece7] bg-white px-4 py-3 text-sm text-[#82958f]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-[#edf2ef] bg-white p-5 shadow-[0_5px_25px_rgba(30,80,65,0.025)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#285448]">
                  All Transactions
                </h2>
                <p className="mt-1 text-xs text-[#9aaba4]">
                  {filteredTransactions.length} transaction(s) found
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {([
                  ["all", "All"],
                  ["income", "Income"],
                  ["expense", "Expenses"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                      filter === value
                        ? "bg-[#e4f6ed] text-[#16876b]"
                        : "bg-[#f5f8f6] text-[#82958f] hover:bg-[#edf5f0]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by description or category..."
                className="w-full rounded-xl border border-[#e8efec] bg-[#fbfdfc] px-4 py-3 text-sm outline-none transition placeholder:text-[#b0bdb7] focus:border-[#78bea2]"
              />
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-[#82958f]">
                Loading transactions...
              </div>
            ) : filteredTransactions.length > 0 ? (
              <div className="mt-5 divide-y divide-[#edf2ef]">
                {filteredTransactions.map((transaction) => {
                  const isIncome = transaction.type === "income";

                  return (
                    <div
                      key={transaction.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${
                            isIncome
                              ? "bg-[#e2f6ec] text-[#16876b]"
                              : "bg-[#fff0e9] text-[#d77b55]"
                          }`}
                        >
                          {isIncome ? "+" : "−"}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#35594f]">
                            {transaction.description ||
                              transaction.category?.name ||
                              "Transaction"}
                          </p>
                          <p className="mt-1 text-xs text-[#a0b1aa]">
                            {transaction.category?.name || "Uncategorized"}
                            {" آ· "}
                            {formatDate(transaction.transactionDate)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p
                          className={`text-sm font-bold ${
                            isIncome ? "text-[#16876b]" : "text-[#d77b55]"
                          }`}
                        >
                          {isIncome ? "+" : "−"}
                          {formatAmount(transaction.amount)}
                        </p>
                        <p className="mt-1 text-xs capitalize text-[#a0b1aa]">
                          {transaction.type}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-[#dceae3] bg-[#fbfdfc] px-4 py-14 text-center">
                <div className="text-3xl text-[#9bcfba]">↔</div>
                <p className="mt-3 text-sm font-semibold text-[#648177]">
                  {transactions.length === 0
                    ? "No transactions yet"
                    : "No matching transactions"}
                </p>
                <p className="mt-2 text-xs text-[#a0b1aa]">
                  {transactions.length === 0
                    ? "Add your first transaction to start tracking your finances."
                    : "Try another search term or change the selected filter."}
                </p>
                {transactions.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setShowTransactionForm(true)}
                    className="mt-5 rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#126e57]"
                  >
                    + Add your first transaction
                  </button>
                )}
              </div>
            )}
          </section>

          <footer className="mt-10 border-t border-[#e8efec] pt-6 text-center text-xs text-[#a0b1aa]">
            آ© 2026 Mintly. Personal Finance Management.
          </footer>
        </section>
      </div>
    </main>
  );
}

