const features = [
  {
    icon: "💳",
    title: "Track transactions",
    description: "Keep all your income and expenses organized in one place.",
    color: "mint",
  },
  {
    icon: "🎯",
    title: "Set financial goals",
    description: "Create goals, track your progress and stay motivated.",
    color: "blue",
  },
  {
    icon: "📊",
    title: "Understand your money",
    description: "Explore clear reports and discover your spending habits.",
    color: "peach",
  },
];

const expenses = [
  { name: "Housing", amount: "$850", percent: 48, color: "#72BFA7" },
  { name: "Food", amount: "$320", percent: 28, color: "#91B9DC" },
  { name: "Transport", amount: "$140", percent: 14, color: "#E9B98C" },
  { name: "Other", amount: "$80", percent: 10, color: "#C2B3DD" },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="#" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DDF3E9] text-xl">
            🌿
          </span>
          <span className="text-xl font-bold tracking-tight text-[#244C40]">
            Mintly
          </span>
        </a>

        <div className="hidden items-center gap-9 text-sm font-medium text-[#71847C] md:flex">
          <a href="#features" className="transition hover:text-[#367D65]">Features</a>
          <a href="#preview" className="transition hover:text-[#367D65]">Preview</a>
          <a href="#about" className="transition hover:text-[#367D65]">About</a>
        </div>

        <div className="flex items-center gap-3">
          <a href="/login" className="hidden text-sm font-semibold text-[#416A5B] sm:block">
            Log in
          </a>
          <a href="/register" className="rounded-full bg-[#397D65] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2D6853]">
            Get started
          </a>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-2 lg:px-10 lg:pb-32 lg:pt-20">
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D8EDE3] bg-white/80 px-4 py-2 text-xs font-semibold text-[#4C8A70]">
            <span>✦</span> A calmer way to manage money
          </span>

          <h1 className="mt-7 max-w-xl text-5xl leading-[1.13] font-bold tracking-tight text-[#244C40] sm:text-6xl">
            Your money,
            <span className="mt-2 block text-[#70AD91]">your way.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-8 text-[#75877F] sm:text-lg">
            Take control of your finances with a simple, friendly space to
            track spending, plan budgets and reach your goals.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a href="/register" className="rounded-full bg-[#397D65] px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-[#397D65]/15 transition hover:-translate-y-0.5 hover:bg-[#2D6853]">
              Start for free <span className="ml-2">→</span>
            </a>
            <a href="#preview" className="rounded-full border border-[#DCE9E2] bg-white px-7 py-4 text-sm font-semibold text-[#416A5B] transition hover:bg-[#F4FAF6]">
              Explore dashboard
            </a>
          </div>

          <div className="mt-10 flex items-center gap-3 text-sm text-[#84948D]">
            <span className="flex -space-x-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F6FAF7] bg-[#D9EDE4]">😊</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F6FAF7] bg-[#DDEAF6]">🌸</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F6FAF7] bg-[#F6E8D9]">🙂</span>
            </span>
            <span>Small steps. Better financial habits.</span>
          </div>
        </div>

        <div id="preview" className="relative mx-auto w-full max-w-xl">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#DDEFE5] blur-3xl" />
          <div className="absolute -bottom-12 -left-10 h-48 w-48 rounded-full bg-[#E1ECF8] blur-3xl" />

          <div className="relative rounded-[2rem] border border-white bg-white p-5 shadow-[0_25px_80px_rgba(54,105,82,0.12)] sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#345B4C]">Overview</p>
                <p className="mt-1 text-xs text-[#9AA9A1]">Your financial snapshot</p>
              </div>
              <span className="rounded-full bg-[#F0F7F2] px-3 py-2 text-xs font-medium text-[#56856E]">
                This month⌄
              </span>
            </div>

            <div className="mt-6 rounded-2xl bg-[#F0F7F2] p-5">
              <p className="text-xs font-medium text-[#7D9588]">Total balance</p>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                <p className="text-3xl font-bold tracking-tight text-[#28533F]">$12,450.80</p>
                <span className="rounded-full bg-[#D9EFE2] px-2.5 py-1 text-xs font-semibold text-[#438262]">↗ 8.2%</span>
              </div>
              <p className="mt-2 text-xs text-[#8BA095]">Compared to last month</p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#EEF2EF] p-4">
                <div className="flex items-center gap-2 text-xs text-[#8A9B92]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E2F2E9]">↙</span>
                  Income
                </div>
                <p className="mt-3 text-xl font-bold text-[#345B4C]">$4,280</p>
                <p className="mt-1 text-xs text-[#77A58B]">+12.5% this month</p>
              </div>
              <div className="rounded-2xl border border-[#EEF2EF] p-4">
                <div className="flex items-center gap-2 text-xs text-[#8A9B92]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E7EFF9]">↗</span>
                  Expenses
                </div>
                <p className="mt-3 text-xl font-bold text-[#345B4C]">$1,840</p>
                <p className="mt-1 text-xs text-[#83A6CB]">-4.3% this month</p>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#345B4C]">Monthly expenses</p>
                <span className="text-xs text-[#A0ADA6]">Overview</span>
              </div>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-[#F0F3F0]">
                {expenses.map((item) => (
                  <div key={item.name} style={{ width: `${item.percent}%`, backgroundColor: item.color }} />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                {expenses.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-[#87978F]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-semibold text-[#526D60]">{item.amount}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-2xl border border-[#EEF2EF] p-4">
              <div>
                <p className="text-xs text-[#91A198]">Savings goal</p>
                <p className="mt-1 text-sm font-semibold text-[#345B4C]">New laptop</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-[#568B70]">72%</p>
                <p className="text-xs text-[#A0ADA6]">$720 of $1,000</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="bg-white/70 px-6 py-24">
        <div className="mx-auto max-w-7xl lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold tracking-[0.18em] text-[#79A98D] uppercase">Everything in one place</span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#244C40] sm:text-4xl">
              Make your finances feel simpler.
            </h2>
            <p className="mt-4 leading-7 text-[#829189]">
              Thoughtful tools to help you build better money habits, one day at a time.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-[1.75rem] border border-[#EAF1EC] bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#527D64]/5">
                <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${
                  feature.color === "mint" ? "bg-[#E3F3E9]" :
                  feature.color === "blue" ? "bg-[#E8F0FA]" : "bg-[#FAEFE3]"
                }`}>
                  {feature.icon}
                </span>
                <h3 className="mt-6 text-lg font-bold text-[#345B4C]">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#87978F]">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="px-6 py-20">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 rounded-[2rem] bg-[#E8F3EC] px-8 py-12 text-center sm:px-14 lg:flex-row lg:text-left">
          <div>
            <p className="text-sm font-semibold text-[#6D9A7F]">Your next chapter starts here</p>
            <h2 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-[#28513F]">
              Ready to feel more confident about your money?
            </h2>
          </div>
          <a href="/register" className="shrink-0 rounded-full bg-[#397D65] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#2D6853]">
            Create your free account →
          </a>
        </div>
      </section>

      <footer className="border-t border-[#E8EFEA] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-xs text-[#91A198] sm:flex-row lg:px-10">
          <span className="font-bold text-[#527D68]">🌿 Mintly</span>
          <span>Personal finance, made friendlier.</span>
          <span>© 2026 Mintly. All rights reserved.</span>
        </div>
      </footer>
    </main>
  );
}
