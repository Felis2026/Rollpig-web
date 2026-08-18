import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactElement,
} from "react"
import { useNavigate } from "react-router"

import { useSharedOutlet } from "@/app/outletContext"
import loadingPig from "@/assets/showcase/loading-pig.webp"
import ninjaPigEx2 from "@/assets/showcase/ninja-pig-ex2.png"
import stressedPig from "@/assets/showcase/stressed-pig.png"
import { Preview } from "@/components/form/SubmissionPreview"
import { Pig } from "@/components/Pig"
import { persistLocalRecords } from "@/features/submissions/localRecords"
import {
  EX_LEVELS,
  type ExLevelData,
  type ImagePreview as Img,
  type LocalRecord,
  type SubmissionCreateInput,
  type CreatedSubmission,
} from "@/features/submissions/types"

/* ---------- Hero main visual: true vector SVG (from uploaded pig.svg) ---------- */
function HeroPig({
  className = "",
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        fill="#FFA8A7"
        d="M70.52 93.98c0 1.5.44 5.26.44 6.76s.94 4.5 5.02 4.93c6.31.65 7.86-2.64 8.59-6.48c.99-5.21.41-11.4.41-11.4z"
      />
      <path
        fill="#FFD2B1"
        d="M119.79 19.65c1.78-.38 4.13.19 4.22-1.6c.11-2.16-2.63-3.57-5.91-2.63c-3.27.93-4.32 3.75-4.32 3.75s-3.71-1.73-6.95.84c-3.66 2.91-3.94 9.01-3.94 9.01l5.16 4.97s.13-5.76.94-7.88c1.03-2.72 2.82-2.25 2.82-2.25s-1.97 5.44.75 8.73c3.26 3.94 10.51 2.25 9.48-4.41c-.61-3.96-4.41-6.38-4.41-6.38s.82-1.87 2.16-2.15m-2.72 11.17c-2.99.34-2.06-4.88-1.5-6.38c2.44 1.03 3.94 6.09 1.5 6.38"
      />
      <path
        fill="#FFD2B1"
        d="M45.97 24.86c18.19-7.4 54.05-9.08 66.17 10.28c12.25 19.57 3.8 32.1 2.39 35.62c-2.02 5.05-3.8 11.54-4.22 14.92c-.5 3.97-1.13 14.22-1.55 16.33s-4.08 5.21-7.88 4.93s-6.9-2.67-7.18-4.93c-.28-2.25.84-7.88-1.83-9.85s-10.7-.7-15.49 1.83s-27.4 14.32-52.65 3.24C-1.61 86.1 4.3 62.02 10.5 54.98s5.49-8.45 5.49-8.45s-6.19 1.55-3.8-3.38s8.59-13.09 9.71-13.8c1.13-.7 4.79-1.83 6.76-.56s1.97 3.1 1.97 3.1s3.24-2.11 15.34-7.03"
      />
      <path
        fill="#FFD2B1"
        d="M20.77 93.84s.28 9.85.42 12.25s.47 6.29.84 8.17c.42 2.11 2.12 3.32 5.49 3.52c4.65.28 6.9-1.69 7.32-3.38s.84-16.89.84-16.89zM47.1 98.2s-.04 4.93.14 9.85c.14 3.8.14 8.17.56 9.29c.7 1.87 4.08 2.96 7.04 3.1c3.24.15 5.42-1.48 6.76-2.82c.7-.7.7-4.22.84-9.29c.08-2.96.28-11.68.28-11.68z"
      />
      <path
        fill="#E6508F"
        d="M62.82 43.58c-.75-1.63-4.58 0-5.54 2.44c-1.22 3.1 0 6.1 1.78 9.48c1.22 2.31 6.76 9.48 13.14 7.98c7.42-1.75 5.35-13.33 5.07-14.64s-1.17-3.06-2.72-2.82c-1.78.28-.93 3.24-.84 5.44c.09 2.44.19 6.57-2.72 7.23c-3.11.7-5.31-1.34-7.04-4.13c-1.69-2.72-3.66-4.79-3.1-7.32c.35-1.56 2.53-2.44 1.97-3.66m-38.01-3.1c-1.42-.55-3.1 1.6-4.69 2.91s-4.5 3-5.63 1.6c-1.17-1.47 2.52-5.32 4.69-9.01c1.88-3.19 3.64-6.85 6.1-7.04c3.66-.28.81-1.92-1.88-1.41c-1.97.38-4.69 2.16-6.19 5.16S8.57 43.3 10.92 46.77c2.7 4 8.63 2.16 11.26 0s4.32-5.63 2.63-6.29"
      />
      <path
        fill="#FF7D86"
        d="M29.5 69.2c-5.16-.94-13.38.5-13.98 6.29c-.47 4.5 2.44 9.95 11.92 12.01s14.17-1.5 14.64-6.57c.47-5.06-4.88-10.32-12.58-11.73"
      />
      <path
        fill="#2D2D2B"
        d="M26.22 77.27c.2 2.27-.42 3.91-1.78 4.04c-1.36.12-3.27-1.48-3.47-3.75s.4-4.13 2.16-4.13c1.36 0 2.88 1.57 3.09 3.84"
      />
      <ellipse
        cx="32.35"
        cy="78.96"
        fill="#2D2D2B"
        rx="3.94"
        ry="2.62"
        transform="rotate(-84.601 32.352 78.955)"
      />
      <ellipse
        cx="52.65"
        cy="66.23"
        fill="#2D2D2B"
        rx="4.83"
        ry="4.1"
        transform="rotate(-84.347 52.655 66.237)"
      />
      <ellipse
        cx="22.84"
        cy="60.19"
        fill="#2D2D2B"
        rx="4.78"
        ry="4.23"
        transform="rotate(-84.347 22.846 60.194)"
      />
    </svg>
  )
}

