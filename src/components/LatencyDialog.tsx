import { useEffect, useRef, type ReactNode } from "react"

import { Flag } from "@/components/Flag"
import { CloseIcon } from "@/components/icons"
import { Card } from "@/components/ui/card"
import type { Node } from "@/lib/api"
import { t } from "@/lib/i18n"

/**
 * The latency chart as a dialog over the list, opened from a card's (or table
 * row's) latency block: the same panel the detail page's latency tab draws
 * (NodeDetail with `latencyOnly`), without leaving the list. The header keeps
 * a way through to the full detail page, and a modified click on the block
 * still opens that page in a new tab.
 */
export function LatencyDialog({
  node,
  onClose,
  onOpenDetail,
  children,
}: {
  node: Node
  onClose: () => void
  onOpenDetail: () => void
  children: ReactNode
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  // The list re-renders on every live push; the mount effect below must not
  // re-run with it, so the key handler reads the latest callback from a ref.
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const restore = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus({ preventScroll: true })
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current()
    }
    addEventListener("keydown", onKey)
    return () => {
      removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
      restore?.focus({ preventScroll: true })
    }
  }, [])

  return (
    <div
      className="latency-dialog-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-label={`${node.name} ${t("网络延迟")}`}
        className="latency-dialog-panel max-h-[94svh] w-full max-w-3xl flex-col overflow-y-auto rounded-b-none bg-popover p-4 shadow-xl sm:max-h-[92svh] sm:rounded-b-xl sm:p-6"
      >
        <div className="mb-1 flex items-center gap-2">
          <Flag code={node.country} apiBase={node.apiBase} />
          <h3 className="min-w-0 truncate text-base font-medium">
            {node.name}
            <span className="ml-2 text-sm font-normal text-muted-foreground">{t("网络延迟")}</span>
          </h3>
          <button
            type="button"
            onClick={onOpenDetail}
            className="ml-auto inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-xs whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {t("查看详情")}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("关闭弹窗")}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
        {children}
      </Card>
    </div>
  )
}
