"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Category = {
  id: number;
  name: string;
  type: "income" | "expense";
  createdAt?: string;
};

type FilterType = "all" | "income" | "expense";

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

export default function CategoriesPage() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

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

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch("/api/categories", {
        cache: "no-store",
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

      setCategories(Array.isArray(data) ? data as Category[] : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your categories.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesType = filter === "all" || category.type === filter;
      const matchesSearch = category.name.toLowerCase().includes(normalizedSearch);
      return matchesType && matchesSearch;
    });
  }, [categories, filter, search]);

  const incomeCategories = categories.filter(
    (category) => category.type === "income",
  );

  const expenseCategories = categories.filter(
    (category) => category.type === "expense",
  );

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const normalizedName = name.trim();

    if (!normalizedName || normalizedName.length > 50) {
      setError("Category name must contain 1 to 50 characters.");
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.type === type &&
        category.name.trim().toLowerCase() === normalizedName.toLowerCase(),
    );

    if (duplicate) {
      setError("A category with this name and type already exists.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: normalizedName, type }),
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

      setName("");
      setType("expense");
      setShowForm(false);
      setFilter("all");
      setSearch("");
      setSuccess("Category created successfully.");

      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create category.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f6faf7] text-[#244c40]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#e8efea] bg-white px-5 py-7 lg:flex">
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

          <nav className="space-y-2">
  {[
    { label: "Overview", href: "/dashboard", icon: "◉" },
    { label: "Transactions", href: "/transactions", icon: "↔" },
    { label: "Categories", href: "/categories", icon: "▦" },
    { label: "Budgets", href: "/budgets", icon: "◷" },
    { label: "Financial Goals", href: "/financial-goals", icon: "◎" },
    { label: "Reports", href: "/reports", icon: "▥" },
  ].map((item) => {
    const isActive = item.href === "/categories";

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
            <div className="text-sm font-semibold text-[#285448]">
              Small steps matter
            </div>
            <p className="mt-2 text-xs leading-5 text-[#78948c]">
              Organize your income and expenses, one category at a time.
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

        <section className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
            <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <Link href="/dashboard" className="text-sm font-medium text-[#91a49c] hover:text-[#16876b]">
                  Personal Finance / Overview
                </Link>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#244c40]">
                  Categories
                </h1>
                <p className="mt-2 text-sm text-[#8a9d95]">
                  Organize how you track your income and expenses.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setShowForm((current) => !current);
                }}
                className="rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#126e57]"
              >
                {showForm ? "Close form" : "+ Add Category"}
              </button>
            </header>

            {error && (
              <div role="alert" className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {success && (
              <div role="status" className="mb-6 rounded-xl border border-[#d6eee2] bg-[#edf8f1] px-4 py-3 text-sm text-[#397d65]">
                {success}
              </div>
            )}

            {showForm && (
              <form onSubmit={handleCreateCategory} className="mb-8 rounded-3xl border border-[#e8efea] bg-white p-6 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-[#285448]">
                    Create a category
                  </h2>
                  <p className="mt-1 text-sm text-[#8a9d95]">
                    Give your category a name and choose its type.
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-[#557368]">
                      Category name
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={50}
                      required
                      placeholder="e.g. Groceries"
                      className="w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none transition focus:border-[#79bca2] focus:ring-4 focus:ring-[#e5f5ed]"
                    />
                    <span className="mt-1 block text-right text-xs text-[#a0b1aa]">
                      {name.length}/50
                    </span>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-[#557368]">
                      Category type
                    </span>
                    <select
                      value={type}
                      onChange={(event) => setType(event.target.value as "income" | "expense")}
                      className="w-full rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-3 text-sm outline-none transition focus:border-[#79bca2] focus:ring-4 focus:ring-[#e5f5ed]"
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </label>
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setName("");
                      setError("");
                    }}
                    className="rounded-xl border border-[#e3ece7] px-5 py-3 text-sm font-semibold text-[#71877e] transition hover:bg-[#f5faf8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#16876b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Category"}
                  </button>
                </div>
              </form>
            )}

            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              <article className="rounded-3xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-[#8a9d95]">Total Categories</p>
                <p className="mt-3 text-3xl font-bold text-[#285448]">{categories.length}</p>
                <p className="mt-1 text-xs text-[#a0b1aa]">All your categories</p>
              </article>
              <article className="rounded-3xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-[#8a9d95]">Income Categories</p>
                <p className="mt-3 text-3xl font-bold text-[#16876b]">{incomeCategories.length}</p>
                <p className="mt-1 text-xs text-[#a0b1aa]">For money coming in</p>
              </article>
              <article className="rounded-3xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-[#8a9d95]">Expense Categories</p>
                <p className="mt-3 text-3xl font-bold text-[#d18a69]">{expenseCategories.length}</p>
                <p className="mt-1 text-xs text-[#a0b1aa]">For money going out</p>
              </article>
            </div>

            <section className="rounded-3xl border border-[#e8efea] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#285448]">
                    Your categories
                  </h2>
                  <p className="mt-1 text-sm text-[#8a9d95]">
                    {filteredCategories.length} categories shown
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search categories..."
                    className="min-w-0 rounded-xl border border-[#e3ece7] bg-[#fbfdfc] px-4 py-2.5 text-sm outline-none transition focus:border-[#79bca2] sm:w-56"
                  />
                  <div className="flex rounded-xl bg-[#f3f8f5] p-1">
                    {(["all", "income", "expense"] as FilterType[]).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setFilter(item)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                          filter === item
                            ? "bg-white text-[#16876b] shadow-sm"
                            : "text-[#8a9d95] hover:text-[#397d65]"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-[#8a9d95]">
                  Loading your categories...
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="rounded-2xl bg-[#f7fbf8] px-5 py-14 text-center">
                  <div className="text-3xl text-[#9ab9aa]">▦</div>
                  <h3 className="mt-4 font-bold text-[#557368]">
                    {categories.length === 0
                      ? "No categories yet"
                      : "No matching categories"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#91a49c]">
                    {categories.length === 0
                      ? "Create your first category to organize your financial activity."
                      : "Try another search term or change the selected filter."}
                  </p>
                  {categories.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setShowForm(true)}
                      className="mt-5 rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57]"
                    >
                      Create your first category
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredCategories.map((category) => (
                    <article
                      key={category.id}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-[#edf2ef] bg-[#fcfefd] p-4 transition hover:border-[#d5e9de] hover:bg-[#f8fcf9]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${
                          category.type === "income"
                            ? "bg-[#e4f6ed] text-[#16876b]"
                            : "bg-[#fff0e8] text-[#c9825f]"
                        }`}>
                          {category.type === "income" ? "+" : "−"}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[#45675b]">
                            {category.name}
                          </h3>
                          <p className="mt-1 text-xs text-[#9aaba3]">
                            Category #{category.id}
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize ${
                        category.type === "income"
                          ? "bg-[#e8f7ef] text-[#16876b]"
                          : "bg-[#fff1e9] text-[#c9825f]"
                      }`}>
                        {category.type}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <footer className="mt-8 border-t border-[#e8efea] pt-6 text-center text-xs text-[#a0b1aa]">
              Mintly · Personal Finance Management
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
