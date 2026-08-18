import type { Dispatch, SetStateAction } from "react"
import { useOutletContext } from "react-router"

import type { SubmissionsApi } from "@/api/submissions"
import type { LocalRecord } from "@/features/submissions/types"

export type SharedOutletContext = {
  api: SubmissionsApi
  records: LocalRecord[]
  setRecords: Dispatch<SetStateAction<LocalRecord[]>>
}

/** 页面只共享 API 实例与本机查询记录，不持有投稿列表或私密投稿数据。 */
export function useSharedOutlet() {
  return useOutletContext<SharedOutletContext>()
}
