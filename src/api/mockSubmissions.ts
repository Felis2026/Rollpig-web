import pigImage from "@/imports/pig.svg"

import type { SubmissionsApi } from "./submissions"
import type {
  ContentStatus,
  CreatedSubmission,
  PrivateSubmissionDetail,
  PublicSubmissionListItem,
  ReviewStatus,
  SubmissionCreateInput,
} from "@/features/submissions/types"

// ================================ 开发环境 Mock ================================ #
// 该模块只由开发模式动态加载，生产构建不得引用或打包其中的样例投稿与私密查询码。
const publicSubmissions: PublicSubmissionListItem[] = [
  {
    id: "RP-PIG-0018",
    type: "完整小猪",
    pigName: "摸鱼猪",
    exLevels: [],
    description: "假装在看文档，其实在看鱼。",
    author: "团团",
    imageUrl: pigImage,
    contentStatus: "PASS",
    reviewStatus: "INCLUDED",
    submittedAt: "2026-08-16T12:00:00Z",
  },
  {
    id: "RP-PIG-0017",
    type: "创意",
    pigName: "早八猪",
    exLevels: [],
    description: "闹钟响了七遍还在装死。",
    author: "阿喵",
    contentStatus: "PASS",
    reviewStatus: "APPROVED",
    reviewNote: "加急养猪中",
    submittedAt: "2026-08-15T12:00:00Z",
  },
  {
    id: "RP-PIG-0016",
    type: "EX 差分",
    exTarget: "摸鱼猪",
    exLevels: ["EX2", "EX5"],
    description: "被老板发现后瞳孔地震。",
    author: "Bob",
    imageUrl: pigImage,
    contentStatus: "PASS",
    reviewStatus: "REVIEWING",
    submittedAt: "2026-08-14T12:00:00Z",
  },
]

const privateSubmissions = new Map<string, PrivateSubmissionDetail>([
  [
    "W1PZ-6KQA",
    {
      id: "RP-PIG-0012",
      privateCode: "W1PZ-6KQA",
      type: "完整小猪",
      pigName: "秘密猪",
      exLevels: [],
      description: "还没想好要不要公开的害羞小猪。",
      author: "匿名",
      imageUrl: pigImage,
      contentStatus: "REVIEW",
      reviewStatus: "PENDING",
      submittedAt: "2026-08-13T12:00:00Z",
      contact: "",
      analysis: "开发环境私密查询样例。",
      showCredit: false,
      originalConfirmed: true,
      adaptationConsent: true,
      exLevelsData: [],
    },
  ],
])

function matchesPublic(
  submission: PublicSubmissionListItem,
  query: string,
  type?: PublicSubmissionListItem["type"],
) {
  if (type && submission.type !== type) return false
  if (!query) return true
  return [
    submission.pigName,
    submission.exTarget,
    submission.author,
    submission.id,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase())
}

function createCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const block = () =>
    Array.from(
      { length: 4 },
      () => chars[Math.floor(Math.random() * chars.length)],
    ).join("")
  return `${block()}-${block()}`
}

function toPrivateDetail(
  input: SubmissionCreateInput,
  id: string,
  privateCode: string,
  contentStatus: ContentStatus,
  reviewStatus: ReviewStatus,
): PrivateSubmissionDetail {
  const description =
    input.type === "EX 差分"
      ? input.exLevels.find((level) => level.descriptionEnabled)?.description ||
        ""
      : input.description || ""
  return {
    id,
    privateCode,
    type: input.type,
    pigName: input.pigName,
    exTarget: input.exTarget,
    exLevels: input.exLevels.map((level) => level.level),
    description,
    author: input.nickname,
    contentStatus,
    reviewStatus,
    submittedAt: new Date().toISOString(),
    contact: input.contact,
    analysis: input.analysis || "",
    visual: input.visual,
    otherCreators: input.otherCreators,
    showCredit: input.showCredit,
    creditName: input.creditName,
    originalConfirmed: input.originalConfirmed,
    adaptationConsent: input.adaptationConsent,
    exNote: input.exNote,
    exLevelsData: input.exLevels.map((level) => ({
      level: level.level,
      description: level.descriptionEnabled ? level.description : undefined,
      analysis: level.analysisEnabled ? level.analysis : undefined,
    })),
  }
}

export function createDevMockSubmissionsApi(): SubmissionsApi {
  return {
    async listPublicSubmissions(params = {}) {
      const query = params.query?.trim() || ""
      return publicSubmissions.filter((submission) =>
        matchesPublic(submission, query, params.type),
      )
    },

    async getSubmissionByPrivateCode(code) {
      return privateSubmissions.get(code.trim().toUpperCase()) || null
    },

    async createSubmission(input): Promise<CreatedSubmission> {
      const id = `RP-PIG-${String(19 + privateSubmissions.size + publicSubmissions.length).padStart(4, "0")}`
      const privateCode = createCode()
      const contentStatus: ContentStatus = "PENDING"
      const reviewStatus: ReviewStatus = "PENDING"
      privateSubmissions.set(
        privateCode,
        toPrivateDetail(input, id, privateCode, contentStatus, reviewStatus),
      )
      return {
        id,
        privateCode,
        isPublic: input.isPublic,
        contentStatus,
        reviewStatus,
      }
    },
  }
}
