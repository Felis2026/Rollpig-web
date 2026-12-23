export type PigCreditDisplay = {
  kicker: string
  segments: string[]
  searchTerms: string[]
}

export type PigCatalogEntry = {
  id: string
  name: string
  description: string
  analysis: string
  imageUrl?: string
  exLevels: number[]
  creditDisplay?: PigCreditDisplay
}

export type PigCatalog = {
  resourceVersion: string
  pigs: PigCatalogEntry[]
}

type ManifestImage = {
  id: string
  path: string
}
type ResourceManifest = {
  schema_version: number
  resource_version: string
  pig_json: { path: string }
  images: ManifestImage[]
  optional_files?: { pig_ex_variants?: { path: string } }
}

type RawCreditAuthors = string | string[]
type RawPigCredits = {
  idea?: RawCreditAuthors
  art?: RawCreditAuthors
  ex?: Record<string, RawCreditAuthors>
}
type PigRecord = {
  id: string
  name: string
  description: string
  analysis: string
  credits?: RawPigCredits
}
type ExVariants = {
  pigs?: Record<string, { levels?: Record<string, unknown> }>
}

const EX_LEVEL_KEY_PATTERN = /^[1-5]$/

// GitHub raw 已开放 CORS，浏览器可直接读取；自定义资源域也必须提供等价的 CORS 响应头。
const DEFAULT_RESOURCES_BASE_URL =
  "https://raw.githubusercontent.com/Felis2026/rollpig-resources/main/rollpig/"

// ================================ 社区创作者署名解析 ================================ #
function normalizeCreditAuthors(raw: unknown): string[] {
  const candidates =
    typeof raw === "string" ? [raw] : Array.isArray(raw) ? raw : []
  const result: string[] = []
  const seen = new Set<string>()
  for (const item of candidates) {
    if (typeof item !== "string") continue
    const cleaned = item.trim().replace(/^@+/, "").trim()
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    result.push(cleaned)
  }
  return result
}

function formatAuthorHandles(names: string[]): string {
  return names.map((name) => `@${name}`).join(" & ")
}

function sameAuthorList(left: string[], right: string[]): boolean {
  return (
    left.length > 0 &&
    left.length === right.length &&
    left.every((item, index) => item === right[index])
  )
}

/** 根据 pig.json 的 credits 字段解析图鉴底部署名与搜索词；无有效署名时返回 undefined。 */
export function resolvePigCreditDisplay(
  rawCredits: unknown,
): PigCreditDisplay | undefined {
  if (!rawCredits || typeof rawCredits !== "object" || Array.isArray(rawCredits)) {
    return undefined
  }
  const credits = rawCredits as RawPigCredits
  const idea = normalizeCreditAuthors(credits.idea)
  const art = normalizeCreditAuthors(credits.art)
  const exEntries: Array<[number, string[]]> = []
  if (credits.ex && typeof credits.ex === "object" && !Array.isArray(credits.ex)) {
    for (const [rawLevel, rawAuthors] of Object.entries(credits.ex)) {
      if (!EX_LEVEL_KEY_PATTERN.test(rawLevel)) continue
      const level = Number(rawLevel)
      const authors = normalizeCreditAuthors(rawAuthors)
      if (authors.length > 0) exEntries.push([level, authors])
    }
    exEntries.sort((left, right) => left[0] - right[0])
  }

  const hasBaseCredit = idea.length > 0 || art.length > 0
  let kicker = ""
  const segments: string[] = []

  if (hasBaseCredit) {
    kicker = "社区投稿小猪"
    if (sameAuthorList(idea, art)) {
      segments.push(`Idea & Art by ${formatAuthorHandles(idea)}`)
    } else {
      if (idea.length > 0) segments.push(`Idea by ${formatAuthorHandles(idea)}`)
      if (art.length > 0) segments.push(`Art by ${formatAuthorHandles(art)}`)
    }
    for (const [level, authors] of exEntries) {
      segments.push(`EX${level} Art by ${formatAuthorHandles(authors)}`)
    }
  } else if (exEntries.length === 1) {
    const [level, authors] = exEntries[0]
    kicker = `社区投稿 EX${level} 形态`
    segments.push(`Art by ${formatAuthorHandles(authors)}`)
  } else if (exEntries.length > 1) {
    kicker = "社区投稿 EX 形态"
    for (const [level, authors] of exEntries) {
      segments.push(`EX${level} Art by ${formatAuthorHandles(authors)}`)
    }
  }

  if (!kicker || segments.length === 0) {
    return undefined
  }

  const allAuthors = [
    ...idea,
    ...art,
    ...exEntries.flatMap(([, authors]) => authors),
  ]
  const searchTerms = Array.from(
    new Set([kicker, ...allAuthors, ...allAuthors.map((name) => `@${name}`)]),
  )

  return { kicker, segments, searchTerms }
}

// ================================ 公有资源读取 ================================ #
// 图鉴只接受官方公有基础包，所有相对路径均以 manifest 所在目录解析，避免被清单带出资源包。
function resolveResourceUrl(baseUrl: string, path: string) {
  if (
    !path ||
    path.startsWith("/") ||
    path.includes("\\") ||
    path.split("/").includes("..")
  ) {
    throw new Error("资源清单包含不安全的相对路径。")
  }
  return new URL(path, baseUrl).toString()
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`资源请求失败（${response.status}）。`)
  return (await response.json()) as T
}

/** 从 RollPig 公有基础包加载图鉴数据；不写入浏览器或服务器数据库。 */
export async function loadPigCatalog(
  signal?: AbortSignal,
): Promise<PigCatalog> {
  const baseUrl = new URL(
    import.meta.env.VITE_ROLLPIG_RESOURCES_BASE_URL ||
      DEFAULT_RESOURCES_BASE_URL,
  ).toString()
  const manifest = await getJson<ResourceManifest>(
    resolveResourceUrl(baseUrl, "manifest.json"),
    signal,
  )

  if (
    manifest.schema_version !== 1 ||
    !manifest.resource_version ||
    !Array.isArray(manifest.images) ||
    !manifest.pig_json?.path
  ) {
    throw new Error("资源清单格式不受当前图鉴支持。")
  }

  const [pigRecords, exVariants] = await Promise.all([
    getJson<PigRecord[]>(
      resolveResourceUrl(baseUrl, manifest.pig_json.path),
      signal,
    ),
    manifest.optional_files?.pig_ex_variants?.path
      ? getJson<ExVariants>(
          resolveResourceUrl(
            baseUrl,
            manifest.optional_files.pig_ex_variants.path,
          ),
          signal,
        )
      : Promise.resolve<ExVariants>({}),
  ])

  if (!Array.isArray(pigRecords))
    throw new Error("资源包中的小猪数据格式不正确。")

  const imageUrls = new Map(
    manifest.images.map((image) => [
      image.id,
      resolveResourceUrl(baseUrl, image.path),
    ]),
  )
  return {
    resourceVersion: manifest.resource_version,
    pigs: pigRecords.map((pig) => ({
      id: pig.id,
      name: pig.name,
      description: pig.description,
      analysis: pig.analysis,
      imageUrl: imageUrls.get(pig.id),
      exLevels: Object.keys(exVariants.pigs?.[pig.id]?.levels ?? {})
        .map(Number)
        .filter(Number.isInteger)
        .sort((left, right) => left - right),
      creditDisplay: resolvePigCreditDisplay(pig.credits),
    })),
  }
}
