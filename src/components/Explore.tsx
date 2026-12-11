import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { type Experience, drafts, questions } from '../lib/language'

type Props = {
	mode: 'Discover' | 'Articulate' | 'Reflect'
	experience: Experience
	update: (patch: Partial<Experience>) => void
	go: (
		mode: 'Name' | 'Discover' | 'Articulate' | 'Body' | 'Reflect' | 'Settle'
	) => void
}

export default function Explore(props: Props) {
	switch (props.mode) {
		case 'Discover':
			return <Discover {...props} />
		case 'Articulate':
			return <Articulate {...props} />
		case 'Reflect':
			return <Reflection {...props} />
	}
}

function Story({ experience, update }: Props) {
	return (
		<details>
			<summary>
				{experience.note.trim()
					? 'Your story'
					: 'Start with a thought or story'}
			</summary>
			<textarea
				aria-label="Your story"
				rows={3}
				placeholder="A moment, an exchange, a thought…"
				value={experience.note}
				onChange={(e) => update({ note: e.target.value })}
			/>
		</details>
	)
}

function Discover(props: Props) {
	const { experience, update, go } = props
	const { answers } = experience
	// Pin a question as soon as typing begins. Its answer belongs to the
	// session immediately, even if the user leaves halfway through.
	const [editing, setEditing] = useState<string | null>(null)
	const [skipped, setSkipped] = useState<string[]>([])
	const field = useRef<HTMLTextAreaElement>(null)
	const available = questions(experience)
	const current =
		editing ?? available.find((q) => !skipped.includes(q)) ?? available[0]
	const response = answers.find((a) => a.question === current)
	const earlier = answers.filter((a) => a.question !== current)

	function answer(question: string, text: string) {
		const existing = answers.find((a) => a.question === question)
		const next = existing
			? answers.map((a) => (a === existing ? { question, text } : a))
			: [...answers, { question, text }]
		update({
			answers: next.filter((a) => a.question !== current || a.text.length > 0),
		})
	}

	function remove(question: string) {
		setSkipped([...skipped, question])
		update({ answers: answers.filter((a) => a.question !== question) })
	}

	function another() {
		const passed = [...skipped, current]
		setSkipped(available.some((q) => !passed.includes(q)) ? passed : [current])
		setEditing(null)
		field.current?.focus()
	}

	return (
		<>
			<h1>
				A closer <em>look</em>
			</h1>
			<Story {...props} />
			{current ? (
				<div className="stack">
					<p id="question" aria-live="polite">
						{current}
					</p>
					<textarea
						ref={field}
						aria-labelledby="question"
						rows={3}
						placeholder="Whatever comes to mind…"
						value={response?.text ?? ''}
						onChange={(e) => {
							setEditing(current)
							answer(current, e.target.value)
						}}
					/>
				</div>
			) : (
				<p>You can leave this here, or try putting it into words.</p>
			)}
			<div className="row">
				{available.some((q) => q !== current) && (
					<button type="button" className="secondary" onClick={another}>
						Another question
					</button>
				)}
				<button type="button" className="link" onClick={() => go('Articulate')}>
					Put it into words <ArrowUpRight />
				</button>
			</div>
			{earlier.length > 0 && (
				<details>
					<summary>Earlier answers ({earlier.length})</summary>
					{earlier.map((a) => (
						<div className="stack" key={a.question}>
							<p className="hint">{a.question}</p>
							<textarea
								aria-label={a.question}
								rows={2}
								value={a.text}
								onChange={(e) => answer(a.question, e.target.value)}
							/>
							<button
								type="button"
								className="link"
								aria-label={`Remove answer to “${a.question}”`}
								onClick={() => remove(a.question)}
							>
								Remove answer
							</button>
						</div>
					))}
				</details>
			)}
		</>
	)
}

function Articulate(props: Props) {
	const { experience, update, go } = props
	const { draft } = experience
	const field = useRef<HTMLTextAreaElement>(null)
	const [status, setStatus] = useState('')
	const [dismissed, setDismissed] = useState<string[]>([])
	const [index, setIndex] = useState(0)
	const options = drafts(experience).filter((option) => !draft.includes(option))
	const visible = options.filter((option) => !dismissed.includes(option))
	const suggestion = visible.length ? visible[index % visible.length] : null

	function write(value: string) {
		update({ draft: value })
		setStatus('')
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(draft)
			setStatus('Copied')
		} catch {
			field.current?.focus()
			field.current?.select()
			setStatus('Select and copy the text directly.')
		}
	}

	return (
		<>
			<h1>
				In your <em>words</em>
			</h1>
			<textarea
				ref={field}
				rows={4}
				aria-label="Your description"
				placeholder="How would you say it?"
				value={draft}
				onChange={(e) => write(e.target.value)}
			/>
			<div className="row">
				{draft.trim() && (
					<button type="button" className="secondary" onClick={copy}>
						Copy text
					</button>
				)}
				<button type="button" className="link" onClick={() => go('Discover')}>
					Explore a question <ArrowRight />
				</button>
				<output className="hint">{status}</output>
			</div>
			<Story {...props} />
			{suggestion ? (
				<div className="stack">
					<p className="hint">One possibility</p>
					<p>{suggestion}</p>
					<div className="row">
						<button
							type="button"
							className="primary"
							onClick={() => {
								write(draft.trim() ? `${draft}\n${suggestion}` : suggestion)
								field.current?.focus()
							}}
						>
							{draft.trim() ? 'Add to mine' : 'Use this'}
						</button>
						{visible.length > 1 && (
							<button
								type="button"
								className="link"
								onClick={() => setIndex(index + 1)}
							>
								Another version
							</button>
						)}
						<button
							type="button"
							className="link"
							onClick={() => setDismissed([...dismissed, suggestion])}
						>
							Dismiss
						</button>
					</div>
				</div>
			) : (
				options.length > 0 && (
					<button
						type="button"
						className="link"
						onClick={() => setDismissed([])}
					>
						Show suggestions again
					</button>
				)
			)}
		</>
	)
}

function Reflection({ experience, update, go }: Props) {
	const { draft, note, words, answers, sensations, reflection } = experience
	// Only reflect back the person's own words or selections. Suggested
	// descriptions do not become the person's account by default.
	const context =
		draft.trim() ||
		answers.at(-1)?.text.trim() ||
		note.trim() ||
		words.join(' · ') ||
		sensations
			.map((s) =>
				[
					s.region === 'Unplaced' ? '' : s.region,
					...s.qualities,
					s.intensity == null ? '' : `${s.intensity}/10`,
					s.detail,
				]
					.filter(Boolean)
					.join(' · ')
			)
			.filter(Boolean)
			.join(' · ')
	return (
		<>
			<h1>
				What <em>stays?</em>
			</h1>
			{context.length > 180 ? (
				<details>
					<summary>Revisit what you noticed</summary>
					<p>{context}</p>
				</details>
			) : (
				context && <p>{context}</p>
			)}
			<p>What would you like to remember or make room for, if anything?</p>
			<textarea
				rows={4}
				aria-label="Your reflection"
				placeholder="A thought, a need, a possibility…"
				value={reflection}
				onChange={(e) => update({ reflection: e.target.value })}
			/>
			<div className="row">
				<button type="button" className="secondary" onClick={() => go('Body')}>
					Revisit the body
				</button>
				<button type="button" className="link" onClick={() => go('Articulate')}>
					Put it into words <ArrowUpRight />
				</button>
				<button type="button" className="link" onClick={() => go('Settle')}>
					Sit with it
				</button>
			</div>
		</>
	)
}
