// @vitest-environment jsdom
import { act } from "react"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import type { Server } from "@/types/cfsm"

const raw = (over: Partial<Record<keyof Server, unknown>>) =>
  ({
    id: "n1", name: "Tokyo", server_group: "", tags: "", region: "jp", os: "Debian GNU/Linux 12", cpu_cores: 2,
    is_online: true, last_updated: Date.now(), timestamp: Date.now(), boot_time: String(Math.floor(Date.now() / 1000) - 86400),
    cpu: 20, ram_total: 2048, ram_used: 512, disk_total: 20480, disk_used: 4096,
    traffic_limit: "1TB", traffic_calc_type: "both", net_rx_monthly: 1e11, net_tx_monthly: 1e11, reset_day: 9,
    price: "", billing_cycle: "", currency: "", expire_date: "",
    ping_ct: 188, ping_cu: 255, ping_cm: 338, ping_bd: false,
    loss_ct: 0, loss_cu: 0, loss_cm: 0, loss_bd: false,
    ...over,
  }) as unknown as Server

describe("latency dialog", () => {
  let card: typeof import("@/components/NodeCard")
  let dialog: typeof import("@/components/LatencyDialog")
  let adapter: typeof import("@/lib/cfsmAdapter")
  let dom: typeof import("react-dom/client")

  beforeAll(async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    ;[card, dialog, adapter, dom] = await Promise.all([
      import("@/components/NodeCard"),
      import("@/components/LatencyDialog"),
      import("@/lib/cfsmAdapter"),
      import("react-dom/client"),
    ])
  })
  afterAll(() => {
    vi.unstubAllGlobals()
  })

  const mount = (ui: React.ReactNode) => {
    const host = document.createElement("div")
    document.body.append(host)
    const root = dom.createRoot(host)
    act(() => root.render(ui))
    return { host, done: () => act(() => root.unmount()) }
  }

  it("opens the dialog from the card's latency block, not the detail page", () => {
    const node = adapter.serverToNode(raw({}))
    const onOpen = vi.fn()
    const onOpenLatency = vi.fn()
    const { host, done } = mount(
      <card.NodeCard
        node={node}
        price={false}
        remarks={false}
        rates={{ cny: { CNY: 1, USD: 7 }, date: "", live: false }}
        primary="CNY"
        onOpen={onOpen}
        onOpenLatency={onOpenLatency}
      />,
    )
    const block = host.querySelector('[aria-label="查看网络延迟图表"]')
    expect(block).not.toBeNull()
    act(() => block!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
    expect(onOpenLatency).toHaveBeenCalledWith(node.id)
    expect(onOpen).not.toHaveBeenCalled()
    done()
  })

  it("still opens the detail page in a new tab on a modified click", () => {
    const node = adapter.serverToNode(raw({}))
    const onOpenLatency = vi.fn()
    const open = vi.fn()
    vi.stubGlobal("open", open)
    const { host, done } = mount(
      <card.NodeCard
        node={node}
        price={false}
        remarks={false}
        rates={{ cny: { CNY: 1, USD: 7 }, date: "", live: false }}
        primary="CNY"
        onOpen={() => {}}
        onOpenLatency={onOpenLatency}
      />,
    )
    const block = host.querySelector('[aria-label="查看网络延迟图表"]')
    act(() => block!.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true })))
    expect(open).toHaveBeenCalledWith(expect.stringContaining("tab=latency"), "_blank", "noopener")
    expect(onOpenLatency).not.toHaveBeenCalled()
    done()
  })

  it("closes on the close button, Escape and a backdrop press", () => {
    const node = adapter.serverToNode(raw({}))
    const onClose = vi.fn()
    const onOpenDetail = vi.fn()
    const { host, done } = mount(
      <dialog.LatencyDialog node={node} onClose={onClose} onOpenDetail={onOpenDetail}>
        <p>chart</p>
      </dialog.LatencyDialog>,
    )
    expect(host.querySelector('[role="dialog"]')?.getAttribute("aria-label")).toContain("Tokyo")
    expect(document.body.style.overflow).toBe("hidden")

    const detail = [...host.querySelectorAll("button")].find((b) => b.textContent === "查看详情")
    act(() => detail!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
    expect(onOpenDetail).toHaveBeenCalledTimes(1)

    act(() => dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))
    expect(onClose).toHaveBeenCalledTimes(1)

    const backdrop = host.firstElementChild!
    act(() => backdrop.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })))
    expect(onClose).toHaveBeenCalledTimes(2)

    const close = host.querySelector('[aria-label="关闭弹窗"]')
    act(() => close!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
    expect(onClose).toHaveBeenCalledTimes(3)

    done()
    expect(document.body.style.overflow).toBe("")
  })
})