/* ---------- Requirement icons ---------- */
const ReqIcon = ({
  name,
}: {
  name: "pencil" | "target" | "plane" | "edit"
}) => {
  const paths: Record<string, ReactElement> = {
    pencil: <path d="M6 18l1-4L16 5l3 3-9 9-4 1zM15 6l3 3" />,
    target: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </>
    ),
    plane: <path d="M4 12l16-7-6 16-3-6-7-3z" />,
    edit: (
      <>
        <path d="M5 19h14" />
        <path d="M7 15l1-3 8-8 2 2-8 8-3 1z" />
      </>
    ),
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-7 h-7"
    >
      {paths[name]}
    </svg>
  )
}

/* ---------- Section title with underline ---------- */
function SectionTitle({
  children,
  center,
}: {
  children: React.ReactNode
  center?: boolean
}) {
  return (
    <div className={center ? "text-center" : ""}>
      <h2 className="font-display text-3xl md:text-4xl text-[var(--ink)]">
        {children}
      </h2>
      <span
        className={`mt-3 block h-1.5 w-12 rounded-full bg-[var(--pink-400)] ${
          center ? "mx-auto" : ""
        }`}
      />
    </div>
  )
}

const REQUIREMENTS = [
  {
    icon: "pencil" as const,
    title: "1. 原创与授权",
    desc: "请提交原创内容，或确认已获得原作者授权，避免搬运和来源不明素材。",
  },
  {
    icon: "target" as const,
    title: "2. 主题清楚",
    desc: "名称、文案和画面围绕同一个创意，让人一眼看懂这只猪在表达什么。",
  },
  {
    icon: "plane" as const,
    title: "3. 形式自由",
    desc: "可以只投稿创意，也可以提交完整图文，或为已有小猪制作 EX 差分。",
  },
  {
    icon: "edit" as const,
    title: "4. 接受调整",
    desc: "入选后可能调整文案、画面细节或资源格式，以适配 RollPig 整体风格。",
  },
]

const SUBMIT_TYPES = [
  {
    value: "创意",
    label: "创意",
    desc: "只投点子和文字",
    hint: "只有一个好点子也可以投稿，不要求画图。",
  },
  {
    value: "完整小猪",
    label: "完整小猪",
    desc: "设定 + 图片都齐全",
    hint: "已经有完整设定和图片？可以直接把整只猪交给我们。",
  },
  {
    value: "EX 差分",
    label: "EX 差分",
    desc: "已有小猪的新差分",
    hint: "为 RollPig 已有小猪投稿新的 EX 差分。",
  },
]

const EXAMPLES = [
  {
    name: "猪力山大",
    level: "",
    tag: "待办堆成山",
    desc: "作业、闹钟和待办一起追着小猪跑，脑袋都开始冒烟了。",
    imageSrc: stressedPig,
  },
  {
    name: "加载猪",
    level: "",
    tag: "加载中…",
    desc: "小猪的脑内进度条卡在 99%，决定先发一会儿呆。",
    imageSrc: loadingPig,
  },
  {
    name: "猪忍",
    level: "EX Lv.2",
    tag: "影分身十字斩",
    desc: "分身术一开，两位猪忍同时从屏幕里冲出来。",
    imageSrc: ninjaPigEx2,
  },
]

const emptyLevel = (): ExLevelData => ({
  image: false,
  descOn: false,
  analysisOn: false,
  images: [],
  description: "",
  analysis: "",
})

