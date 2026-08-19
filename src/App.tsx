import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ComponentType,
} from "react"
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router"
import { type SharedOutletContext } from "@/app/outletContext"
import {
  createConfiguredSubmissionsApi,
  type SubmissionsApi,
} from "@/api/submissions"
import { Pig } from "@/components/Pig"
import { SiteLogo } from "@/components/SiteLogo"
import { loadLocalRecords } from "@/features/submissions/localRecords"
import type { LocalRecord } from "@/features/submissions/types"

const HomePage = lazy(() => import("@/pages/HomePage"))
const PigCatalogPage = lazy(() => import("@/pages/PigCatalogPage"))
const SubmitPage = lazy(() => import("@/pages/SubmitPage"))
const SubmissionsPage = lazy(() => import("@/pages/SubmissionsPage"))
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"))

/** 路由按页面加载期间保持与站点一致的轻量占位，避免突兀的空白屏。 */
function PageLoading() {
  return (
    <div className="flex min-h-80 items-center justify-center py-16 text-sm font-bold text-[var(--ink-soft)]">
      小猪正在赶来…
    </div>
  )
}

function loadPage(Page: ComponentType) {
  return () => (
    <Suspense fallback={<PageLoading />}>
      <Page />
    </Suspense>
  )
}

/* ---------- Shared layout: public nav + footer + cross-page state ---------- */
const SITE_NAV = [
  { to: "/", label: "首页", hideMobile: true },
  { to: "/pigs", label: "猪猪图鉴", hideMobile: true },
  { to: "/submissions", label: "大家的小猪" },
  { to: "/submit", label: "投稿小猪", cta: true },
]

function RootLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [api, setApi] = useState<SubmissionsApi>(createConfiguredSubmissionsApi)
  const [records, setRecords] = useState<LocalRecord[]>(() =>
    loadLocalRecords(),
  )

  useEffect(() => {
    if (
      !import.meta.env.DEV ||
      import.meta.env.VITE_ROLLPIG_SUBMISSIONS_API_BASE_URL
    )
      return
    void import("@/api/mockSubmissions").then(
      ({ createDevMockSubmissionsApi }) => {
        setApi(createDevMockSubmissionsApi())
      },
    )
  }, [])

  const go = (to: string) => {
    navigate(to)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="min-h-screen bg-[var(--pink-50)] text-[var(--ink)]">
      {/* ---------- Public site nav ---------- */}
      <header className="sticky top-0 z-40 border-b border-[var(--pink-100)] bg-white/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <button onClick={() => go("/")} className="flex items-center gap-2.5">
            <SiteLogo className="h-10 w-10 shrink-0" />
            <span className="font-brand text-2xl font-extrabold text-[var(--pink-500)]">
              RollPig
            </span>
          </button>
          <div className="flex items-center gap-1 sm:gap-2">
            {SITE_NAV.map((n) => {
              const active = pathname === n.to
              return (
                <button
                  key={n.to}
                  onClick={() => go(n.to)}
                  className={`rounded-full px-3 py-1.5 text-sm font-bold transition sm:px-4 ${
                    n.hideMobile ? "hidden sm:inline-block" : ""
                  } ${
                    n.cta
                      ? active
                        ? "bg-[var(--pink-600)] text-white shadow-sm shadow-pink-200"
                        : "bg-[var(--pink-500)] text-white shadow-lg shadow-pink-200 hover:bg-[var(--pink-600)]"
                      : active
                        ? "bg-[var(--pink-100)] text-[var(--pink-500)]"
                        : "text-[var(--ink-soft)] hover:text-[var(--pink-500)]"
                  }`}
                >
                  {n.label}
                </button>
              )
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5">
        <Outlet
          context={
            {
              api,
              records,
              setRecords,
            } satisfies SharedOutletContext
          }
        />
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-[var(--pink-100)] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm sm:flex-row">
          <div className="flex items-center gap-3">
            <Pig className="h-11 w-11" />
            <p className="font-bold text-[var(--ink)]">
              猪售罄！把你的小猪送来 RollPig 吧～
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--ink-soft)]">
            <span>© 2026 FelisLab</span>
            <a
              href="https://github.com/Felis2026/nonebot-plugin-rollpig-plus"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--ink-soft)] transition hover:text-[var(--pink-500)]"
              aria-label="GitHub Repository"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: loadPage(HomePage) },
      { path: "pigs", Component: loadPage(PigCatalogPage) },
      { path: "submit", Component: loadPage(SubmitPage) },
      { path: "submissions", Component: loadPage(SubmissionsPage) },
      { path: "*", Component: loadPage(NotFoundPage) },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
