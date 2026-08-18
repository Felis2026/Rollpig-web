import type { ReactNode } from "react"

import { EX_LEVELS, type ExLevelData } from "@/features/submissions/types"

/* ---------- Live preview panel ---------- */
type FormShape = {
  pigName: string
  tagline: string
  detail: string
  visual: string
  otherCreators: string
  exTarget: string
  exDesc: string
}

function PreviewShell({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="rounded-[28px] border border-[var(--pink-100)] bg-white p-6 shadow-lg shadow-pink-50">
      <p className="mb-4 flex items-center gap-2 text-sm font-extrabold text-[var(--pink-500)]">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--pink-400)]" />
        {title}
      </p>
      {children}
    </div>
  )
}

const EmptyLine = ({ text }: { text: string }) => (
  <span className="text-[var(--ink-soft)]/40">{text}</span>
)

const ImgPlaceholder = ({ text }: { text: string }) => (
  <div className="flex aspect-square w-full items-center justify-center rounded-xl border-2 border-dashed border-[var(--pink-200)] bg-[var(--pink-50)] text-xs text-[var(--ink-soft)]/60">
    {text}
  </div>
)

export function Preview({
  type,
  form,
  creativeImg,
  fullImg,
  exLevels,
}: {
  type: string
  form: FormShape
  creativeImg?: string
  fullImg?: string
  exLevels: Record<string, ExLevelData>
}) {
  if (type === "创意") {
    return (
      <PreviewShell title="创意草稿预览">
        <div className="rounded-2xl border-2 border-dashed border-[var(--pink-200)] bg-[var(--pink-50)]/60 p-5">
          <h3 className="font-display text-xl text-[var(--ink)]">
            {form.pigName || <EmptyLine text="未命名小猪" />}
          </h3>
          <p className="mt-2 text-sm font-bold text-[var(--pink-500)]">
            {form.tagline || <EmptyLine text="一句话描述会显示在这里" />}
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-soft)]">
            {form.detail || <EmptyLine text="具体创意会显示在这里……" />}
          </p>
          {creativeImg && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-bold text-[var(--ink-soft)]">
                参考图
              </p>
              <img
                src={creativeImg}
                alt="参考图预览"
                className="w-full rounded-xl border border-[var(--pink-100)] object-cover"
              />
            </div>
          )}
          <p className="mt-4 text-xs text-[var(--ink-soft)]/60">
            草稿形式 · 仅供预览
          </p>
        </div>
      </PreviewShell>
    )
  }

  if (type === "完整小猪") {
    return (
      <PreviewShell title="小猪卡片预览">
        {/* Real RollPig-style card: white square card, small centered pig (~30% width), centered text */}
        <div className="mx-auto flex aspect-square w-full max-w-[300px] flex-col items-center justify-start rounded-3xl border border-[var(--pink-100)] bg-white p-6 text-center shadow-md">
          <div className="mt-2 aspect-square w-[30%] overflow-hidden rounded-2xl bg-[var(--pink-50)]">
            {fullImg ? (
              <img
                src={fullImg}
                alt="小猪图片预览"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--ink-soft)]/50">
                图片
              </div>
            )}
          </div>
          <h3 className="mt-4 font-display text-xl text-[var(--pink-500)]">
            {form.pigName || <EmptyLine text="未命名小猪" />}
          </h3>
          <p className="mt-1.5 text-sm font-bold text-[var(--ink)]">
            {form.tagline || <EmptyLine text="Description" />}
          </p>
          <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-[var(--ink-soft)]">
            {form.detail || (
              <EmptyLine text="Analysis 分析文案会显示在这里……" />
            )}
          </p>
        </div>
      </PreviewShell>
    )
  }

  // EX 差分
  const selected = EX_LEVELS.filter((lv) => exLevels[lv])
  return (
    <PreviewShell title="EX 差分预览">
      <div className="rounded-2xl border border-[var(--pink-100)] bg-white p-4 shadow-sm">
        <h3 className="font-display text-lg text-[var(--ink)]">
          {form.exTarget || <EmptyLine text="对应小猪 / ID" />}
        </h3>
        {selected.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--ink-soft)]/60">
            选择 EX 等级后，这里会显示每个等级的差分内容。
          </p>
        ) : (
          <div className="mt-3 space-y-4">
            {selected.map((lv) => {
              const d = exLevels[lv]
              const img = d.images[0]?.url
              return (
                <div
                  key={lv}
                  className="rounded-xl border border-[var(--pink-100)] bg-[var(--pink-50)]/50 p-3"
                >
                  <span className="rounded-full bg-[var(--pink-500)] px-3 py-1 text-xs font-bold text-white">
                    {lv}
                  </span>
                  {d.image && (
                    <div className="mt-3">
                      {img ? (
                        <img
                          src={img}
                          alt={`${lv} 差分图片`}
                          className="aspect-square w-full rounded-lg object-contain"
                        />
                      ) : (
                        <ImgPlaceholder text="差分图片" />
                      )}
                    </div>
                  )}
                  {d.descOn && d.description && (
                    <p className="mt-2 text-sm font-bold text-[var(--pink-500)]">
                      {d.description}
                    </p>
                  )}
                  {d.analysisOn && d.analysis && (
                    <div className="mt-2">
                      <p className="text-xs font-bold text-[var(--ink-soft)]">
                        Analysis
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-soft)]">
                        {d.analysis}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {form.exDesc && (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-soft)]">
            {form.exDesc}
          </p>
        )}
      </div>
    </PreviewShell>
  )
}
