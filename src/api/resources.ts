export type PigCatalogEntry = {
  id: string
  name: string
  description: string
  analysis: string
  imageUrl?: string
  exLevels: number[]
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

type PigRecord = {
  id: string
  name: string
  description: string
  analysis: string
}
type ExVariants = {
  pigs?: Record<string, { levels?: Record<string, unknown> }>
}

// GitHub raw 已开放 CORS，浏览器可直接读取；自定义资源域也必须提供等价的 CORS 响应头。
const DEFAULT_RESOURCES_BASE_URL =
  "https://raw.githubusercontent.com/Felis2026/rollpig-resources/main/rollpig/"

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
    })),
  }
}
