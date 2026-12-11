import { type Distinction, clusters } from './vocabulary.ts'

// The language layer only sees what the person has put into words or marked.
// Geometry, colors and timestamps never participate in choosing words.
export type Experience = {
	note: string
	answers: { question: string; text: string }[]
	sensations: {
		region: string
		name?: string
		words?: string[]
		visual?: string
		qualities: string[]
		intensity: number | null
		detail: string
	}[]
	words: string[]
	reflection: string
	draft: string
}

type Sensation = Experience['sensations'][number]

// With no explicit cues, offer one word from each family before returning
// to its neighbors. Uneven family sizes should never hide later entries.
const families = clusters.map(({ entries }) => entries)
const catalogue = Array.from(
	{ length: Math.max(...families.map((group) => group.length)) },
	(_, index) => families.map((group) => group[index]).filter(Boolean)
).flat()
const lower = (s: string) => s.trim().toLowerCase()
const byWord = new Map(catalogue.map((entry) => [lower(entry.word), entry]))

// Browsing the glossary is deliberately broader than automatic matching.
// “I moved the content to a safe place” supplies no emotional labels. Only
// the following adjectives can be used as fragments without a direct cue.
const fragments = new Set(
	`relieved uneasy anxious wary nervous worried apprehensive afraid panicked terrified
unsure conflicted ambivalent hesitant reluctant excited hopeful curious eager optimistic
sad lonely wistful homesick nostalgic heartbroken frustrated angry resentful irritated exasperated indignant furious
grateful vulnerable affectionate compassionate smitten indifferent bored listless weary
disappointed envious jealous joyful proud playful happy amused delighted satisfied elated triumphant
embarrassed guilty ashamed awkward humiliated regretful remorseful surprised startled amazed awestruck confused puzzled
overwhelmed stressed restless agitated overstimulated helpless discouraged confident courageous energized
uncomfortable distrustful disillusioned disgusted repulsed contemptuous cynical`.split(
		/\s+/
	)
)

