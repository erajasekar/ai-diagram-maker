import * as React from "react"
import { BREAKPOINTS, getMobileMediaQuery } from "@/lib/breakpoints"

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(getMobileMediaQuery())
    const onChange = () => {
      setIsMobile(window.innerWidth < BREAKPOINTS.DESKTOP_MIN)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < BREAKPOINTS.DESKTOP_MIN)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
