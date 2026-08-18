import type {
  CreatedSubmission,
  PrivateSubmissionDetail,
  PublicSubmissionListItem,
  SubmissionCreateInput,
  SubmissionType,
} from "@/features/submissions/types"

export type ListPublicSubmissionsParams = {
  query?: string
  type?: SubmissionType
}

export class SubmissionApiError extends Error {}

export interface SubmissionsApi {
  listPublicSubmissions(
    params?: ListPublicSubmissionsParams,
  ): Promise<PublicSubmissionListItem[]>
  getSubmissionByPrivateCode(
    code: string,
  ): Promise<PrivateSubmissionDetail | null>
  createSubmission(input: SubmissionCreateInput): Promise<CreatedSubmission>
}

// ================================ HTTP API Adapter ================================ #
// 图片仅通过 multipart 中的真实 File 上传；object URL 是浏览器预览实现细节，绝不能进入 payload。
export class HttpSubmissionsApi implements SubmissionsApi {
  private readonly baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`
  }

  async listPublicSubmissions(params: ListPublicSubmissionsParams = {}) {
    const url = new URL("v1/submissions", this.baseUrl)
    if (params.query) url.searchParams.set("query", params.query)
    if (params.type) url.searchParams.set("type", params.type)
    return this.request<PublicSubmissionListItem[]>(url)
  }

  async getSubmissionByPrivateCode(code: string) {
    return this.request<PrivateSubmissionDetail | null>(
      new URL(
        `v1/submissions/private/${encodeURIComponent(code)}`,
        this.baseUrl,
      ),
      { allowNotFound: true },
    )
  }

  async createSubmission(input: SubmissionCreateInput) {
    const formData = new FormData()
    const upload = (file: File | undefined) => {
      if (!file) return undefined
      const uploadKey = crypto.randomUUID()
      formData.append("files", file, uploadKey)
      return uploadKey
    }

    const payload = {
      ...input,
      creativeImages: input.creativeImages.map(upload),
      fullImage: upload(input.fullImage),
      exLevels: input.exLevels.map((level) => ({
        ...level,
        image: upload(level.image),
      })),
    }
    formData.append("payload", JSON.stringify(payload))
    return this.request<CreatedSubmission>(
      new URL("v1/submissions", this.baseUrl),
      {
        method: "POST",
        body: formData,
      },
    )
  }

  private async request<T,>(
    url: URL,
    options: RequestInit & { allowNotFound?: boolean } = {},
  ): Promise<T> {
    const response = await fetch(url, options)
    if (options.allowNotFound && response.status === 404) return null as T
    if (!response.ok) {
      const detail = await response.json().catch(() => null)
      throw new SubmissionApiError(
        detail?.detail || `投稿服务请求失败（${response.status}）。`,
      )
    }
    return (await response.json()) as T
  }
}

export class UnavailableSubmissionsApi implements SubmissionsApi {
  private readonly message = "投稿服务尚未接入，请稍后再试。"

  async listPublicSubmissions(): Promise<PublicSubmissionListItem[]> {
    throw new SubmissionApiError(this.message)
  }

  async getSubmissionByPrivateCode(): Promise<PrivateSubmissionDetail | null> {
    throw new SubmissionApiError(this.message)
  }

  async createSubmission(): Promise<CreatedSubmission> {
    throw new SubmissionApiError(this.message)
  }
}

export function createConfiguredSubmissionsApi(): SubmissionsApi {
  const baseUrl = import.meta.env.VITE_ROLLPIG_SUBMISSIONS_API_BASE_URL
  return baseUrl
    ? new HttpSubmissionsApi(baseUrl)
    : new UnavailableSubmissionsApi()
}
