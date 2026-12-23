import { useEffect, useMemo, useState } from "react"

import { loadPigCatalog, type PigCatalog } from "@/api/resources"
import { Pig } from "@/components/Pig"

/** 展示 RollPig 公有基础包；此页直接读取静态资源包，不依赖投稿审核服务。 */
export default function PigCatalogPage() {
  const [catalog, setCatalog] = useState<PigCatalog | null>(null)
  const [query, setQuery] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    loadPigCatalog(controller.signal)
      .then(setCatalog)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError")
          return
        setError(
          reason instanceof Error
            ? reason.message
            : "图鉴资源暂时不可用，请稍后重试。",
        )
      })
    return () => controller.abort()
  }, [])

  const pigs = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return catalog?.pigs ?? []
    return (catalog?.pigs ?? []).filter((pig) =>
      [
        pig.name,
        pig.id,
        pig.description,
        ...(pig.creditDisplay?.searchTerms ?? []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    )
  }, [catalog, query])

  return (
    <section className="mt-6 mb-20">
      {/* ================================ 图鉴标题与搜索 ================================ */}
      <div className="rounded-[32px] bg-gradient-to-br from-[var(--pink-100)] via-[var(--pink-50)] to-white px-6 py-10 text-center md:px-12">
        <h1 className="font-display text-3xl text-[var(--ink)] md:text-4xl">
          猪猪图鉴
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--ink-soft)]">
          收录自 RollPig 公有基础资源包的小猪，包含已入驻的社区投稿小猪。
        </p>
        <div className="relative mx-auto mt-6 max-w-2xl">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--pink-400)]"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4-4" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="搜索小猪名称、编号、描述或创作者"
            placeholder="搜索小猪名称、编号、描述或创作者"
            className="w-full rounded-full border-2 border-[var(--pink-200)] bg-white py-4 pl-14 pr-5 text-[15px] shadow-lg shadow-pink-100 outline-none transition placeholder:text-[var(--ink-soft)]/50 focus:border-[var(--pink-400)] focus:ring-4 focus:ring-[var(--pink-100)]"
          />
        </div>
        {catalog && (
          <p className="mt-4 text-xs font-bold text-[var(--pink-400)]">
            已加载 {catalog.pigs.length} 只小猪，资源版本{" "}
            {catalog.resourceVersion}
          </p>
        )}
      </div>

      {/* ================================ 资源状态与图鉴网格 ================================ */}
      {!catalog && !error && (
        <div className="mt-16 text-center text-[var(--ink-soft)]">
          <Pig className="mx-auto w-20 animate-floaty opacity-60" />
          <p className="mt-3 font-bold">正在读取猪猪图鉴…</p>
        </div>
      )}
      {error && (
        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-center text-sm font-bold text-red-500">
          {error}
        </div>
      )}
      {catalog && pigs.length === 0 && (
        <p className="mt-16 text-center font-bold text-[var(--ink-soft)]">
          没有找到相关小猪，换个关键词试试。
        </p>
      )}
      {pigs.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pigs.map((pig) => (
            <article
              key={pig.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-[var(--pink-100)] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-100"
            >
              <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[var(--pink-100)] to-[var(--pink-50)] p-5">
                {pig.imageUrl ? (
                  <img
                    src={pig.imageUrl}
                    alt={pig.name}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Pig className="h-28 w-28 opacity-50" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl text-[var(--ink)]">
                    {pig.name}
                  </h2>
                  {pig.exLevels.length > 0 && (
                    <span className="rounded-full bg-[var(--pink-100)] px-2.5 py-0.5 text-xs font-bold text-[var(--pink-500)]">
                      EX{" "}
                      {pig.exLevels.map((level) => `Lv.${level}`).join(" ")}
                    </span>
                  )}
                </div>
                <p className="mt-2 font-bold text-[var(--pink-500)]">
                  {pig.description}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--ink-soft)]">
                  {pig.analysis}
                </p>
                {pig.creditDisplay && (
                  <div className="mt-4 border-t-[0.5px] border-[var(--pink-200)]/70 pt-3">
                    <p className="text-xs font-medium text-[var(--pink-400)]">
                      {pig.creditDisplay.kicker}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-xs leading-relaxed text-[var(--ink-soft)]/80">
                      {pig.creditDisplay.segments.map((segment, index) => (
                        <span
                          key={segment}
                          className="inline-block max-w-full break-words"
                        >
                          {segment}
                          {index < pig.creditDisplay!.segments.length - 1
                            ? ","
                            : ""}
                        </span>
                      ))}
                    </p>
                  </div>
                )}
                <p
                  className={`${
                    pig.creditDisplay ? "mt-2" : "mt-4"
                  } font-brand text-xs tracking-wide text-[var(--ink-soft)]/60`}
                >
                  {pig.id}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
