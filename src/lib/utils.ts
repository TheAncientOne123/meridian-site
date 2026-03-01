export function attrModifier(value: number): number {
  if (value <= 3) return -2
  if (value <= 6) return -1
  if (value <= 14) return 0
  if (value <= 17) return 1
  return 2
}
