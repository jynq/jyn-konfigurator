import { useLayoutEffect, useRef, useState } from 'react'

export function useElementSize<ElementType extends HTMLElement>() {
  const ref = useRef<ElementType>(null)
  const [size, setSize] = useState({ width: 1000, height: 700 })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, ...size }
}
