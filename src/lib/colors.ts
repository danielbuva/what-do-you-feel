export const finishes = ['Vivid', 'Soft', 'Deep', 'Muted'] as const
export type Finish = (typeof finishes)[number]
export const fallbackColor = '#b3a1ff'

// HSL bicone. Each longitude is one family, each latitude one tint or shade.
// The two poles are neutral, and midtones span the full hue circle.
export function swatch(hue: number, y: number, finish: Finish): string {
	const saturation = { Vivid: 0.9, Soft: 0.72, Deep: 0.88, Muted: 0.23 }[finish]
	const mid = { Vivid: 0.535, Soft: 0.8, Deep: 0.34, Muted: 0.55 }[finish]
	const l = mid + y * (y > 0 ? 1 - mid : mid)
	const chroma = saturation * Math.min(l, 1 - l)
	const byte = (n: number) => {
		const k = (n + hue / 30) % 12
		return Math.round(
			255 * (l - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
		)
			.toString(16)
			.padStart(2, '0')
	}
	return `#${byte(0)}${byte(8)}${byte(4)}`
}

export function describe(color: string) {
	const [r, g, b] = [1, 3, 5].map(
		(i) => Number.parseInt(color.slice(i, i + 2), 16) / 255
	)
	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	const d = max - min
	const light = (max + min) / 2
	if (d < 0.045)
		return light < 0.1
			? 'Black'
			: light > 0.92
				? 'White'
				: light < 0.4
					? 'Charcoal'
					: light > 0.7
						? 'Light gray'
						: 'Gray'
	const hue =
		(((max === r
			? (g - b) / d
			: max === g
				? (b - r) / d + 2
				: (r - g) / d + 4) +
			6) *
			60) %
		360
	const name = [
		'red',
		'orange',
		'gold',
		'yellow',
		'lime',
		'green',
		'mint',
		'teal',
		'cyan',
		'sky blue',
		'blue',
		'indigo',
		'violet',
		'purple',
		'magenta',
		'pink',
		'rose',
		'red',
	][
		[
			12, 38, 52, 67, 94, 141, 165, 178, 195, 215, 234, 257, 277, 295, 318, 339,
			350, 361,
		].findIndex((v) => hue < v)
	]
	const tone =
		light < 0.36 ? 'Deep ' : light > 0.73 ? 'Light ' : d < 0.38 ? 'Muted ' : ''
	return tone ? tone + name : name.charAt(0).toUpperCase() + name.slice(1)
}
