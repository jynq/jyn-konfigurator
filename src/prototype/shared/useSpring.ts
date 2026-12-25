import { useEffect, useRef, useState } from 'react'

const STIFFNESS = 210
const DAMPING = 19
const MAX_STEP_SECONDS = 1 / 60

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function stepSpring(value: number, velocity: number, target: number, seconds: number) {
  const nextVelocity = velocity + ((target - value) * STIFFNESS - velocity * DAMPING) * seconds
  return { value: value + nextVelocity * seconds, velocity: nextVelocity }
}

export function useSpring(targets: number[]): number[] {
  const [values, setValues] = useState(targets)
  const current = useRef(targets.map((value) => ({ value, velocity: 0 })))
  const key = targets.join()

  useEffect(() => {
    const goals = key.split(',').map(Number)
    if (prefersReducedMotion()) {
      current.current = goals.map((value) => ({ value, velocity: 0 }))
      setValues(goals)
      return
    }
    let frame = 0
    let previousTime = performance.now()
    const animate = (time: number) => {
      let remaining = Math.min(0.1, (time - previousTime) / 1000)
      previousTime = time
      while (remaining > 0) {
        const seconds = Math.min(MAX_STEP_SECONDS, remaining)
        current.current = current.current.map((spring, index) =>
          stepSpring(spring.value, spring.velocity, goals[index], seconds),
        )
        remaining -= seconds
      }
      const isSettled = current.current.every(
        ({ value, velocity }, index) => Math.abs(value - goals[index]) < 0.02 && Math.abs(velocity) < 0.1,
      )
      if (isSettled) current.current = goals.map((value) => ({ value, velocity: 0 }))
      setValues(current.current.map(({ value }) => value))
      if (!isSettled) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [key])

  return values
}
