import { expect, test } from 'vitest'
import { finishes, swatch } from './colors'
import { drafts, questions } from './language'
import { add, current, edit, experience, initial, remove } from './session'
import { regions } from './three/body'

test('a name-first session keeps a private shape, color, body point and signed depth for each feeling', () => {
	let s = edit(initial(), { name: 'A low hum' })
	s = edit(s, {
		form: 'Ring',
		color: '#1a20b0',
		position: regions.Chest,
		region: 'Chest',
		depth: -5,
	})
	const first = current(s)
	s = { ...s, earlier: s.feelings }
	s = edit(add(s), {
		form: 'Draw',
		outline: [
			[1, 2],
			[3, 4],
			[5, 6],
		],
		region: 'Belly',
		position: regions.Belly,
		depth: 7,
		words: ['Relieved'],
	})
	expect(s.feelings).toHaveLength(2)
	expect(s.feelings[0]).toEqual(first)
	expect(current(s).outline).toHaveLength(3)
	const active = edit({ ...s, active: first.id }, { depth: 2 })
	expect(active.earlier?.[0].depth).toBe(-5)
	expect(current(active).depth).toBe(2)
	expect(questions(experience(active)).join(' ')).not.toContain(
		'“relieved” fit what you notice in your chest'
	)
	expect(drafts(experience(active))[0]).toContain(
		'in my belly. I might be feeling relieved.'
	)
	expect(drafts(experience(active))[1]).toContain(
		'“A low hum” as an indigo ring'
	)
	const remaining = remove(active, first.id)
	expect(current(remaining).region).toBe('Belly')
	expect(remaining.earlier).toBeNull()
	expect(remaining.feelings).toHaveLength(1)
})
test('visiting the loop or adding twice creates no empty feelings', () => {
	const s = initial()
	expect(add(s)).toEqual(s)
	expect(experience(s).sensations).toEqual([])
	expect(add(add(edit(s, { name: 'Untethered' }))).feelings).toHaveLength(1)
})
test('visual choices can guide a description without implying an emotion or a location', () => {
	const data = experience(edit(initial(), { color: '#ff0000', form: 'Orb' }))
	expect(questions(data)[0]).toContain('looks')
	expect(drafts(data)).toEqual(['I picture the feeling as a red orb.'])
	expect(data.words).toEqual([])
})
test('the palette spans every hue and both neutral poles', () => {
	for (const tone of finishes) {
		expect(swatch(0, -1, tone)).toBe('#000000')
		expect(swatch(0, 1, tone)).toBe('#ffffff')
		const colors = Array.from({ length: 36 }, (_, i) => swatch(i * 10, 0, tone))
		expect(new Set(colors).size).toBe(36)
		for (const color of colors) expect(color).toMatch(/^#[a-f0-9]{6}$/)
	}
})
