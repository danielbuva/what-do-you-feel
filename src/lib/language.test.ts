import { describe, expect, test } from 'vitest'
import { type Experience, distinctions, drafts, questions } from './language'
import { clusters } from './vocabulary'

function session(data: Partial<Experience> = {}): Experience {
	return {
		note: '',
		answers: [],
		sensations: [],
		words: [],
		reflection: '',
		draft: '',
		...data,
	}
}

const chest = {
	region: 'Chest',
	qualities: ['Tight', 'Warm'],
	intensity: 7,
	detail: 'It comes in waves',
}
const hand = {
	region: 'Left hand',
	qualities: ['Tingling'],
	intensity: null,
	detail: '',
}

describe('Vocabulary', () => {
	test('All entries have unique labels, short glosses and a place in the browser', () => {
		const entries = clusters.flatMap(({ entries }) => entries)
		expect(entries.length).toBeGreaterThanOrEqual(130)
		expect(new Set(clusters.map(({ title }) => title)).size).toBe(
			clusters.length
		)
		for (const { title, entries } of clusters) {
			expect(title.trim()).not.toBe('')
			expect(entries.length).toBeGreaterThan(0)
			expect(entries.length).toBeLessThanOrEqual(12)
		}
		expect(
			new Set(entries.map(({ word }) => word.trim().toLowerCase())).size
		).toBe(entries.length)
		expect(new Set(distinctions(session()))).toEqual(new Set(entries))
		for (const { word, meaning } of entries) {
			expect(word.trim()).not.toBe('')
			expect(meaning.trim()).not.toBe('')
			expect(meaning.length).toBeLessThanOrEqual(72)
			expect(distinctions(session({ words: [word] }))[0].word).toBe(word)
		}
	})

	test('Everyday uses, quotes and denials do not promote ambiguous terms', () => {
		const baseline = distinctions(session())
		for (const note of [
			'I moved the content to a safe place.',
			'Free and connected.',
			'“Happy and proud,” she said.',
			'I don’t feel very anxious.',
		]) {
			const e = session({ note })
			expect(distinctions(e)).toEqual(baseline)
			expect(drafts(e)).toEqual([note])
		}
	})

	test('An explicit choice outranks a name or a mention, including a mixed feeling', () => {
		const e = session({
			words: ['Bittersweet'],
			sensations: [{ ...hand, name: 'At ease' }],
			note: 'I feel cautiously hopeful.',
		})
		expect(
			distinctions(e)
				.slice(0, 3)
				.map(({ word }) => word)
		).toEqual(['Bittersweet', 'At ease', 'Cautiously hopeful'])
	})
})

describe('Discovery', () => {
	test('An empty session works without a word, a mark or a story', () => {
		expect(questions(session())[0]).toBe('What has your attention right now?')
		expect(drafts(session())).toEqual([])
		const options = distinctions(session())
		expect(new Set(options.map((item) => item.word)).size).toBe(options.length)
		expect(options.length).toBeGreaterThan(12)
	})

	test('A physical sensation is never treated as evidence of an emotion', () => {
		const e = session({ sensations: [chest] })
		expect(distinctions(e)).toEqual(distinctions(session()))
		expect(questions(e)[0]).toContain('tight feeling in your chest')
		expect(drafts(e)[0]).toBe(
			'I notice tightness and warmth in my chest (7/10). It comes in waves.'
		)
	})

	test('Two marks invite comparison and keep different intensities and qualities', () => {
		const e = session({ sensations: [chest, hand] })
		expect(questions(e)[0]).toContain('compare your chest and your left hand')
		expect(drafts(e)[0]).toContain('tingling in my left hand.')
		expect(drafts(e)[0]).toContain('warmth in my chest (7/10)')
		expect(drafts(e)[1]).toContain('and tingling in my left hand')
	})

	test('Unplaced orbs never gain a location or a default intensity in prose', () => {
		const e = session({ sensations: [{ ...hand, region: 'Unplaced' }] })
		expect(drafts(e)[0]).toBe('I notice tingling.')
		expect(questions(e).join(' ')).not.toMatch(/unplaced/i)
	})

	test('A named shape can stand on its own without a bodily sensation', () => {
		const detail = 'I call it “low tide”.'
		const e = session({
			sensations: [
				{
					region: 'Unplaced',
					name: 'low tide',
					qualities: [],
					intensity: null,
					detail,
				},
			],
		})
		expect(drafts(e)).toEqual([detail])
		expect(questions(e)[0]).toContain('“low tide”')
		expect(questions(e).join(' ')).not.toContain('sensation')
	})

	test('An explicit number is available as a starting point without claiming what it means', () => {
		const e = session({
			sensations: [{ ...hand, intensity: 9, qualities: [] }],
		})
		expect(questions(e)[0]).toContain('9 out of 10')
		expect(drafts(e)[0]).toBe('I notice a sensation in my left hand (9/10).')
	})

	test('A chosen word invites personal meaning and nearby distinctions', () => {
		const e = session({ words: ['Wistful'] })
		expect(questions(e)[0]).toContain('“wistful”')
		expect(
			distinctions(e)
				.slice(0, 3)
				.map(({ word }) => word)
		).toEqual(['Wistful', 'Sad', 'Lonely'])
		expect(drafts(e)[0]).toBe('I might be feeling wistful.')
	})

	test('A chosen word and mark do not have to be related', () => {
		const e = session({ words: ['Hopeful'], sensations: [chest] })
		expect(questions(e)[0]).toBe(
			'How, if at all, does “hopeful” fit what you notice in your chest?'
		)
	})

	test('A new answer changes the question without repeating an answered prompt', () => {
		const e = session({ note: 'I should be thrilled about this.' })
		const question = questions(e)[0]
		expect(question).toContain('expectations')
		e.answers.push({ question, text: 'Part of me wants to stay.' })
		expect(questions(e)[0]).toContain('each part')
		expect(questions(e)).not.toContain(question)
		const queue = questions(e)
		expect(new Set(queue).size).toBe(queue.length)
		e.answers.push(...queue.map((q) => ({ question: q, text: 'No.' })))
		expect(questions(e)).toEqual([])
	})

	test('A previous draft can guide discovery without being appended to itself', () => {
		const e = session({ draft: 'I felt uneasy before the call.' })
		expect(questions(e)[0]).toContain('different now')
		expect(distinctions(e)[0].word).toBe('Uneasy')
		expect(drafts(e)).toEqual([])
	})

	test('When someone asks to stop, no further prompts are offered', () => {
		expect(
			questions(
				session({
					note: "Nothing comes to mind. Please don't try to figure it out or ask me anything.",
				})
			)
		).toEqual([])
		expect(
			questions(
				session({
					answers: [
						{
							question: 'What has your attention right now?',
							text: 'No more questions.',
						},
					],
				})
			)
		).toEqual([])
	})
})

