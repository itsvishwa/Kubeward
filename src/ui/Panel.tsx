/**
 * Panel: the glassy card surface used across the app (map cards, question
 * frames, settings groups).
 */
import type { HTMLAttributes } from 'react'

type PanelProps = HTMLAttributes<HTMLElement> & {
  /** Render as a different element, e.g. "section" or "article", for better semantics. */
  as?: 'div' | 'section' | 'article'
}

export function Panel({ as: Tag = 'div', className = '', ...props }: PanelProps) {
  return (
    <Tag
      className={`border-line bg-surface/80 rounded-2xl border p-5 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.5)] backdrop-blur-md ${className}`}
      {...props}
    />
  )
}
