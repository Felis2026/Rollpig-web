import type { LocalRecord } from "./types"

const RECORDS_KEY = "rollpig_local_records"

/** 读取当前浏览器的最低限度查询记录，不能作为服务器投稿数据源。 */
export function loadLocalRecords(): LocalRecord[] {
  try {
    const raw =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(RECORDS_KEY)
        : null
    return raw ? JSON.parse(raw) as LocalRecord[] : []
  } catch {
    return []
  }
}

/** 本机记录仅在服务端成功创建投稿后写入；当前 mock 流程沿用该时机。 */
export function persistLocalRecords(records: LocalRecord[]) {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records))
  } catch {
    // 浏览器隐私模式或配额限制不应阻塞已完成的投稿。
  }
}