describe('Articulation', () => {
	test('A rough pair of words can become a tentative first-person sentence', () => {
		const e = session({ note: 'Wary, hopeful' })
		expect(drafts(e)).toEqual([
			'I might be feeling both wary and hopeful.',
			'Wary, hopeful.',
		])
	})

	test('A caregiver can mention relief and loss without being assigned grief or guilt', () => {
		const note =
			"Part of me's relieved the caregiving is over. I still reach for my phone to call Dad."
		const e = session({ note })
		expect(drafts(e)[0]).toBe(note)
		expect(questions(e)[0]).toContain('each part')
		expect(questions(e).join(' ')).not.toMatch(/grief|guilt|death/i)
	})

	test('An ambiguous bodily change keeps a possible non-emotional explanation', () => {
		const e = session({
			note: 'Warm flutter in my stomach after the call. Could be the coffee.',
		})
		expect(drafts(e)[0]).toBe(
			'I notice a warm flutter in my stomach after the call. Could be the coffee.'
		)
		expect(questions(e)[0]).toContain('stays open')
	})

	test('An explicit denial and uncertain alternative survive together', () => {
		const note =
			"I'm not angry. Disappointed, maybe. I thought we'd do it together."
		const e = session({ note })
		expect(drafts(e)[0]).toBe(note)
		expect(distinctions(e)[0].word).toBe('Disappointed')
		expect(questions(e).join(' ')).not.toContain('angry')
	})

	test('A move can feel exciting and sad in the same sentence', () => {
		const e = session({
			note: 'I got the keys! Excited and a little sad to leave my roommates.',
		})
		expect(drafts(e)[0]).toBe(
			'I got the keys! I feel excited and a little sad to leave my roommates.'
		)
		expect(questions(e)[0]).toContain('“excited” and “sad”')
	})

	test('A simple conflict has an alternative that leaves both wishes intact', () => {
		const note = 'I want to go, but I want them to ask me to stay.'
		expect(drafts(session({ note }))).toEqual([
			'I want to go. At the same time, I want them to ask me to stay.',
			note,
		])
	})

	test('A changing sensation keeps both time points', () => {
		const note =
			"My jaw was tight. It's softer now. The knot in my belly is still there."
		const e = session({ note })
		expect(drafts(e)[0]).toBe(note)
		expect(questions(e)[0]).toContain('stayed the same')
	})

	test('Quoted speech, fragments describing others and questions stay intact', () => {
		for (const note of [
			'“Sad and angry,” she said.',
			'Sad and angry children on the bus.',
			'Relieved and sad?',
			'I wonder if I want this but I can’t tell.',
			"Me da pena pedir ayuda. I don't know how to say it in English.",
		]) {
			expect(drafts(session({ note }))[0]).toBe(note)
		}
	})

	test('A combined option preserves every source and leaves an authored version alone', () => {
		const e = session({
			note: 'I heard back today.',
			words: ['Proud', 'Uneasy'],
			sensations: [chest],
			answers: [
				{
					question: 'What matters to you about that?',
					text: 'I wanted my sister to be here.',
				},
			],
			reflection: 'Maybe I’ll call her.',
			draft: 'My own wording.',
		})
		const original = structuredClone(e)
		const options = drafts(e)
		for (const part of [
			e.note,
			e.answers[0].text,
			e.reflection,
			'tightness and warmth',
			'both proud and uneasy',
		]) {
			expect(options[0]).toContain(part)
		}
		expect(options.join(' ')).not.toContain(e.draft)
		expect(new Set(options).size).toBe(options.length)
		expect(questions(e)[0]).toContain('“proud” and “uneasy”')
		expect(e).toEqual(original)
	})
})