export default function SubmitPage() {
  const navigate = useNavigate()
  const { api, setRecords } = useSharedOutlet()

  const [form, setForm] = useState({
    nickname: "",
    contact: "",
    pigName: "",
    type: "创意",
    tagline: "",
    detail: "",
    visual: "",
    otherCreators: "",
    agree: false,
    original: false,
    isPublic: true,
    showCredit: false,
    creditName: "",
    exTarget: "",
    exDesc: "",
  })
  const [creativeImages, setCreativeImages] = useState<Img[]>([])
  const [fullImages, setFullImages] = useState<Img[]>([])
  const [exLevels, setExLevels] = useState<Record<string, ExLevelData>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [submitId, setSubmitId] = useState<string | null>(null)
  const [secretCode, setSecretCode] = useState<string | null>(null)
  const [submissionResult, setSubmissionResult] =
    useState<CreatedSubmission | null>(null)
  const previewUrls = useRef(new Set<string>())

  useEffect(() => {
    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.current.clear()
    }
  }, [])
  // All submit-page anchors are on this same page.
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })

  const update = (k: keyof typeof form, v: string | boolean) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }))
  }

  const filesToImgs = (files: FileList | null): Img[] =>
    files
      ? Array.from(files)
          .filter((f) => f.type.startsWith("image/"))
          .map((file) => {
            const url = URL.createObjectURL(file)
            previewUrls.current.add(url)
            return { file, url, name: file.name }
          })
      : []

  const revokePreview = (image: Img) => {
    URL.revokeObjectURL(image.url)
    previewUrls.current.delete(image.url)
  }

  // EX level helpers
  const toggleLevel = (lv: string) =>
    setExLevels((s) => {
      const n = { ...s }
      if (n[lv]) {
        n[lv].images.forEach(revokePreview)
        delete n[lv]
      } else n[lv] = emptyLevel()
      return n
    })
  const setLevelField = (lv: string, patch: Partial<ExLevelData>) =>
    setExLevels((s) => ({ ...s, [lv]: { ...s[lv], ...patch } }))
  const setLevelImages = (lv: string, fn: (prev: Img[]) => Img[]) =>
    setExLevels((s) => ({ ...s, [lv]: { ...s[lv], images: fn(s[lv].images) } }))

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.nickname.trim()) e.nickname = "请填写投稿者昵称"
    if (form.type === "EX 差分") {
      if (!form.exTarget.trim()) e.exTarget = "请填写对应小猪名称或 ID"
      const selected = EX_LEVELS.filter((lv) => exLevels[lv])
      if (selected.length === 0) e.exLevels = "请至少选择一个 EX 等级"
      selected.forEach((lv) => {
        const d = exLevels[lv]
        // A checked item must actually be filled/uploaded.
        const missing: string[] = []
        if (d.image && d.images.length === 0) missing.push("图片")
        if (d.descOn && !d.description.trim()) missing.push("一句话描述")
        if (d.analysisOn && !d.analysis.trim()) missing.push("分析文案")
        // Each selected level needs at least one valid item.
        const hasValid =
          (d.image && d.images.length > 0) ||
          (d.descOn && d.description.trim()) ||
          (d.analysisOn && d.analysis.trim())
        if (missing.length > 0)
          e["exlevel_" + lv] = `请补充已勾选的：${missing.join("、")}`
        else if (!hasValid)
          e["exlevel_" + lv] =
            "请至少勾选并填写图片、一句话描述或分析文案其中一项"
      })
    } else {
      if (!form.pigName.trim()) e.pigName = "请给你的小猪起个名字"
      if (!form.tagline.trim())
        e.tagline =
          form.type === "完整小猪" ? "请填写 description" : "请写一句话描述"
      if (!form.detail.trim())
        e.detail =
          form.type === "完整小猪"
            ? "请填写分析文案 / Analysis"
            : "请填写具体创意"
      if (form.type === "完整小猪" && fullImages.length === 0)
        e.fullImage = "请上传小猪图片"
    }
    if (!form.original) e.original = "请确认作品为原创并勾选授权"
    if (!form.agree) e.agree = "请勾选同意后再提交"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      const first = document.querySelector('[data-error="true"]')
      first?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }
    // 提交 payload 保留所有表单字段和真实 File；预览 URL 只在浏览器内使用。
    const input: SubmissionCreateInput = {
      type: form.type as SubmissionCreateInput["type"],
      nickname: form.nickname.trim(),
      contact: form.contact.trim() || undefined,
      pigName: form.type === "EX 差分" ? undefined : form.pigName.trim(),
      description: form.type === "EX 差分" ? undefined : form.tagline.trim(),
      analysis: form.type === "EX 差分" ? undefined : form.detail.trim(),
      visual:
        form.type === "EX 差分" ? undefined : form.visual.trim() || undefined,
      otherCreators:
        form.type === "EX 差分"
          ? undefined
          : form.otherCreators.trim() || undefined,
      isPublic: form.isPublic,
      showCredit: form.showCredit,
      creditName: form.showCredit
        ? form.creditName.trim() || undefined
        : undefined,
      originalConfirmed: form.original,
      adaptationConsent: form.agree,
      creativeImages:
        form.type === "创意" ? creativeImages.map((image) => image.file) : [],
      fullImage: form.type === "完整小猪" ? fullImages[0]?.file : undefined,
      exTarget: form.type === "EX 差分" ? form.exTarget.trim() : undefined,
      exNote:
        form.type === "EX 差分" ? form.exDesc.trim() || undefined : undefined,
      exLevels:
        form.type === "EX 差分"
          ? selectedLevels.map((level) => {
              const data = exLevels[level]
              return {
                level,
                imageEnabled: data.image,
                descriptionEnabled: data.descOn,
                analysisEnabled: data.analysisOn,
                image: data.image ? data.images[0]?.file : undefined,
                description: data.descOn ? data.description.trim() : undefined,
                analysis: data.analysisOn ? data.analysis.trim() : undefined,
              }
            })
          : [],
    }

    let created: CreatedSubmission
    try {
      created = await api.createSubmission(input)
    } catch (error) {
      setErrors((current) => ({
        ...current,
        submit:
          error instanceof Error
            ? error.message
            : "投稿服务暂时不可用，请稍后重试。",
      }))
      return
    }

    const record: LocalRecord = {
      id: created.id,
      code: created.privateCode,
      target:
        form.type === "EX 差分"
          ? form.exTarget
          : form.pigName || form.tagline || "未命名小猪",
      type: form.type as LocalRecord["type"],
      time: Date.now(),
    }
    setRecords((prev) => {
      const next = [record, ...prev]
      persistLocalRecords(next)
      return next
    })
    setSubmissionResult(created)
    setSubmitId(created.id)
    setSecretCode(created.privateCode)
  }

  const inputBase =
    "w-full rounded-2xl border bg-white/80 px-4 py-3 text-[15px] outline-none transition placeholder:text-[var(--ink-soft)]/60 focus:ring-4"
  const ring = (err?: string) =>
    err
      ? "border-red-300 focus:border-red-400 focus:ring-red-100"
      : "border-[var(--pink-200)] focus:border-[var(--pink-400)] focus:ring-[var(--pink-100)]"

  const Label = ({
    children,
    required,
  }: {
    children: React.ReactNode
    required?: boolean
  }) => (
    <label className="mb-1.5 block text-sm font-bold text-[var(--ink)]">
      {children} {required && <span className="text-[var(--pink-500)]">*</span>}
    </label>
  )
  const Hint = ({ children }: { children: React.ReactNode }) => (
    <p className="-mt-1 mb-1.5 text-xs leading-relaxed text-[var(--ink-soft)]">
      {children}
    </p>
  )

  type FieldName = keyof typeof form
  type Opts = {
    required?: boolean
    placeholder?: string
    max?: number
    help?: string
  }

  // Rendered as function calls (not JSX components) so inputs keep focus across renders.
  const textField = (name: FieldName, label: string, o: Opts = {}) => (
    <div data-error={!!errors[name]}>
      <Label required={o.required}>{label}</Label>
      {o.help && <Hint>{o.help}</Hint>}
      <div className="relative">
        <input
          value={form[name] as string}
          maxLength={o.max}
          onChange={(e) => update(name, e.target.value)}
          placeholder={o.placeholder}
          className={`${inputBase} ${
            o.max ? "pr-16" : ""
          } ${ring(errors[name])}`}
        />
        {o.max && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[var(--ink-soft)]/60">
            {(form[name] as string).length}/{o.max}
          </span>
        )}
      </div>
      {errors[name] && (
        <p className="mt-1 text-xs font-bold text-red-400">{errors[name]}</p>
      )}
    </div>
  )

  const areaField = (
    name: FieldName,
    label: string,
    o: Opts & { rows?: number } = {},
  ) => (
    <div data-error={!!errors[name]}>
      <Label required={o.required}>{label}</Label>
      {o.help && <Hint>{o.help}</Hint>}
      <div className="relative">
        <textarea
          value={form[name] as string}
          maxLength={o.max}
          rows={o.rows ?? 4}
          onChange={(e) => update(name, e.target.value)}
          placeholder={o.placeholder}
          className={`${inputBase} resize-none ${ring(errors[name])}`}
        />
        {o.max && (
          <span className="pointer-events-none absolute bottom-2.5 right-4 text-xs text-[var(--ink-soft)]/60">
            {(form[name] as string).length}/{o.max}
          </span>
        )}
      </div>
      {errors[name] && (
        <p className="mt-1 text-xs font-bold text-red-400">{errors[name]}</p>
      )}
    </div>
  )

  const uploadBox = (o: {
    label: string
    hint: string
    dragId: string
    value: Img[]
    setValue: (fn: (prev: Img[]) => Img[]) => void
    light?: boolean
    pig?: boolean
    required?: boolean
    error?: string
    max?: number
  }) => {
    const addImgs = (prev: Img[], next: Img[]) => {
      const combined = [...prev, ...next]
      const retained = o.max ? combined.slice(-o.max) : combined
      combined
        .filter((image) => !retained.includes(image))
        .forEach(revokePreview)
      return retained
    }
    return (
      <div data-error={!!o.error}>
        <Label required={o.required}>{o.label}</Label>
        <label
          onDragOver={(e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault()
            setDragKey(o.dragId)
          }}
          onDragLeave={() => setDragKey(null)}
          onDrop={(e: DragEvent<HTMLLabelElement>) => {
            e.preventDefault()
            setDragKey(null)
            o.setValue((prev) =>
              addImgs(prev, filesToImgs(e.dataTransfer.files)),
            )
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition ${
            o.light ? "py-6" : "py-9"
          } ${
            dragKey === o.dragId
              ? "border-[var(--pink-400)] bg-[var(--pink-100)]"
              : o.error
                ? "border-red-300 bg-red-50/40"
                : o.light
                  ? "border-[var(--pink-200)] bg-white hover:bg-[var(--pink-50)]"
                  : "border-[var(--pink-300)] bg-[var(--pink-50)] hover:bg-[var(--pink-100)]"
          }`}
        >
          {o.pig ? (
            <Pig className={o.light ? "mb-1 w-9 opacity-70" : "mb-1 w-12"} />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="mb-1 h-8 w-8 text-[var(--pink-300)]"
            >
              <path
                d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <p
            className={`font-bold text-[var(--ink)] ${
              o.light ? "text-sm" : ""
            }`}
          >
            点击或拖拽图片到此处上传
          </p>
          <p className="mt-1 text-xs text-[var(--ink-soft)]">{o.hint}</p>
          <input
            type="file"
            accept="image/*"
            multiple={o.max !== 1}
            hidden
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              o.setValue((prev) => addImgs(prev, filesToImgs(e.target.files)))
              e.currentTarget.value = ""
            }}
          />
        </label>
        {o.error && (
          <p className="mt-1 text-xs font-bold text-red-400">{o.error}</p>
        )}
        {o.value.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {o.value.map((img, i) => (
              <div
                key={i}
                className="group relative h-20 w-20 overflow-hidden rounded-xl border border-[var(--pink-200)]"
              >
                <img
                  src={img.url}
                  alt={img.name}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    o.setValue((prev) => {
                      revokePreview(prev[i])
                      return prev.filter((_, idx) => idx !== i)
                    })
                  }
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-xs text-white opacity-0 transition group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const activeType = SUBMIT_TYPES.find((t) => t.value === form.type)!
  const selectedLevels = EX_LEVELS.filter((lv) => exLevels[lv])

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section
        id="intro"
        className="mt-6 overflow-hidden rounded-[32px] bg-gradient-to-br from-[var(--pink-100)] via-[var(--pink-50)] to-white px-6 py-10 md:px-12 md:py-14"
      >
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <h1 className="font-display text-4xl leading-tight text-[var(--ink)] md:text-5xl">
              把你设计的小猪
              <br />
              投稿给{" "}
              <span className="font-brand text-[var(--pink-500)]">RollPig</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--ink-soft)]">
              可以只投一个小猪创意，也可以提交完整设计的小猪
              <br />
              又或为已有的小猪投稿 EX 差分～
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => scrollTo("submit")}
                className="rounded-full bg-[var(--pink-500)] px-7 py-3 font-bold text-white shadow-lg shadow-pink-200 transition hover:bg-[var(--pink-600)] active:scale-95"
              >
                开始投稿
              </button>
              <button
                onClick={() => scrollTo("requirements")}
                className="rounded-full border-2 border-[var(--pink-300)] bg-white/60 px-7 py-3 font-bold text-[var(--pink-500)] transition hover:bg-white active:scale-95"
              >
                查看要求
              </button>
            </div>
          </div>
          <div className="relative flex justify-center">
            <div className="absolute right-6 top-0 rotate-6 rounded-2xl rounded-bl-sm bg-white px-4 py-2 text-sm font-bold text-[var(--pink-500)] shadow-md">
              好可爱！
            </div>
            <HeroPig className="w-64 animate-floaty md:w-80" />
            <div className="absolute left-2 top-8 rounded-2xl rounded-br-sm bg-[var(--pink-400)] p-2.5 text-white shadow-md">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6 5c2 0 3.2 1.2 4 2.4C10.8 6.2 12 5 14 5c3.5 0 5.5 4 3.5 7.5C19 16.5 12 21 12 21z" />
              </svg>
            </div>
            <div className="absolute bottom-6 right-0 rounded-2xl bg-amber-100 p-2.5 text-2xl shadow-md">
              💡
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Requirements ---------- */}
      <section id="requirements" className="mt-16">
        <SectionTitle center>投稿要求</SectionTitle>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REQUIREMENTS.map((r) => (
            <div
              key={r.title}
              className="group rounded-3xl border border-[var(--pink-100)] bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-100"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--pink-100)] text-[var(--pink-500)] transition group-hover:scale-110">
                <ReqIcon name={r.icon} />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-[var(--ink)]">
                {r.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                {r.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Examples ---------- */}
      <section id="examples" className="mt-16">
        <SectionTitle center>示例参考</SectionTitle>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {EXAMPLES.map((ex) => (
            <div
              key={ex.name}
              className="flex items-center gap-4 rounded-3xl border border-[var(--pink-100)] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-100"
            >
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[var(--pink-50)]">
                <img
                  src={ex.imageSrc}
                  alt=""
                  className="h-20 w-20 object-contain"
                />
              </div>
              <div>
                <h3 className="font-display text-xl text-[var(--pink-500)]">
                  {ex.name}
                  {ex.level && (
                    <span className="ml-1.5 font-sans text-sm font-extrabold">
                      {ex.level}
                    </span>
                  )}
                </h3>
                <span className="mt-1.5 inline-block rounded-full bg-[var(--pink-100)] px-3 py-1 text-xs font-bold text-[var(--pink-500)]">
                  {ex.tag}
                </span>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                  {ex.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Submit form + live preview ---------- */}
      <section id="submit" className="mt-16 mb-20">
        <SectionTitle center>我要投稿</SectionTitle>
        <div className="mt-8 grid gap-6 lg:grid-cols-[3fr_2fr]">
          {/* ---- Form ---- */}
          <form
            onSubmit={onSubmit}
            noValidate
            className="rounded-[32px] border border-[var(--pink-100)] bg-white p-6 shadow-lg shadow-pink-50 md:p-8"
          >
            {/* Type selector */}
            <div className="mb-6">
              <Label required>投稿类型</Label>
              <div className="grid gap-3 sm:grid-cols-3">
                {SUBMIT_TYPES.map((t) => {
                  const active = form.type === t.value
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => update("type", t.value)}
                      className={`rounded-2xl border-2 p-4 text-left transition ${
                        active
                          ? "border-[var(--pink-400)] bg-[var(--pink-100)] shadow-md shadow-pink-100"
                          : "border-[var(--pink-100)] bg-white hover:border-[var(--pink-200)]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                            active
                              ? "border-[var(--pink-500)]"
                              : "border-[var(--pink-200)]"
                          }`}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-[var(--pink-500)]" />
                          )}
                        </span>
                        <span
                          className={`font-extrabold ${
                            active
                              ? "text-[var(--pink-500)]"
                              : "text-[var(--ink)]"
                          }`}
                        >
                          {t.label}
                        </span>
                      </div>
                      <p className="mt-1 pl-6 text-xs text-[var(--ink-soft)]">
                        {t.desc}
                      </p>
                    </button>
                  )
                })}
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[var(--pink-50)] px-4 py-2.5 text-sm text-[var(--ink-soft)]">
                <span>🐷</span>
                <span>{activeType.hint}</span>
              </div>
            </div>

            {/* Common info */}
            <div className="grid gap-5 md:grid-cols-2">
              {textField("nickname", "投稿者昵称", {
                required: true,
                placeholder: "请输入昵称",
              })}
              {textField("contact", "联系方式（可选）", {
                placeholder: "QQ / 邮箱 / GitHub / 其他",
              })}
            </div>

            {/* ---- 创意 ---- */}
            {form.type === "创意" && (
              <div className="mt-5 space-y-5">
                {textField("pigName", "小猪名称", {
                  required: true,
                  placeholder: "给你的小猪起个名字",
                })}
                {textField("tagline", "一句话描述", {
                  required: true,
                  max: 50,
                  placeholder: "用一句话介绍你的小猪在做什么或表达什么",
                })}
                <div className="grid gap-5 md:grid-cols-2">
                  {areaField("detail", "具体创意 / 设定", {
                    required: true,
                    max: 300,
                    placeholder:
                      "说清楚这只小猪是什么状态、在做什么，或想表达什么。",
                  })}
                  {areaField("visual", "画面想法（可选）", {
                    max: 200,
                    placeholder:
                      "描述你希望画面呈现的风格、色彩、构图或参考元素等",
                  })}
                </div>
                {uploadBox({
                  label: "参考图片（可选，可多张）",
                  hint: "创意投稿不要求配图，可选：贴一张或多张灵感草图或参考。",
                  light: true,
                  pig: true,
                  dragId: "creative",
                  value: creativeImages,
                  setValue: setCreativeImages,
                })}
                {textField("otherCreators", "其他创作者（可选）", {
                  placeholder: "例如：Alice 绘图，Bob 文案",
                })}
              </div>
            )}

            {/* ---- 完整小猪 ---- */}
            {form.type === "完整小猪" && (
              <div className="mt-5 space-y-5">
                {textField("pigName", "小猪名称", {
                  required: true,
                  placeholder: "给你的小猪起个名字",
                })}
                {textField("tagline", "一句话描述 / Description", {
                  required: true,
                  help: "建议 16 字以内。",
                  placeholder: "一句话点出这只小猪的状态或梗",
                })}
                {areaField("detail", "分析文案 / Analysis", {
                  required: true,
                  help: "抽到小猪后展示的人格 / 状态分析，建议 150 字以内。",
                  placeholder:
                    "说清楚这只小猪是什么状态、在做什么，或想表达什么。",
                })}
                {areaField("visual", "画面说明（可选）", {
                  max: 200,
                  placeholder: "描述画面构图、动作、表情或希望呈现的细节",
                })}
                {uploadBox({
                  label: "小猪图片上传",
                  hint: "推荐上传清晰的小猪图片，透明背景 PNG 更方便后续处理。仅需 1 张。",
                  pig: true,
                  required: true,
                  max: 1,
                  dragId: "full",
                  value: fullImages,
                  setValue: setFullImages,
                  error: errors.fullImage,
                })}
                {textField("otherCreators", "其他创作者（可选）", {
                  placeholder: "例如：Alice 绘图，Bob 文案",
                })}
              </div>
            )}

            {/* ---- EX 差分 ---- */}
            {form.type === "EX 差分" && (
              <div className="mt-5 space-y-5">
                {textField("exTarget", "对应小猪", {
                  required: true,
                  placeholder: "输入已有小猪名称或 ID",
                })}
                <div data-error={!!errors.exLevels}>
                  <Label required>EX 等级（可多选）</Label>
                  <div className="flex flex-wrap gap-2.5">
                    {EX_LEVELS.map((lv) => {
                      const active = !!exLevels[lv]
                      return (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => {
                            toggleLevel(lv)
                            if (errors.exLevels)
                              setErrors((e) => ({ ...e, exLevels: "" }))
                          }}
                          className={`rounded-full border-2 px-5 py-2 text-sm font-bold transition ${
                            active
                              ? "border-[var(--pink-400)] bg-[var(--pink-500)] text-white shadow-md shadow-pink-100"
                              : "border-[var(--pink-200)] bg-white text-[var(--ink-soft)] hover:border-[var(--pink-300)]"
                          }`}
                        >
                          {lv}
                        </button>
                      )
                    })}
                  </div>
                  {errors.exLevels && (
                    <p className="mt-1 text-xs font-bold text-red-400">
                      {errors.exLevels}
                    </p>
                  )}
                </div>

                {/* Per-level differential blocks */}
                {selectedLevels.map((lv) => {
                  const d = exLevels[lv]
                  const includeChips = [
                    { k: "image" as const, label: "图片" },
                    { k: "descOn" as const, label: "一句话描述 / Description" },
                    { k: "analysisOn" as const, label: "分析文案 / Analysis" },
                  ]
                  return (
                    <div
                      key={lv}
                      data-error={!!errors["exlevel_" + lv]}
                      className="space-y-4 rounded-2xl border-2 border-[var(--pink-100)] bg-[var(--pink-50)]/40 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[var(--pink-500)] px-3 py-1 text-xs font-bold text-white">
                          {lv} 差分
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleLevel(lv)}
                          className="text-xs font-bold text-[var(--ink-soft)] transition hover:text-[var(--pink-500)]"
                        >
                          移除
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {includeChips.map((c) => {
                          const on = d[c.k]
                          return (
                            <button
                              key={c.k}
                              type="button"
                              onClick={() => {
                                if (c.k === "image" && on) {
                                  d.images.forEach(revokePreview)
                                  setLevelField(lv, {
                                    image: false,
                                    images: [],
                                  })
                                } else {
                                  setLevelField(lv, { [c.k]: !on })
                                }
                              }}
                              className={`flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition ${
                                on
                                  ? "border-[var(--pink-400)] bg-[var(--pink-100)] text-[var(--pink-500)]"
                                  : "border-[var(--pink-200)] bg-white text-[var(--ink-soft)] hover:border-[var(--pink-300)]"
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
                                  on
                                    ? "border-[var(--pink-500)] bg-[var(--pink-500)]"
                                    : "border-[var(--pink-200)]"
                                }`}
                              >
                                {on && (
                                  <span className="text-[10px] leading-none text-white">
                                    ✓
                                  </span>
                                )}
                              </span>
                              {c.label}
                            </button>
                          )
                        })}
                      </div>

                      {d.image &&
                        uploadBox({
                          label: `${lv} 差分图片`,
                          hint: "上传该等级对应的差分图片，仅需 1 张。",
                          max: 1,
                          dragId: "ex-" + lv,
                          value: d.images,
                          setValue: (fn) => setLevelImages(lv, fn),
                        })}

                      {d.descOn && (
                        <div>
                          <Label>{lv} 一句话描述 / Description</Label>
                          <Hint>建议 16 字以内。</Hint>
                          <input
                            value={d.description}
                            onChange={(e) =>
                              setLevelField(lv, { description: e.target.value })
                            }
                            placeholder="一句话说说这个差分里小猪的状态"
                            className={`${inputBase} ${ring()}`}
                          />
                        </div>
                      )}

                      {d.analysisOn && (
                        <div>
                          <Label>{lv} 分析文案 / Analysis</Label>
                          <Hint>建议 150 字以内。</Hint>
                          <textarea
                            value={d.analysis}
                            rows={4}
                            onChange={(e) =>
                              setLevelField(lv, { analysis: e.target.value })
                            }
                            placeholder="写下这个 EX 差分的分析文案"
                            className={`${inputBase} resize-none ${ring()}`}
                          />
                        </div>
                      )}

                      {errors["exlevel_" + lv] && (
                        <p className="text-xs font-bold text-red-400">
                          {errors["exlevel_" + lv]}
                        </p>
                      )}
                    </div>
                  )
                })}

                {areaField("exDesc", "EX 差分说明（可选）", {
                  rows: 3,
                  max: 200,
                  help: "简单说说这个 EX 想表现小猪发生了什么变化。",
                })}
              </div>
            )}

            {/* Public display toggle */}
            <div className="mt-6 flex items-start justify-between gap-4 rounded-2xl border border-[var(--pink-100)] bg-[var(--pink-50)]/60 p-4">
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">
                  公开展示这次投稿
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                  开启后，通过内容安全审核后才会出现在「大家的小猪」页面；
                  <br />
                  关闭后不会出现在公开列表（仍可用私密查询码查询）。
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.isPublic}
                onClick={() => update("isPublic", !form.isPublic)}
                className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition ${
                  form.isPublic
                    ? "bg-[var(--pink-500)]"
                    : "bg-[var(--pink-200)]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    form.isPublic ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            {/* Confirmations */}
            <div className="mt-4 space-y-3">
              <div data-error={!!errors.original}>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-soft)]">
                  <input
                    type="checkbox"
                    checked={form.original}
                    onChange={(e) => update("original", e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--pink-500)]"
                  />
                  <span>
                    <span className="mr-0.5 font-bold text-red-400">*</span>
                    我确认本作品为原创，或拥有相应的授权与使用权。
                  </span>
                </label>
                {errors.original && (
                  <p className="mt-1 pl-6 text-xs font-bold text-red-400">
                    {errors.original}
                  </p>
                )}
              </div>
              <div data-error={!!errors.agree}>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-soft)]">
                  <input
                    type="checkbox"
                    checked={form.agree}
                    onChange={(e) => update("agree", e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--pink-500)]"
                  />
                  <span>
                    <span className="mr-0.5 font-bold text-red-400">*</span>
                    我同意 RollPig 对入选作品进行可能的修改，并用于 RollPig
                    项目展示与分发。
                  </span>
                </label>
                {errors.agree && (
                  <p className="mt-1 pl-6 text-xs font-bold text-red-400">
                    {errors.agree}
                  </p>
                )}
              </div>
              {/* Optional credit opt-in */}
              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-soft)]">
                  <input
                    type="checkbox"
                    checked={form.showCredit}
                    onChange={(e) => update("showCredit", e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--pink-500)]"
                  />
                  <span>希望在 RollPig 抽取到这只小猪时展示我的署名。</span>
                </label>
                {form.showCredit && (
                  <div className="mt-3 pl-6">
                    {textField("creditName", "展示署名", {
                      placeholder: "留空则默认使用投稿者昵称",
                      help: "可选，默认使用投稿者昵称。",
                    })}
                  </div>
                )}
              </div>
            </div>

            {errors.submit && (
              <p className="mt-5 text-center text-sm font-bold text-red-400">
                {errors.submit}
              </p>
            )}
            <button
              type="submit"
              className="mt-7 w-full rounded-full bg-[var(--pink-500)] py-4 text-lg font-extrabold text-white shadow-lg shadow-pink-200 transition hover:bg-[var(--pink-600)] active:scale-[0.99]"
            >
              提交投稿
            </button>
          </form>

          {/* ---- Live preview ---- */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Preview
              type={form.type}
              form={form}
              creativeImg={creativeImages[0]?.url}
              fullImg={fullImages[0]?.url}
              exLevels={exLevels}
            />
          </div>
        </div>
      </section>
      {/* ---------- Success page with submission number ---------- */}
      {submitId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-5"
          onClick={() => setSubmitId(null)}
        >
          <div
            className="animate-pop w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Pig className="mx-auto w-28" />
            <h3 className="mt-3 font-display text-2xl text-[var(--pink-500)]">
              投稿成功啦！
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
              {form.type === "EX 差分"
                ? `谢谢你为「${form.exTarget || "小猪"}」投稿的 EX 差分，我们会认真看每一份投稿～`
                : `谢谢你的小猪「${form.pigName}」，我们会认真看每一份投稿～`}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-dashed border-[var(--pink-300)] bg-[var(--pink-50)] px-4 py-4">
                <p className="text-xs font-bold text-[var(--ink-soft)]">
                  投稿编号
                </p>
                <p className="font-brand mt-1 text-xl font-extrabold tracking-wider text-[var(--pink-500)]">
                  {submitId}
                </p>
              </div>
              <div className="rounded-2xl border border-dashed border-[var(--pink-300)] bg-[var(--pink-50)] px-4 py-4">
                <p className="text-xs font-bold text-[var(--ink-soft)]">
                  私密查询码
                </p>
                <p className="font-brand mt-1 text-xl font-extrabold tracking-wider text-[var(--pink-500)]">
                  {secretCode}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--ink-soft)]">
              投稿类型：{form.type}
              {form.type === "EX 差分" && selectedLevels.length > 0
                ? `（${selectedLevels.join("、")}）`
                : ""}
              ｜
              {form.isPublic
                ? "已请求公开展示；通过内容安全审核后才会出现在「大家的小猪」页面。"
                : "未公开，仅可凭私密查询码查询。"}
            </p>
            {submissionResult && (
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                内容安全状态：
                {submissionResult.contentStatus === "PENDING"
                  ? "待审核"
                  : submissionResult.contentStatus}
                ｜编辑审核状态：
                {submissionResult.reviewStatus === "PENDING"
                  ? "待审核"
                  : submissionResult.reviewStatus}
              </p>
            )}
            <p className="mt-1 text-xs font-bold text-[var(--pink-500)]">
              🔑 请妥善保存私密查询码，用它可随时查询投稿（尤其是不公开投稿）。
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() =>
                  navigator.clipboard?.writeText(
                    `投稿编号：${submitId}\n私密查询码：${secretCode}`,
                  )
                }
                className="flex-1 rounded-full border-2 border-[var(--pink-300)] py-3 font-bold text-[var(--pink-500)] transition hover:bg-[var(--pink-50)] active:scale-95"
              >
                复制信息
              </button>
              <button
                onClick={() => {
                  setSubmitId(null)
                  navigate("/submissions")
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }}
                className="flex-1 rounded-full bg-[var(--pink-500)] py-3 font-bold text-white transition hover:bg-[var(--pink-600)] active:scale-95"
              >
                去投稿展示页
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
