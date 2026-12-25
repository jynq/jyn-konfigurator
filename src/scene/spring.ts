export type Spring = { value: number; velocity: number }

const STIFFNESS = 210
const DAMPING = 19
const MAX_STEP_SECONDS = 1 / 60
const REST_DISTANCE = 0.001

export const settledAt = (value: number): Spring => ({ value, velocity: 0 })

export const isSettled = ({ value, velocity }: Spring, target: number) => value === target && velocity === 0

export function advanceSpring(spring: Spring, target: number, elapsedSeconds: number): Spring {
  let { value, velocity } = spring
  for (let remaining = elapsedSeconds; remaining > 0; remaining -= MAX_STEP_SECONDS) {
    const seconds = Math.min(MAX_STEP_SECONDS, remaining)
    velocity += ((target - value) * STIFFNESS - velocity * DAMPING) * seconds
    value += velocity * seconds
  }
  const isResting = Math.abs(value - target) < REST_DISTANCE && Math.abs(velocity) < REST_DISTANCE * 10
  return isResting ? settledAt(target) : { value, velocity }
}
