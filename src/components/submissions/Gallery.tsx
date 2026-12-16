import { useEffect, useState } from "react"

import type { SubmissionsApi } from "@/api/submissions"
import { Pig } from "@/components/Pig"
import type {
  ContentStatus,
  LocalRecord,
  PrivateSubmissionDetail,
  PublicSubmissionListItem,
  ReviewStatus,
} from "@/features/submissions/types"

const TYPE_FILTERS = ["全部", "创意", "完整小猪", "EX 差分"] as const

const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = {
  PENDING: "内容待审核",
  PASS: "内容安全通过",
  REVIEW: "内容需复核",
  BLOCK: "内容未通过",
  ERROR: "内容审核异常",
}

const CONTENT_STATUS_STYLES: Record<ContentStatus, string> = {
  PENDING: "bg-[var(--pink-100)] text-[var(--pink-500)]",
  PASS: "bg-emerald-100 text-emerald-600",
  REVIEW: "bg-amber-100 text-amber-600",
  BLOCK: "bg-rose-100 text-rose-500",
  ERROR: "bg-orange-100 text-orange-600",
}

const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  PENDING: "待编辑审核",
  REVIEWING: "编辑审核中",
  NEEDS_CHANGES: "需要修改",
  APPROVED: "已通过",
  INCLUDED: "已收录",
  REJECTED: "未通过",
}

const REVIEW_STATUS_STYLES: Record<ReviewStatus, string> = {
  PENDING: "bg-[var(--pink-100)] text-[var(--pink-500)]",
  REVIEWING: "bg-sky-100 text-sky-600",
  NEEDS_CHANGES: "bg-amber-100 text-amber-600",
  APPROVED: "bg-emerald-100 text-emerald-600",
  INCLUDED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-rose-100 text-rose-500",
}

type DisplaySubmission = PublicSubmissionListItem | PrivateSubmissionDetail

function StatusTag({
  contentStatus,
  reviewStatus,
  reviewNote,
}: DisplaySubmission) {
  return (
    <div className="flex flex-col items-end gap-1 text-right">
      {contentStatus !== "PASS" && (
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${CONTENT_STATUS_STYLES[contentStatus]}`}
        >
          {CONTENT_STATUS_LABELS[contentStatus]}
        </span>
      )}
      {(contentStatus === "PASS" || reviewStatus !== "PENDING") && (
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${REVIEW_STATUS_STYLES[reviewStatus]}`}
        >
          {REVIEW_STATUS_LABELS[reviewStatus]}
        </span>
      )}
      {reviewNote && (
        <span className="text-xs font-bold text-[var(--pink-500)]">
          {reviewNote}
        </span>
      )}
    </div>
  )
}

function SubmissionCard({ submission }: { submission: DisplaySubmission }) {
  const showImage = submission.type !== "创意"
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-[var(--pink-100)] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-100">
      <div className="flex h-[160px] w-full shrink-0 items-center justify-center bg-gradient-to-br from-[var(--pink-100)] to-[var(--pink-50)]">
        {showImage ? (
          submission.imageUrl ? (
            <img
              src={submission.imageUrl}
              alt={submission.pigName || submission.exTarget || "小猪"}
              className="h-[130px] w-[130px] rounded-2xl object-contain"
            />
          ) : (
            <div className="flex h-[130px] w-[130px] items-center justify-center rounded-2xl bg-white/60 text-xs font-bold text-[var(--ink-soft)]">
              暂无图片
            </div>
          )
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-[var(--pink-400)]">
            <span className="text-4xl">💡</span>
            <span className="font-display text-base">创意投稿</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="rounded-full bg-[var(--pink-100)] px-2.5 py-0.5 text-xs font-bold text-[var(--pink-500)]">
            {submission.type}
          </span>
        </div>
        <h3 className="font-display text-lg text-[var(--ink)]">
          {submission.type === "EX 差分"
            ? submission.exTarget
            : submission.pigName}
          {submission.type === "EX 差分" && submission.exLevels.length > 0 && (
            <span className="ml-2 text-sm font-bold text-[var(--pink-500)]">
              {submission.exLevels.join(" ")}
            </span>
          )}
        </h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-[var(--ink-soft)]">
          {submission.description}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--ink-soft)]">
            投稿者：{submission.author}
          </span>
          <StatusTag {...submission} />
        </div>
        <p className="mt-2 font-brand text-xs tracking-wide text-[var(--ink-soft)]/60">
          {submission.id}
        </p>
      </div>
    </div>
  )
}

