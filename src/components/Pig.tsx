import type { CSSProperties } from "react"

import pigImage from "@/imports/pig.svg"

/** 使用导出包内有效的 SVG，避免把 Git LFS pointer 当成可显示图片。 */
export function Pig({
  className = "",
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return (
    <img
      src={pigImage}
      alt="RollPig 小猪"
      className={`object-contain ${className}`}
      style={style}
      aria-hidden="true"
    />
  )
}
