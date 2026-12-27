"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type GoalSummary = {
  targetAmount: string;
  savedAmount: string;
  remainingAmount: string;
  progressPercentage: number;
  status: string;
};

type Goal = {
  id: number;
  title: string;
  targetAmount: string;
  deadline: string;
  description: string | null;
  status: "active" | "completed";
  summary?: GoalSummary | null;
};

type Filter = "all" | "active" | "completed";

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

export default function FinancialGoalsPage() {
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

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");

  const [contributionGoal, setContributionGoal] = useState<Goal | null>(null);
  const [contributionAmount, setContributionAmount] = useState("");
  const [contributionDate, setContributionDate] = useState(
    localDateString(new Date()),
  );
  const [contributionNote, setContributionNote] = useState("");

  const [contributing, setContributing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/financial-goals", {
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

      const loadedGoals: Goal[] = Array.isArray(data) ? data : [];

      const goalsWithSummaries = await Promise.all(
        loadedGoals.map(async (goal) => {
          try {
            const summaryResponse = await fetch(
              `/api/financial-goals/${goal.id}/summary`,
              { cache: "no-store" },
            );

            if (summaryResponse.status === 401) {
              router.replace("/login");
              router.refresh();
              return { ...goal, summary: null };
            }

            if (!summaryResponse.ok) {
              return { ...goal, summary: null };
            }

            const summaryData = await readResponse(summaryResponse);

            return {
              ...goal,
              summary: summaryData as GoalSummary,
            };
          } catch {
            return { ...goal, summary: null };
          }
        }),
      );

      setGoals(goalsWithSummaries);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your financial goals.",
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

  const filteredGoals = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return goals.filter((goal) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "active" && goal.status === "active") ||
        (filter === "completed" && goal.status === "completed");

      const matchesSearch =
        !normalizedSearch ||
        goal.title.toLowerCase().includes(normalizedSearch) ||
        (goal.description ?? "").toLowerCase().includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [goals, filter, search]);

  const totalTarget = goals.reduce(
    (sum, goal) => sum + Number(goal.summary?.targetAmount ?? goal.targetAmount),
    0,
  );

  const totalSaved = goals.reduce(
    (sum, goal) => sum + Number(goal.summary?.savedAmount ?? 0),
    0,
  );

  const activeCount = goals.filter((goal) => goal.status === "active").length;
  const completedCount = goals.filter(
    (goal) => goal.status === "completed",
  ).length;

  function resetGoalForm() {
    setShowGoalForm(false);
    setEditingGoal(null);
    setTitle("");
    setTargetAmount("");
    setDeadline("");
    setDescription("");
  }

  function openCreateForm() {
    setError("");
    setSuccess("");
    setEditingGoal(null);
    setTitle("");
    setTargetAmount("");
    setDeadline("");
    setDescription("");
    setShowGoalForm(true);
  }

  function openEditForm(goal: Goal) {
    setError("");
    setSuccess("");
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetAmount(goal.targetAmount);
    setDeadline(goal.deadline.slice(0, 10));
    setDescription(goal.description ?? "");
    setShowGoalForm(true);
  }

  async function handleGoalSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(targetAmount);
    const saved = Number(editingGoal?.summary?.savedAmount ?? 0);

    if (!title.trim()) {
      setError("Please enter a goal title.");
      return;
    }

    if (title.trim().length > 100) {
      setError("Goal title cannot exceed 100 characters.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0 || !/^\d+(\.\d{1,2})?$/.test(targetAmount)) {
      setError("Enter a valid target amount with up to 2 decimal places.");
      return;
    }

    if (editingGoal && amount < saved) {
      setError(
        `The target amount cannot be less than the amount already saved (${formatAmount(saved)}).`,
      );
      return;
    }

    if (!deadline) {
      setError("Please choose a deadline.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingGoal
          ? `/api/financial-goals/${editingGoal.id}`
          : "/api/financial-goals",
        {
          method: editingGoal ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            targetAmount: amount,
            deadline,
            description: description.trim() || undefined,
          }),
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

      resetGoalForm();
      setSuccess(editingGoal ? "Goal updated successfully." : "Goal created successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save this goal.",
      );
    } finally {
      setSaving(false);
    }
  }

  function openContributionForm(goal: Goal) {
    setError("");
    setSuccess("");
    setContributionGoal(goal);
    setContributionAmount("");
    setContributionDate(localDateString(new Date()));
    setContributionNote("");
  }

  function closeContributionForm() {
    if (contributing) return;
    setContributionGoal(null);
    setContributionAmount("");
    setContributionDate(localDateString(new Date()));
    setContributionNote("");
  }

  async function handleContributionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!contributionGoal) return;

    setError("");
    setSuccess("");

    const amount = Number(contributionAmount);
    const remaining = Number(
      contributionGoal.summary?.remainingAmount ?? 0,
    );

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(contributionAmount)
    ) {
      setError("Enter a valid savings amount with up to 2 decimal places.");
      return;
    }

    if (amount > remaining) {
      setError(
        `This amount exceeds the remaining target of ${formatAmount(remaining)}.`,
      );
      return;
    }

    if (!contributionDate) {
      setError("Please choose a contribution date.");
      return;
    }

    setContributing(true);

    try {
      const response = await fetch(
        `/api/financial-goals/${contributionGoal.id}/contributions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount,
            contributionDate,
            note: contributionNote.trim() || undefined,
          }),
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

      setContributionGoal(null);
      setContributionAmount("");
      setContributionNote("");
      setSuccess("Savings contribution added successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add this contribution.",
      );
    } finally {
      setContributing(false);
    }
  }

  async function handleDelete(goal: Goal) {
    const confirmed = window.confirm(
      `Delete "${goal.title}"? Its saved contribution records will also be deleted.`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(goal.id);

    try {
      const response = await fetch(`/api/financial-goals/${goal.id}`, {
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

      setSuccess("Goal deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this goal.",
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

          <nav className="space-y-2">
  {[
    { label: "Overview", href: "/dashboard", icon: "◉" },
    { label: "Transactions", href: "/transactions", icon: "↔" },
    { label: "Categories", href: "/categories", icon: "▦" },
    { label: "Budgets", href: "/budgets", icon: "◷" },
    { label: "Financial Goals", href: "/financial-goals", icon: "◎" },
    { label: "Reports", href: "/reports", icon: "▥" },
  ].map((item) => {
    const isActive = item.href === "/financial-goals";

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
              Every little step brings your goals closer.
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

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <Link href="/dashboard" className="text-sm font-medium text-[#91a49c] hover:text-[#16876b]">
                  Personal Finance / Overview
                </Link>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#183f36] sm:text-3xl">
                  Financial Goals
                </h1>
                <p className="mt-2 text-sm text-[#91a49c]">
                  Turn your plans into progress, one step at a time.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#126e57]"
              >
                + Create goal
              </button>
            </div>

            {error && !showGoalForm && !contributionGoal && (
              <div className="mb-5 rounded-xl border border-[#f1d5d1] bg-[#fff7f5] px-4 py-3 text-sm text-[#b65f56]">
                {error}
                <button type="button" onClick={() => setError("")} className="ml-3 font-semibold underline">
                  Dismiss
                </button>
              </div>
            )}

            {success && (
              <div className="mb-5 rounded-xl border border-[#d5ecdf] bg-[#effaf3] px-4 py-3 text-sm text-[#397d65]">
                {success}
                <button type="button" onClick={() => setSuccess("")} className="ml-3 font-semibold underline">
                  Dismiss
                </button>
              </div>
            )}

            <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#91a49c]">Total target</p>
                <p className="mt-3 text-2xl font-bold text-[#244c40]">{formatAmount(totalTarget)}</p>
                <p className="mt-2 text-xs text-[#a0b0a8]">Across all your goals</p>
              </div>

              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#91a49c]">Total saved</p>
                <p className="mt-3 text-2xl font-bold text-[#16876b]">{formatAmount(totalSaved)}</p>
                <p className="mt-2 text-xs text-[#a0b0a8]">Recorded contributions</p>
              </div>

              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#91a49c]">Active goals</p>
                <p className="mt-3 text-2xl font-bold text-[#244c40]">{activeCount}</p>
                <p className="mt-2 text-xs text-[#a0b0a8]">Goals still in progress</p>
              </div>

              <div className="rounded-2xl border border-[#e8efea] bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#91a49c]">Completed</p>
                <p className="mt-3 text-2xl font-bold text-[#16876b]">{completedCount}</p>
                <p className="mt-2 text-xs text-[#a0b0a8]">Goals you have reached</p>
              </div>
            </section>

            <section className="rounded-3xl border border-[#e8efea] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#244c40]">Your goals</h2>
                  <p className="mt-1 text-sm text-[#91a49c]">
                    Track your savings progress and milestones.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search goals..."
                    className="rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-2.5 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                  />

                  <div className="flex rounded-xl bg-[#f3f8f5] p-1">
                    {(["all", "active", "completed"] as Filter[]).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setFilter(item)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                          filter === item
                            ? "bg-white text-[#16876b] shadow-sm"
                            : "text-[#91a49c] hover:text-[#397d65]"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-[#91a49c]">
                  Loading your financial goals...
                </div>
              ) : filteredGoals.length > 0 ? (
                <div className="grid gap-5 xl:grid-cols-2">
                  {filteredGoals.map((goal) => {
                    const summary = goal.summary;
                    const saved = Number(summary?.savedAmount ?? 0);
                    const remaining = Number(
                      summary?.remainingAmount ?? goal.targetAmount,
                    );
                    const target = Number(
                      summary?.targetAmount ?? goal.targetAmount,
                    );
                    const progress = Math.min(
                      100,
                      Math.max(0, Number(summary?.progressPercentage ?? 0)),
                    );
                    const isCompleted = goal.status === "completed";

                    return (
                      <article key={goal.id} className="rounded-2xl border border-[#e8efea] bg-[#fcfefd] p-5 transition hover:border-[#cfe6d8]">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e4f6ed] text-xl text-[#16876b]">
                              {isCompleted ? "✓" : "◎"}
                            </div>
                            <div className="min-w-0">
                              <h3 className="break-words font-bold text-[#244c40]">{goal.title}</h3>
                              <p className="mt-1 text-xs text-[#91a49c]">
                                Deadline: {formatDate(goal.deadline)}
                              </p>
                            </div>
                          </div>

                          <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold ${
                            isCompleted
                              ? "bg-[#e4f6ed] text-[#16876b]"
                              : "bg-[#eef4ff] text-[#6684b5]"
                          }`}>
                            {isCompleted ? "COMPLETED" : "ACTIVE"}
                          </span>
                        </div>

                        {goal.description && (
                          <p className="mt-4 line-clamp-2 text-sm leading-6 text-[#829189]">
                            {goal.description}
                          </p>
                        )}

                        <div className="mt-5 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#91a49c]">Saved so far</p>
                            <p className="mt-1 text-xl font-bold text-[#16876b]">
                              {formatAmount(saved)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-[#91a49c]">Target</p>
                            <p className="mt-1 text-sm font-bold text-[#244c40]">
                              {formatAmount(target)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#eaf2ed]">
                          <div
                            className="h-full rounded-full bg-[#55b78d] transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#16876b]">
                            {progress.toFixed(1)}% complete
                          </span>
                          <span className="text-[#91a49c]">
                            {formatAmount(remaining)} remaining
                          </span>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#edf2ee] pt-4">
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => openContributionForm(goal)}
                              className="rounded-lg bg-[#16876b] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#126e57]"
                            >
                              + Add savings
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditForm(goal)}
                            className="rounded-lg border border-[#e3ece6] px-3 py-2 text-xs font-semibold text-[#648177] transition hover:bg-[#f3f8f5]"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDelete(goal)}
                            disabled={deletingId === goal.id}
                            className="ml-auto rounded-lg px-3 py-2 text-xs font-semibold text-[#bd7770] transition hover:bg-[#fff3f1] disabled:opacity-50"
                          >
                            {deletingId === goal.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#dce9e0] bg-[#fbfdfc] px-5 py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e4f6ed] text-2xl text-[#16876b]">
                    ◎
                  </div>
                  <h3 className="mt-4 font-bold text-[#244c40]">
                    {goals.length === 0 ? "No financial goals yet" : "No matching goals"}
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#91a49c]">
                    {goals.length === 0
                      ? "Start with something you want to save for. You can track every contribution along the way."
                      : "Try another search term or change the selected filter."}
                  </p>
                  {goals.length === 0 && (
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="mt-5 rounded-xl bg-[#16876b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57]"
                    >
                      Create your first goal
                    </button>
                  )}
                </div>
              )}
            </section>

            <p className="mt-6 text-center text-xs text-[#a0b0a8]">
              Mintly · Small steps, meaningful progress
            </p>
          </div>
        </main>
      </div>

      {showGoalForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#173d32]/35 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              resetGoalForm();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="goal-form-title"
            className="my-auto w-full max-w-lg rounded-3xl border border-[#e8efea] bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="goal-form-title" className="text-xl font-bold text-[#244c40]">
                  {editingGoal ? "Edit financial goal" : "Create a financial goal"}
                </h2>
                <p className="mt-2 text-sm text-[#91a49c]">
                  Give your next milestone a name and a target.
                </p>
              </div>
              <button
                type="button"
                onClick={resetGoalForm}
                disabled={saving}
                aria-label="Close form"
                className="rounded-xl px-3 py-2 text-lg text-[#91a49c] transition hover:bg-[#f3f8f5] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleGoalSubmit} className="mt-7 space-y-5">
              <div>
                <label htmlFor="goal-title" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Goal title
                </label>
                <input
                  id="goal-title"
                  type="text"
                  maxLength={100}
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. New laptop"
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div>
                <label htmlFor="goal-target" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Target amount
                </label>
                <input
                  id="goal-target"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={targetAmount}
                  onChange={(event) => setTargetAmount(event.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
                {editingGoal && (
                  <p className="mt-2 text-xs text-[#91a49c]">
                    Your target cannot be lower than the amount already saved ({formatAmount(editingGoal.summary?.savedAmount ?? 0)}).
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="goal-deadline" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Target deadline
                </label>
                <input
                  id="goal-deadline"
                  type="date"
                  required
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div>
                <label htmlFor="goal-description" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Description <span className="font-normal text-[#a0b0a8]">(optional)</span>
                </label>
                <textarea
                  id="goal-description"
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What are you saving for?"
                  className="w-full resize-y rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-[#fff3f1] px-4 py-3 text-xs leading-5 text-[#b65f56]">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={resetGoalForm}
                  disabled={saving}
                  className="rounded-xl border border-[#e3ece6] px-5 py-3 text-sm font-semibold text-[#648177] transition hover:bg-[#f7faf8] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#16876b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingGoal ? "Save changes" : "Create goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {contributionGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#173d32]/35 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeContributionForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contribution-form-title"
            className="my-auto w-full max-w-lg rounded-3xl border border-[#e8efea] bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="contribution-form-title" className="text-xl font-bold text-[#244c40]">
                  Add savings
                </h2>
                <p className="mt-2 text-sm text-[#91a49c]">
                  Record a contribution for {contributionGoal.title}.
                </p>
              </div>
              <button
                type="button"
                onClick={closeContributionForm}
                disabled={contributing}
                aria-label="Close form"
                className="rounded-xl px-3 py-2 text-lg text-[#91a49c] transition hover:bg-[#f3f8f5] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <div className="mt-5 rounded-2xl bg-[#f0f8f3] p-4">
              <div className="flex justify-between gap-3 text-xs text-[#648177]">
                <span>Still needed</span>
                <strong className="text-[#16876b]">
                  {formatAmount(contributionGoal.summary?.remainingAmount ?? 0)}
                </strong>
              </div>
            </div>

            <form onSubmit={handleContributionSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="contribution-amount" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Contribution amount
                </label>
                <input
                  id="contribution-amount"
                  type="number"
                  min="0.01"
                  max={contributionGoal.summary?.remainingAmount ?? 0}
                  step="0.01"
                  required
                  value={contributionAmount}
                  onChange={(event) => setContributionAmount(event.target.value)}
                  placeholder="e.g. 100"
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div>
                <label htmlFor="contribution-date" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Contribution date
                </label>
                <input
                  id="contribution-date"
                  type="date"
                  required
                  value={contributionDate}
                  onChange={(event) => setContributionDate(event.target.value)}
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div>
                <label htmlFor="contribution-note" className="mb-2 block text-xs font-semibold text-[#648177]">
                  Note <span className="font-normal text-[#a0b0a8]">(optional)</span>
                </label>
                <input
                  id="contribution-note"
                  type="text"
                  maxLength={255}
                  value={contributionNote}
                  onChange={(event) => setContributionNote(event.target.value)}
                  placeholder="e.g. Monthly savings"
                  className="w-full rounded-xl border border-[#e3ece6] bg-[#fbfdfc] px-4 py-3 text-sm text-[#285448] outline-none focus:border-[#8bc5a8] focus:ring-2 focus:ring-[#e4f6ed]"
                />
              </div>

              <div className="rounded-xl bg-[#f0f8f3] px-4 py-3 text-xs leading-5 text-[#648177]">
                This records a simulated savings contribution in Mintly. It does not transfer real money.
              </div>

              {error && (
                <div className="rounded-xl bg-[#fff3f1] px-4 py-3 text-xs leading-5 text-[#b65f56]">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeContributionForm}
                  disabled={contributing}
                  className="rounded-xl border border-[#e3ece6] px-5 py-3 text-sm font-semibold text-[#648177] transition hover:bg-[#f7faf8] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={contributing}
                  className="rounded-xl bg-[#16876b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#126e57] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {contributing ? "Adding..." : "Add savings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
