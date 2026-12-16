/**
 * Terminal: a dark, monospace window frame used by command questions.
 * It has its own darker background, like a real terminal.
 */
import type { ReactNode } from 'react'

export function Terminal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-line bg-terminal overflow-hidden rounded-xl border shadow-[0_0_40px_-12px_var(--accent)]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        {/* Decorative window buttons. */}
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-rose-400/80" />
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-amber-300/80" />
        <span aria-hidden="true" className="h-3 w-3 rounded-full bg-emerald-400/80" />
        <span className="ml-3 font-mono text-xs text-slate-400">{title}</span>
      </div>
      <div className="p-4 font-mono text-sm leading-relaxed text-slate-100">{children}</div>
    </div>
  )
}

/** The shell prompt shown before the cursor. */
export function TerminalPrompt() {
  return (
    <span aria-hidden="true" className="shrink-0 select-none">
      <span className="text-emerald-400">controlplane</span>
      <span className="text-slate-500">:</span>
      <span className="text-sky-400">~</span>
      <span className="text-slate-500">$</span>
    </span>
  )
}