function mentions(text: string) {
	const matches = new Set<string>()
	for (const sentence of lower(text).split(/[.!?\n]+/)) {
		if (/["“”]/.test(sentence)) continue
		const direct = /^i(?: feel| felt| am|['’]m) (.+)$/.exec(sentence.trim())
		if (direct && byWord.has(direct[1])) {
			matches.add(direct[1])
			continue
		}
		const tokens = sentence
			.replace(
				/\b(?:not|never|isn['’]t|don['’]t feel)\s+(?:(?:really|very|that|so)\s+)?\p{L}+/gu,
				''
			)
			.split(/[^\p{L}]+/u)
		for (const token of tokens) if (fragments.has(token)) matches.add(token)
	}
	return [...matches]
}

function notesOf(input: Experience) {
	return [input.note, ...input.answers.map((a) => a.text), input.reflection]
		.map((text) => text.trim())
		.filter(Boolean)
}

function writing(input: Experience) {
	return [...notesOf(input), input.draft.trim()].filter(Boolean)
}

export function distinctions(input: Experience): Distinction[] {
	// Prioritize explicit choices, then names, then literal mentions.
	const tokens = new Set([
		...input.words.map(lower),
		...input.sensations.flatMap(({ name }) => {
			if (!name) return []
			return byWord.has(lower(name)) ? [lower(name)] : mentions(name)
		}),
		...writing(input).flatMap(mentions),
	])
	const matched: Distinction[] = []
	for (const word of tokens) {
		const entry = byWord.get(word)
		if (entry) matched.push(entry)
	}
	const nearby = families
		.filter((group) => group.some((entry) => matched.includes(entry)))
		.flat()
	return [...new Set([...matched, ...nearby, ...catalogue])]
}

function place(s: Sensation) {
	return s.region === 'Unplaced' ? '' : lower(s.region)
}

// Match ways of speaking, never infer a cause, motive or feeling. Put newer
// answers first so a follow-up can shift attention away from the initial note.
function promptsFor(text: string): string[] {
	const prompts = []
	const [one, two] = mentions(text)
	if (two) {
		prompts.push(
			`What’s the difference between “${one}” and “${two}” for you here?`
		)
	} else if (one && lower(text) === one) {
		prompts.push(`What does “${one}” mean to you here?`)
	}
	if (
		/\b(?:part of me|torn|both|conflicted|mixed|at the same time|but i|and yet)\b/.test(
			text
		) ||
		(text.includes('i wanted ') && text.includes('i wish '))
	) {
		prompts.push('What stands out if you let each part have a say?')
	}
	if (
		/\b(?:maybe|perhaps|could be|might be|i (?:don’t|don't|do not) know|not sure|unsure|unclear|nothing|can’t tell|can't tell)\b/.test(
			text
		)
	) {
		prompts.push('What feels clear enough to say, even if the rest stays open?')
	}
	if (/\b(?:should|supposed to|ought to)\b/.test(text)) {
		prompts.push(
			'What do you notice if you set expectations aside for a moment?'
		)
	}
	if (/\b(?:still|now|before|after|changed|used to|again)\b/.test(text)) {
		prompts.push('What’s different now, and what has stayed the same?')
	}
	if (/\b(?:want|wish|need|hope|miss|wanted|hoped|expected)\b/.test(text)) {
		prompts.push('What matters to you about that?')
	}
	if (
		/\b(?:said|told|asked|call|conversation|texted|message|reply)\b/.test(text)
	) {
		prompts.push('Is there a moment connected to this that stays with you?')
	}
	return prompts
}

export function questions(input: Experience): string[] {
	const texts = writing(input)
	if (
		texts.some((text) =>
			/\b(?:no (?:more )?questions|stop asking|(?:don’t|don't|do not)\b[^.?!]*?\bask me|(?:don’t|don't|do not) want (?:any )?(?:questions|to answer))\b/i.test(
				text
			)
		)
	)
		return []

	const prompts: string[] = []
	const [first, second] = input.words.map(lower)
	const [a, b] = input.sensations
	const location = a && place(a)
	const name = a?.name?.trim()
	const context = [
		...new Set(texts.reverse().flatMap((t) => promptsFor(lower(t)))),
	]
	if (first && second) {
		prompts.push(
			`How do “${first}” and “${second}” sit alongside each other for you?`
		)
	}
	if (a && b) {
		const pair =
			location && place(b) && location !== place(b)
				? `your ${location} and your ${place(b)}`
				: 'these feelings'
		prompts.push(`What do you notice when you compare ${pair}?`)
	}
	if (name && name.length <= 40 && lower(name) !== first) {
		prompts.push(`What does “${name}” mean to you here?`)
	}
	if (first && location && (!a.words || a.words.map(lower).includes(first))) {
		prompts.push(
			`How, if at all, does “${first}” fit what you notice in your ${location}?`
		)
	}
	if (context.length) prompts.push(context[0])
	if (a?.visual && !name && !first) {
		prompts.push('What about the way it looks feels close to your experience?')
	}
	if (first) {
		prompts.push(
			`What does “${first}” mean to you here?`,
			`What, if anything, does “${first}” leave out?`
		)
	}
	if (a) {
		const where = location ? ` in your ${location}` : ''
		const quality = a.qualities[0]
		if (quality) {
			prompts.push(
				`How does that ${lower(quality)} feeling${where} change, if at all?`
			)
		} else if (a.intensity != null) {
			prompts.push(
				`How would you describe that ${a.intensity} out of 10${where} without a number?`
			)
		} else {
			prompts.push(
				where
					? `How would you describe the sensation${where}?`
					: 'How would you describe this feeling?'
			)
		}
		prompts.push(`What else, if anything, do you notice${where}?`)
	}
	prompts.push(...context.slice(1))
	if (texts.length) {
		prompts.push(
			'Which part of what you wrote feels closest to the experience?',
			'Is there a detail your words haven’t quite caught?'
		)
	}
	prompts.push(
		'What has your attention right now?',
		'What was happening just before you noticed this?',
		'Is there a thought that goes with this?',
		'What would you like someone to understand about this?',
		'What, if anything, would you like to make space for?'
	)
	const answered = new Set(input.answers.map((a) => a.question))
	return [...new Set(prompts)].filter((q) => !answered.has(q))
}

const qualities: Record<string, string> = {
	tight: 'tightness',
	heavy: 'heaviness',
	warm: 'warmth',
	cold: 'cold',
	tingling: 'tingling',
	light: 'lightness',
	fluttering: 'fluttering',
	numb: 'numbness',
}

const join = new Intl.ListFormat('en', { type: 'conjunction' })
const quote = (text: string) => `“${text}”`
const sentence = (text: string) =>
	/[.!?…]["”’)]?$/u.test(text) ? text : `${text}.`

function bodyPhrase(s: Sensation) {
	if (!place(s) && !s.qualities.length && s.intensity == null) return ''
	const what = join.format(
		s.qualities.map((q) => qualities[lower(q)] ?? lower(q))
	)
	const where = place(s) ? ` in my ${place(s)}` : ''
	const intensity = s.intensity == null ? '' : ` (${s.intensity}/10)`
	return `${what || 'a sensation'}${where}${intensity}`
}

function wordPhrase(words: string[]) {
	const names = join.format(words.map(lower))
	return words.length === 2 ? `both ${names}` : names
}

// Only complete short, explicit fragments. The vocabulary and these small
// patterns use our own terms. No user text becomes part of a regular expression.
const terms = [...fragments].join('|')
const pair = new RegExp(
	`^(?:${terms}),? (?:and|but) (?:a little |also |a bit |very |really )?(?:${terms})(?: (?:to|that|about|for|with|when|because|at|after|before|over) .+)?[.!]?$`,
	'i'
)
const bodyFragment =
	/^((?:warm |cold |light |heavy |tight )?(flutter|knot|ache|lump|pressure|tightness|heat|warmth|tingling|heaviness|numbness)) (?:in|on|around|across) my\b/i

function completeFragment(line: string) {
	const text = line.trim()
	if (text.endsWith('?')) return text
	const initial = text.charAt(0).toLowerCase() + text.slice(1)
	if (fragments.has(lower(text.replace(/\.$/, '')))) {
		return sentence(`I might be feeling ${lower(text)}`)
	}
	const list = text.replace(/\.$/, '').split(',').map(lower)
	if (list.length > 1 && list.every((term) => fragments.has(term))) {
		return `I might be feeling ${wordPhrase(list)}.`
	}
	if (pair.test(text)) return sentence(`I feel ${initial}`)
	const body = bodyFragment.exec(text)
	if (body) {
		const article = ['flutter', 'knot', 'ache', 'lump'].includes(lower(body[2]))
			? /^a/i.test(text)
				? 'an '
				: 'a '
			: ''
		return sentence(`I notice ${article}${initial}`)
	}
	return sentence(text)
}

function rephrase(text: string) {
	// Preserve uncertainty, negation and other people's speech. Split only
	// an explicit, simple contrast between two first-person statements.
	const contrast =
		/^(I (?:want|feel|miss|love|need) [^,.!?“”"]+),? but (I [^.!?“”"]+)\.?$/i.exec(
			text
		)
	if (contrast && !/\b(if|whether|unless)\b/i.test(text)) {
		return `${contrast[1]}. At the same time, ${contrast[2]}.`
	}
	const shift =
		/^(I (?:wanted|thought|hoped|felt) [^.!?“”"]+)\. Now ([^.!?“”"]+)\.?$/.exec(
			text
		)
	if (shift) return `${shift[1]}, and now ${shift[2]}.`
	if (/["“”]/.test(text)) return sentence(text)
	return text
		.split(/(?<=[.!?])\s+/)
		.map(completeFragment)
		.join(' ')
}

export function drafts(input: Experience): string[] {
	// The editable draft is never fed back into its own suggestions. Preserve
	// each source even when there is no safe grammatical change to offer.
	const { sensations, words } = input
	const notes = notesOf(input)
	const narrative = [...new Set(notes.map(rephrase))].join(' ')
	const linked = new Set(sensations.flatMap((s) => s.words ?? []))
	const body = sensations
		.flatMap((s) => {
			const phrase = bodyPhrase(s)
			const detail = s.detail.trim()
			return [
				phrase ? `I notice ${phrase}.` : '',
				detail ? sentence(detail) : '',
				s.words?.length ? `I might be feeling ${wordPhrase(s.words)}.` : '',
			]
		})
		.filter(Boolean)
		.join(' ')
	const other = words.filter((word) => !linked.has(word))
	const feelings = other.length
		? `I might be feeling ${wordPhrase(other)}.`
		: ''
	const full = [...new Set([narrative, body, feelings])]
		.filter(Boolean)
		.join(' ')
	const pictured = sensations
		.filter((s) => s.visual)
		.map((s) => {
			const where = place(s) ? ` in my ${place(s)}` : ''
			const which = s.name?.trim()
				? `“${s.name.trim()}”`
				: `the feeling${where}`
			const visual = s.visual ?? ''
			if (visual.endsWith('shape I drew'))
				return `I picture ${which} as the ${visual}.`
			const article = /\b(orb|wave|bloom|spike|ring)$/.test(visual)
				? /^[aeiou]/.test(visual)
					? 'an '
					: 'a '
				: ''
			return `I picture ${which} as ${article}${visual}.`
		})
		.join(' ')
	const options = [full, pictured].filter(Boolean)
	const physical = sensations.map(bodyPhrase).filter(Boolean)
	if (physical.length) options.push(`I can feel ${join.format(physical)}.`)
	if (words.length)
		options.push(
			`I think ${join.format(words.map((w) => quote(lower(w))))} might fit.`
		)
	if (narrative) options.push(narrative, notes.map(sentence).join(' '))
	return [...new Set(options)].slice(0, 3)
}
