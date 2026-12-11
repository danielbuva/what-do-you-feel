import { ChevronLeft, ChevronRight } from 'lucide-react'
import { type PointerEvent, useState } from 'react'
import type { Feeling } from '../lib/session'
import { type Distinction, clusters } from '../lib/vocabulary'

type WordsProps = { feeling: Feeling; chooseWord: (word: string) => void }
export function Vocabulary({
	feeling,
	chooseWord,
	entries,
	done,
}: WordsProps & { entries: Distinction[]; done: () => void }) {
	const [term, setTerm] = useState('')
	const results = entries.filter((e) =>
		`${e.word} ${e.meaning}`.toLowerCase().includes(term.trim().toLowerCase())
	)
	return (
		<>
			<h2>Find a name</h2>
			<input
				value={term}
				placeholder="Search words or meanings"
				aria-label="Search words or meanings"
				onChange={(e) => setTerm(e.target.value)}
			/>
			<div className="word-list">
				{results.map(({ word, meaning }) => (
					<button
						key={word}
						type="button"
						aria-pressed={feeling.words.includes(word)}
						onClick={() => chooseWord(word)}
					>
						<strong>{word}</strong> {meaning}
					</button>
				))}
				{!results.length && (
					<p>No matches. You can always use your own name.</p>
				)}
			</div>
			<button type="button" className="primary" onClick={done}>
				Back to my feeling
			</button>
		</>
	)
}

const positions = [
	[50, 7],
	[78, 18],
	[84, 41],
	[82, 65],
	[68, 86],
	[32, 86],
	[18, 65],
	[16, 41],
	[22, 18],
]

// The buttons remain in normal focus order. Nearer means the person picked
// the word. Position never implies a score or predicted emotion.
export function WordOrbit({ feeling, chooseWord }: WordsProps) {
	const [index, setIndex] = useState(() =>
		Math.max(
			0,
			clusters.findIndex((c) =>
				c.entries.some((e) => e.word === feeling.words.at(-1))
			)
		)
	)
	const [hint, setHint] = useState('')
	const { title, entries } = clusters[index]
	const [drag, setDrag] = useState<{
		word: string
		x: number
		y: number
		dx: number
		dy: number
	} | null>(null)
	function step(n: number) {
		setHint('')
		setIndex((index + n + clusters.length) % clusters.length)
	}
	function move(e: PointerEvent<HTMLButtonElement>) {
		if (!drag) return
		setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y })
	}
	function release(e: PointerEvent<HTMLButtonElement>) {
		if (drag && Math.hypot(drag.dx, drag.dy) > 6) {
			const rect = e.currentTarget.parentElement?.getBoundingClientRect()
			if (
				rect &&
				Math.hypot(
					e.clientX - rect.x - rect.width / 2,
					e.clientY - rect.y - rect.height / 2
				) <
					rect.width * 0.26
			)
				chooseWord(drag.word)
		} else if (drag) chooseWord(drag.word)
		setDrag(null)
	}
	return (
		<>
			<div className="word-orbit" key={title}>
				{entries.map(({ word, meaning }, i) => {
					const selected = feeling.words.includes(word)
					const moving = drag?.word === word
					const [x, y] = positions[i]
					return (
						<button
							key={word}
							type="button"
							aria-pressed={selected}
							title={meaning}
							style={{
								left: `${selected ? 50 + (x - 50) * 0.84 : x}%`,
								top: `${selected ? 50 + (y - 50) * 0.84 : y}%`,
								translate: moving ? `${drag.dx}px ${drag.dy}px` : undefined,
								zIndex: moving ? 2 : 1,
							}}
							onPointerDown={(e) => {
								if (e.button !== 0) return
								e.currentTarget.setPointerCapture(e.pointerId)
								setDrag({ word, x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
							}}
							onPointerMove={move}
							onPointerUp={release}
							onPointerCancel={() => setDrag(null)}
							onClick={(e) => {
								if (!e.detail) chooseWord(word)
							}}
							onPointerEnter={() => setHint(meaning)}
							onPointerLeave={() => setHint('')}
							onFocus={() => setHint(meaning)}
							onBlur={() => setHint('')}
						>
							{word}
						</button>
					)
				})}
				<p>{hint || feeling.name}</p>
			</div>
			<div className="families">
				<button
					type="button"
					aria-label="Previous word family"
					onClick={() => step(-1)}
				>
					<ChevronLeft />
				</button>
				<select
					aria-label="Word family"
					value={index}
					onChange={(e) => step(Number(e.target.value) - index)}
				>
					{clusters.map((c, i) => (
						<option key={c.title} value={i}>
							{c.title}
						</option>
					))}
				</select>
				<button
					type="button"
					aria-label="Next word family"
					onClick={() => step(1)}
				>
					<ChevronRight />
				</button>
			</div>
		</>
	)
}
