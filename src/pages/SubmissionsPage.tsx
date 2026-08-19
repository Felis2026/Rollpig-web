import { Gallery } from "@/components/submissions/Gallery"
import { useSharedOutlet } from "@/app/outletContext"

/** 「大家的小猪」页面仅在访问公开投稿列表时加载。 */
export default function SubmissionsPage() {
  const { api, records } = useSharedOutlet()
  return <Gallery api={api} records={records} />
}
