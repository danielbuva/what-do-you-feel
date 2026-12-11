import { describe } from './colors'
import type { Experience } from './language'

export const paths = ['Color', 'Shape', 'Body', 'Name'] as const
export const otherPaths = [
	'Discover',
	'Articulate',
	'Settle',
	'Reflect',
] as const
export type Mode = (typeof paths)[number] | (typeof otherPaths)[number]
export const forms = ['Orb', 'Bloom', 'Spike', 'Wave', 'Ring', 'Draw'] as const
export type Form = (typeof forms)[number]
export type Point = [number, number, number]
export const qualities = [
	'Tight',
	'Heavy',
	'Warm',
	'Cold',
	'Tingling',
	'Light',
	'Fluttering',
	'Numb',
]
export type Feeling = Experience['sensations'][number] & {
	id: number
	color: string | null
	form: Form | null
	thickness: number
	texture: number
	depth: number
	outline?: [number, number][]
	size: number
	position: Point | null
	name: string
	words: string[]
}
export const emptyFeeling = (id: number): Feeling => ({
	id,
	color: null,
	form: null,
	thickness: 5,
	texture: 0,
	depth: 0,
	size: 5,
	position: null,
	region: 'Unplaced',
	qualities: [],
	intensity: null,
	detail: '',
	name: '',
	words: [],
})
export function label(f: Feeling) {
	return (
		f.name.trim() ||
		f.words.join(' + ') ||
		(f.position ? f.region : `Feeling ${f.id}`)
	)
}

export type Session = Pick<
	Experience,
	'note' | 'answers' | 'reflection' | 'draft'
> & {
	feelings: Feeling[]
	active: number
	next: number
	earlier: Feeling[] | null
}
export function initial(): Session {
	return {
		note: '',
		answers: [],
		reflection: '',
		draft: '',
		feelings: [],
		active: 1,
		next: 2,
		earlier: null,
	}
}
export function current(s: Session) {
	return s.feelings.find((f) => f.id === s.active) ?? emptyFeeling(s.active)
}
export function edit(s: Session, patch: Partial<Feeling>): Session {
	const value = { ...current(s), ...patch }
	const feelings = s.feelings.some((f) => f.id === s.active)
		? s.feelings.map((f) => (f.id === s.active ? value : f))
		: [...s.feelings, value]
	return { ...s, feelings }
}
export function add(s: Session): Session {
	return s.feelings.some((f) => f.id === s.active)
		? { ...s, active: s.next, next: s.next + 1 }
		: s
}
export function remove(s: Session, id: number): Session {
	const feelings = s.feelings.filter((f) => f.id !== id)
	const active = s.active !== id ? s.active : (feelings[0]?.id ?? s.next)
	// Remove the old mark from the comparison as well.
	const earlier = s.earlier?.filter((f) => f.id !== id)
	return {
		...s,
		feelings,
		active,
		next: Math.max(s.next, active + 1),
		earlier: earlier?.length ? earlier : null,
	}
}
export function experience(s: Session): Experience {
	const { note, answers, reflection, draft } = s
	const list = [...s.feelings].sort(
		(a, b) => Number(b.id === s.active) - Number(a.id === s.active)
	)
	return {
		note,
		answers,
		reflection,
		draft,
		words: [...new Set(list.flatMap((f) => f.words))],
		sensations: list
			.filter(
				(f) =>
					f.position ||
					f.qualities.length ||
					f.intensity ||
					f.detail ||
					f.name ||
					f.form ||
					f.color ||
					f.words.length
			)
			.map((f) => ({
				name: f.name,
				words: f.words,
				visual: [
					f.color && describe(f.color).toLowerCase(),
					f.form === 'Draw' ? 'shape I drew' : f.form?.toLowerCase(),
				]
					.filter(Boolean)
					.join(' '),
				region: f.region,
				qualities: f.qualities,
				intensity: f.intensity,
				detail: [f.name.trim() && `I call it “${f.name.trim()}”.`, f.detail]
					.filter(Boolean)
					.join(' '),
			})),
	}
}
export function toggle(list: string[], word: string) {
	return list.includes(word) ? list.filter((w) => w !== word) : [...list, word]
}
