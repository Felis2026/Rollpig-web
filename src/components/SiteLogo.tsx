import type { CSSProperties } from "react"

import painterPig from "@/assets/showcase/pig-painter.webp"

/** 站点导航专用品牌小猪，避免与内容卡片中的普通猪图混用。 */
export function SiteLogo({
  className = "",
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return (
    <img
      src={painterPig}
      alt="RollPig 画家小猪"
      className={`object-contain ${className}`}
      style={style}
    />
  )
}
