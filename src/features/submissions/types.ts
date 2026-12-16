// ================================ 投稿数据传输对象 ================================ #

export type ImagePreview = {
  file: File
  name: string
  url: string
}

export type ExLevelData = {
  image: boolean
  descOn: boolean
  analysisOn: boolean
  images: ImagePreview[]
  description: string
  analysis: string
}

export type SubmissionType = "创意" | "完整小猪" | "EX 差分"
export type ContentStatus = "PENDING" | "PASS" | "REVIEW" | "BLOCK" | "ERROR"
export type ReviewStatus = "PENDING" | "REVIEWING" | "NEEDS_CHANGES" | "APPROVED" | "INCLUDED" | "REJECTED"

export const EX_LEVELS = ["EX1", "EX2", "EX3", "EX4", "EX5"] as const

export type PublicSubmissionListItem = {
  id: string
  type: SubmissionType
  pigName?: string
  exTarget?: string
  exLevels: string[]
  description: string
  author: string
  imageUrl?: string
  contentStatus: ContentStatus
  reviewStatus: ReviewStatus
  reviewNote?: string | null
  submittedAt: string
}

export type CreatedSubmission = {
  id: string
  privateCode: string
  isPublic: boolean
  contentStatus: ContentStatus
  reviewStatus: ReviewStatus
}

export type PrivateSubmissionDetail = PublicSubmissionListItem & {
  privateCode: string
  contact?: string
  analysis: string
  visual?: string
  otherCreators?: string
  showCredit: boolean
  creditName?: string
  originalConfirmed: boolean
  adaptationConsent: boolean
  exNote?: string
  exLevelsData: Array<{
    level: string
    imageUrl?: string
    description?: string
    analysis?: string
  }>
}

export type SubmissionCreateInput = {
  type: SubmissionType
  nickname: string
  contact?: string
  pigName?: string
  description?: string
  analysis?: string
  visual?: string
  otherCreators?: string
  isPublic: boolean
  showCredit: boolean
  creditName?: string
  originalConfirmed: boolean
  adaptationConsent: boolean
  creativeImages: File[]
  fullImage?: File
  exTarget?: string
  exNote?: string
  exLevels: Array<{
    level: string
    imageEnabled: boolean
    descriptionEnabled: boolean
    analysisEnabled: boolean
    image?: File
    description?: string
    analysis?: string
  }>
}

export type LocalRecord = {
  id: string
  code: string
  target: string
  type: SubmissionType
  time: number
}