function fmtTime(time: number) {
  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 公开列表与私密查询分别调用 API，客户端不会接收全量私密投稿后再过滤。 */
export function Gallery({
  api,
  records,
}: {
  api: SubmissionsApi
  records: LocalRecord[]
}) {
  const [query, setQuery] = useState("")
  const [typeFilter, setTypeFilter] =
    useState<typeof TYPE_FILTERS[number]>("全部")
  const [recordsOpen, setRecordsOpen] = useState(false)
  const [items, setItems] = useState<DisplaySubmission[]>([])
  const [isSecretHit, setIsSecretHit] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const trimmedQuery = query.trim()
    const isPrivateCode = /^[A-Z0-9]{4}(?:-[A-Z0-9]{4}){1,2}$/i.test(
      trimmedQuery,
    )
    setLoading(true)
    setError("")
    const request = isPrivateCode
      ? api.getSubmissionByPrivateCode(trimmedQuery).then((detail) => ({
          items: detail ? [detail] : [],
          privateHit: Boolean(detail),
        }))
      : api
          .listPublicSubmissions({
            query: trimmedQuery,
            type: typeFilter === "全部" ? undefined : typeFilter,
          })
          .then((publicItems) => ({ items: publicItems, privateHit: false }))

    void request
      .then((result) => {
        if (cancelled) return
        setItems(result.items)
        setIsSecretHit(result.privateHit)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setItems([])
        setIsSecretHit(false)
        setError(
          reason instanceof Error
            ? reason.message
            : "投稿服务暂时不可用，请稍后重试。",
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api, query, typeFilter])

  return (
    <section className="mt-6 mb-20">
      <div className="rounded-[32px] bg-gradient-to-br from-[var(--pink-100)] via-[var(--pink-50)] to-white px-6 py-10 text-center md:px-12">
        <h1 className="font-display text-3xl text-[var(--ink)] md:text-4xl">
          大家的小猪
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--ink-soft)]">
          看看大家提交的小猪，也可以通过搜索找到自己的投稿。
        </p>
        <div className="relative mx-auto mt-6 max-w-2xl">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--pink-400)]"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4-4" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索小猪名称 / 投稿者昵称 / 投稿编号，或输入私密查询码"
            className="w-full rounded-full border-2 border-[var(--pink-200)] bg-white py-4 pl-14 pr-5 text-[15px] shadow-lg shadow-pink-100 outline-none transition placeholder:text-[var(--ink-soft)]/50 focus:border-[var(--pink-400)] focus:ring-4 focus:ring-[var(--pink-100)]"
          />
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {TYPE_FILTERS.map((filter) => (
            <button
              key={filter}
              onClick={() => setTypeFilter(filter)}
              disabled={isSecretHit}
              className={`rounded-full border px-4 py-1.5 text-sm font-bold transition disabled:opacity-40 ${
                typeFilter === filter
                  ? "border-[var(--pink-400)] bg-[var(--pink-400)] text-white"
                  : "border-[var(--pink-200)] bg-white/70 text-[var(--ink-soft)] hover:border-[var(--pink-300)]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
        {records.length > 0 && (
          <div className="mt-5 flex justify-center">
            <button
              onClick={() => setRecordsOpen((open) => !open)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-bold transition ${
                recordsOpen
                  ? "border-[var(--pink-400)] bg-white text-[var(--pink-500)]"
                  : "border-[var(--pink-200)] bg-white/70 text-[var(--ink-soft)] hover:border-[var(--pink-300)]"
              }`}
            >
              本机投稿记录
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--pink-500)] px-1.5 text-xs text-white">
                {records.length}
              </span>
              <span
                className={`text-xs transition-transform ${
                  recordsOpen ? "rotate-180" : ""
                }`}
              >
                ▾
              </span>
            </button>
          </div>
        )}
      </div>
      {records.length > 0 && recordsOpen && (
        <div className="mt-6 rounded-3xl border border-[var(--pink-100)] bg-white p-5 shadow-sm md:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl text-[var(--ink)]">
              本机投稿记录
            </h2>
            <span className="text-xs text-[var(--ink-soft)]/70">
              共 {records.length} 条
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
            记录仅保存在当前浏览器，清除浏览器数据或更换设备后可能丢失。点击任意记录，可用查询码查询当前状态。
          </p>
          <div className="mt-4 space-y-2.5">
            {records.map((record) => (
              <button
                key={record.code}
                onClick={() => setQuery(record.code)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--pink-100)] bg-[var(--pink-50)]/50 px-4 py-3 text-left transition hover:border-[var(--pink-300)] hover:bg-[var(--pink-50)]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--pink-100)] px-2.5 py-0.5 text-xs font-bold text-[var(--pink-500)]">
                      {record.type}
                    </span>
                    <span className="truncate font-bold text-[var(--ink)]">
                      {record.target || "未命名小猪"}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-brand text-xs tracking-wide text-[var(--ink-soft)]">
                    <span>{record.id}</span>
                    <span>查询码 {record.code}</span>
                    <span>{fmtTime(record.time)}</span>
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[var(--ink-soft)]/60">
                  查询状态 ›
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {isSecretHit && (
        <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-[var(--pink-200)] bg-[var(--pink-50)] px-5 py-3 text-center text-sm font-bold text-[var(--pink-500)]">
          🔑 已通过私密查询码找到你的投稿
        </div>
      )}
      {error && (
        <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-center text-sm font-bold text-red-500">
          {error}
        </div>
      )}
      {loading && !error && (
        <div className="mt-16 text-center text-[var(--ink-soft)]">
          <Pig className="mx-auto w-20 opacity-60" />
          <p className="mt-3 font-bold">正在加载投稿…</p>
        </div>
      )}
      {!loading && !error && items.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((submission) => (
            <SubmissionCard key={submission.id} submission={submission} />
          ))}
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <div className="mt-16 text-center text-[var(--ink-soft)]">
          <Pig className="mx-auto w-20 opacity-60" />
          <p className="mt-3 font-bold">没有找到相关投稿</p>
          <p className="mt-1 text-sm">
            换个关键词试试，或输入完整的私密查询码。
          </p>
        </div>
      )}
    </section>
  )
}
