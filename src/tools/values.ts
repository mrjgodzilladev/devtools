export function color(input: string) {
  const value = input.trim()
  let channels: number[]
  const hex = value.match(/^#([a-f\d]{3}|[a-f\d]{6})$/i)
  const rgb = value.match(
    /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i,
  )
  const hsl = value.match(
    /^hsl\(\s*(-?\d{1,8}(?:\.\d{1,6})?)\s*,\s*(\d{1,3}(?:\.\d{1,6})?)%\s*,\s*(\d{1,3}(?:\.\d{1,6})?)%\s*\)$/i,
  )
  if (hex) {
    const expanded = hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1]
    channels = [0, 2, 4].map((index) =>
      parseInt(expanded.slice(index, index + 2), 16),
    )
  } else if (rgb) {
    channels = rgb.slice(1).map(Number)
    if (channels.some((channel) => channel > 255)) throw new Error('color')
  } else if (hsl) {
    const [h, s, l] = hsl.slice(1).map(Number)
    if (s > 100 || l > 100) throw new Error('color')
    const light = l / 100
    const a = (s / 100) * Math.min(light, 1 - light)
    channels = [0, 8, 4].map((n) => {
      const k = (n + (((h % 360) + 360) % 360) / 30) % 12
      return Math.round(
        255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
      )
    })
  } else throw new Error('color')
  const [r, g, b] = channels.map((channel) => channel / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const spread = max - min
  const light = (min + max) / 2
  const saturation = spread ? spread / (1 - Math.abs(2 * light - 1)) : 0
  let hue = 0
  if (spread) {
    hue =
      max === r
        ? (g - b) / spread
        : max === g
          ? (b - r) / spread + 2
          : (r - g) / spread + 4
    hue = (hue * 60 + 360) % 360
  }
  return {
    HEX:
      '#' +
      channels.map((channel) => channel.toString(16).padStart(2, '0')).join(''),
    RGB: 'rgb(' + channels.join(', ') + ')',
    HSL: `hsl(${+hue.toFixed(2) % 360}, ${+(saturation * 100).toFixed(2)}%, ${+(light * 100).toFixed(2)}%)`,
  }
}

export function timestamp(
  input: string,
  fromDate: boolean,
  milliseconds: boolean,
  utc: boolean,
) {
  let date: Date
  if (fromDate) {
    const match = input.match(
      /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?$/,
    )
    if (!match) throw new Error('date')
    const [year, month, day, hours, minutes, seconds, ms] = match
      .slice(1)
      .map((part, index) =>
        Number(index === 6 ? (part ?? '').padEnd(3, '0') : (part ?? 0)),
      )
    date = new Date(0)
    if (utc) {
      date.setUTCFullYear(year, month - 1, day)
      date.setUTCHours(hours, minutes, seconds, ms)
    } else {
      date.setFullYear(year, month - 1, day)
      date.setHours(hours, minutes, seconds, ms)
    }
    const fields = utc
      ? [
          date.getUTCFullYear(),
          date.getUTCMonth(),
          date.getUTCDate(),
          date.getUTCHours(),
          date.getUTCMinutes(),
          date.getUTCSeconds(),
        ]
      : [
          date.getFullYear(),
          date.getMonth(),
          date.getDate(),
          date.getHours(),
          date.getMinutes(),
          date.getSeconds(),
        ]
    if (
      year < 1 ||
      fields.some(
        (value, index) =>
          value !== [year, month - 1, day, hours, minutes, seconds][index],
      )
    )
      throw new Error('date')
  } else {
    const clean = input.trim()
    if (
      !/^[+-]?\d{1,16}(?:\.\d{1,3})?$/.test(clean) ||
      (milliseconds && clean.includes('.'))
    )
      throw new Error('date')
    const [whole, fraction = ''] = clean.replace(/^[+-]/, '').split('.')
    const absolute = milliseconds
      ? Number(whole)
      : Number(whole) * 1000 + Number(fraction.padEnd(3, '0'))
    date = new Date(clean.startsWith('-') ? -absolute : absolute)
  }
  if (!Number.isFinite(date.getTime())) throw new Error('date')
  return date
}
