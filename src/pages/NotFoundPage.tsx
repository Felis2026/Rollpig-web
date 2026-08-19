import { Link } from "react-router"

import { Pig } from "@/components/Pig"

/** SPA 回退后的未知地址展示，保留正常页面的导航与页脚。 */
export default function NotFoundPage() {
  return (
    <section className="flex min-h-[calc(100vh-13rem)] flex-col items-center justify-center py-16 text-center">
      <Pig className="h-24 w-24 animate-floaty" />
      <p className="mt-5 font-brand text-5xl font-extrabold text-[var(--pink-500)]">
        404
      </p>
      <h1 className="font-display mt-3 text-3xl text-[var(--ink)]">猪跑丢了</h1>
      <p className="mt-3 text-[var(--ink-soft)]">这里好像没有这只猪。</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-full bg-[var(--pink-500)] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-pink-200 transition hover:bg-[var(--pink-600)] active:scale-95"
        >
          回到首页
        </Link>
        <Link
          to="/pigs"
          className="rounded-full border-2 border-[var(--pink-300)] bg-white px-6 py-2.5 text-sm font-bold text-[var(--pink-500)] transition hover:bg-[var(--pink-50)] active:scale-95"
        >
          看看图鉴
        </Link>
      </div>
    </section>
  )
}
