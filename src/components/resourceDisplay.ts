// Round labels only. The bars and gameplay keep the original resource values.
export function resourceValue(value: number) {
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.floor(value)) : 0
}

export function resourceText(current: number, max: number, separator = ' / ') {
  const limit = resourceValue(max)
  return Math.min(resourceValue(current), limit) + separator + limit
}

export function resourceRatio(current: number, max: number) {
  return Number.isFinite(current) && Number.isFinite(max) && max > 0
    ? Math.min(1, Math.max(0, current / max)) : 0
}

// Size for two full values, so spending a point never changes the font size.
export function resourceFontScale(max: number, columns: number, separator = ' / ') {
  return Math.min(1, columns / resourceText(max, max, separator).length)
}
