import {
	ArrowRight,
	ArrowUpRight,
	Check,
	Circle,
	Flower2,
	Orbit,
	Pencil,
	Pipette,
	Plus,
	RotateCcw,
	Sparkle,
	Waves,
	Wind,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { type Finish, describe, fallbackColor, finishes } from '../lib/colors'

import {
	type Feeling,
	type Mode,
	type Session,
	forms,
	qualities,
	toggle,
} from '../lib/session'
import { regions } from '../lib/three/body'

type Editor = {
	plain: boolean
	f: Feeling
	patch: (change: Partial<Feeling>) => void
	go: (mode: Mode) => void
}
const icons = {
	Orb: Circle,
	Bloom: Flower2,
	Spike: Sparkle,
	Wave: Waves,
	Ring: Orbit,
	Draw: Pencil,
}

export function ColorPanel({
	plain,
	add,
	f,
	go,
	finish,
	setFinish,
	mix,
}: Editor & {
	add: () => void
	finish: Finish
	setFinish: (v: Finish) => void
	mix: () => void
}) {
	return (
		<>
			<h1>
				What color is <br />
				<em>your feeling?</em>
			</h1>
			<p>
				{plain
					? 'Choose a palette, then mix a color that feels close to what’s inside.'
					: 'Spin the sphere and pick a color that feels close to what’s inside.'}
			</p>
			<fieldset className="finishes" aria-label="Color palette">
				{finishes.map((tone) => (
					<button
						type="button"
						key={tone}
						aria-pressed={tone === finish}
						onClick={() => setFinish(tone)}
					>
						<span data-tone={tone} />
						{tone}
					</button>
				))}
			</fieldset>
			<div className="row">
				<button type="button" className="secondary mixer" onClick={mix}>
					<Pipette /> Mix your own
				</button>
				{f.color && (
					<button type="button" className="link" onClick={add}>
						<Plus /> New feeling
					</button>
				)}
				{f.color && (
					<button type="button" className="link" onClick={() => go('Shape')}>
						<span className="dot" style={{ background: f.color }} /> Keep{' '}
						{describe(f.color).toLowerCase()} <ArrowRight />
					</button>
				)}
			</div>
		</>
	)
}
function Slider({
	label,
	value,
	min = 0,
	onChange,
}: {
	label: string
	value: number
	min?: number
	onChange: (v: number) => void
}) {
	return (
		<label className="range">
			<span>{label}</span>
			<input
				type="range"
				aria-label={label}
				aria-valuetext={
					label === 'Depth'
						? value === 0
							? 'At surface'
							: Math.abs(value) + (value < 0 ? ' inward' : ' outward')
						: label === 'Intensity' && value === 0
							? 'Not set'
							: undefined
				}
				min={min}
				max={10}
				value={value}
				onChange={(e) => onChange(Number(e.target.value))}
			/>
			<span>{value === 0 && label === 'Intensity' ? '–' : value}</span>
		</label>
	)
}

export function ShapePanel({
	f,
	patch,
	go,
	mix,
	sketch,
}: Editor & { mix: () => void; sketch: () => void }) {
	return (
		<>
			<h1>
				Give it <em>shape</em>
			</h1>
			<p>Draw your own outline or play with a form.</p>
			<div className="forms">
				{forms.map((form) => {
					const Icon = icons[form]
					return (
						<button
							type="button"
							key={form}
							aria-pressed={(f.form ?? 'Orb') === form}
							onClick={() => (form === 'Draw' ? sketch() : patch({ form }))}
						>
							<Icon />
							{form}
						</button>
					)
				})}
			</div>
			<div className="stack">
				{f.form === 'Draw' && (
					<Slider
						label="Thickness"
						min={1}
						value={f.thickness}
						onChange={(thickness) => patch({ thickness })}
					/>
				)}
				<Slider
					label="Texture"
					value={f.texture}
					onChange={(texture) => patch({ texture, form: f.form ?? 'Orb' })}
				/>
				<Slider
					label="Size"
					min={1}
					value={f.size}
					onChange={(size) => patch({ size, form: f.form ?? 'Orb' })}
				/>
			</div>
			<div className="row">
				<button
					type="button"
					className="primary"
					onClick={() => {
						patch({ form: f.form ?? 'Orb' })
						go('Body')
					}}
				>
					Place on body <ArrowRight />
				</button>
				<button type="button" className="link" onClick={mix}>
					<span
						className="dot"
						style={{ background: f.color ?? fallbackColor }}
					/>
					{f.color ? describe(f.color) : 'Pick a color'} <Pipette />
				</button>
			</div>
		</>
	)
}
export function BodyPanel({
	plain,
	f,
	patch,
	go,
	add,
	session,
	snapshot,
	compare,
	earlier,
}: Editor & {
	add: () => void
	session: Session
	snapshot: () => void
	compare: () => void
	earlier: boolean
}) {
	return (
		<>
			<h1>
				Where do you <br />
				<em>feel it?</em>
			</h1>
			{earlier ? (
				<p>
					Earlier ·{' '}
					{session.earlier
						?.filter((f) => f.position)
						.map((f) =>
							[f.region, f.intensity && `${f.intensity}/10`]
								.filter(Boolean)
								.join(' ')
						)
						.join(', ')}
				</p>
			) : (
				<>
					<p>
						{plain
							? 'Choose a place for this feeling.'
							: f.position
								? 'Drag the shape to move it. Tap a new spot to add another feeling.'
								: 'Touch the body or choose a place below.'}
					</p>
					<select
						aria-label="Body location"
						value={f.region}
						onChange={(e) => {
							const region = e.target.value
							patch({ region, position: regions[region] ?? null })
						}}
					>
						<option value="Unplaced">
							{f.position ? 'Remove from body' : 'Choose a location'}
						</option>
						{Object.keys(regions).map((region) => (
							<option key={region}>{region}</option>
						))}
					</select>
					{f.position && (
						<div className="depth">
							<Slider
								label="Depth"
								min={-10}
								value={f.depth}
								onChange={(depth) => patch({ depth })}
							/>
							<div className="scale">
								<span>Deeper</span>
								<button type="button" onClick={() => patch({ depth: 0 })}>
									Surface
								</button>
								<span>Farther out</span>
							</div>
						</div>
					)}
					<Slider
						label="Intensity"
						value={f.intensity ?? 0}
						onChange={(intensity) => patch({ intensity: intensity || null })}
					/>
					<details>
						<summary>Describe the sensation</summary>
						<div className="tags">
							{qualities.map((q) => (
								<button
									key={q}
									type="button"
									aria-pressed={f.qualities.includes(q)}
									onClick={() => patch({ qualities: toggle(f.qualities, q) })}
								>
									{q}
								</button>
							))}
						</div>
						<textarea
							rows={2}
							aria-label="Sensation description"
							placeholder="In my body, it feels like…"
							value={f.detail}
							onChange={(e) => patch({ detail: e.target.value })}
						/>
					</details>
					<div className="row">
						<button
							type="button"
							className="primary"
							onClick={() => go('Name')}
						>
							Name it <ArrowRight />
						</button>
						<button type="button" className="link" onClick={add}>
							<Plus /> Add feeling
						</button>
					</div>
				</>
			)}
			<div className="row">
				{session.earlier && (
					<button className="secondary" type="button" onClick={compare}>
						{earlier ? 'Show now' : 'Compare with earlier'}
					</button>
				)}
				{!earlier && session.feelings.some((f) => f.position) && (
					<button className="link hint" type="button" onClick={snapshot}>
						{session.earlier
							? 'Update snapshot'
							: 'Take a snapshot to compare later'}
					</button>
				)}
			</div>
		</>
	)
}

export function NamePanel({
	plain,
	f,
	patch,
	go,
	openWords,
	add,
}: Editor & { openWords: () => void; add: () => void }) {
	return (
		<>
			<h1>
				What would you <br />
				<em>call it?</em>
			</h1>
			<p>
				{plain
					? 'Name it in your own words or explore the list.'
					: 'Use your own words, or tap or drag a name onto the shape.'}
			</p>
			<input
				value={f.name}
				onChange={(e) => patch({ name: e.target.value })}
				placeholder="I’d call this…"
				aria-label="Feeling name"
			/>
			{f.words.length > 0 && (
				<div className="tags">
					{f.words.map((word) => (
						<button
							aria-pressed="true"
							type="button"
							key={word}
							onClick={() => patch({ words: toggle(f.words, word) })}
						>
							{word} <Check />
						</button>
					))}
				</div>
			)}
			<button type="button" className="secondary" onClick={openWords}>
				Browse all names <ArrowUpRight />
			</button>
			<div className="row">
				<button
					className="primary"
					type="button"
					onClick={() => go('Articulate')}
				>
					Put it into words <ArrowUpRight />
				</button>
				<button type="button" className="link" onClick={add}>
					<Plus /> Add feeling
				</button>
			</div>
			<button type="button" className="link" onClick={() => go('Discover')}>
				Explore a question <ArrowRight />
			</button>
		</>
	)
}

export function Settle({
	start,
	change,
	still,
}: {
	start: number | null
	change: (n: number | null) => void
	still: boolean
}) {
	const [inhale, setInhale] = useState(true)
	useEffect(() => {
		if (!start) return
		const tick = () => setInhale((performance.now() - start) % 8000 < 4000)
		tick()
		const id = window.setInterval(tick, 200)
		return () => window.clearInterval(id)
	}, [start])
	return (
		<>
			<h1>
				Just <em>be here.</em>
			</h1>
			<p>
				You can listen for a sound nearby, sit quietly, or follow a gentle
				breathing cue at your own pace.
			</p>
			{start && (
				<p className="breath" aria-live="polite">
					{inhale ? 'Breathe in' : 'Breathe out'}
				</p>
			)}
			<button
				type="button"
				className="secondary"
				onClick={() => change(start ? null : performance.now())}
			>
				{start ? <RotateCcw /> : <Wind />}
				{start
					? 'Stop cue'
					: still
						? 'Start text cue'
						: 'Breathe with the shape'}
			</button>
		</>
	)
}
