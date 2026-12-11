import {
	ArrowRight,
	ChevronDown,
	ChevronUp,
	CircleHelp,
	Compass,
	Feather,
	Layers,
	LockKeyhole,
	Orbit,
	PersonStanding,
	Plus,
	Settings2,
	Shapes,
	Sparkles,
	Sunrise,
	Tag,
	Trash2,
	Wind,
	X,
} from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import Explore from './components/Explore'
import {
	BodyPanel,
	ColorPanel,
	NamePanel,
	Settle,
	ShapePanel,
} from './components/Panels'
import PickAColor from './components/PickAColor'
import Sketch from './components/Sketch'
import Space from './components/Space'

import { Vocabulary } from './components/Words'
import { type Finish, describe, fallbackColor } from './lib/colors'
import { distinctions } from './lib/language'
import {
	type Feeling,
	type Mode,
	type Point,
	type Session,
	add,
	current,
	edit,
	experience,
	initial,
	label,
	otherPaths,
	paths,
	remove,
	toggle,
} from './lib/session'

import { regionAt } from './lib/three/body'

const symbols = {
	Color: Orbit,
	Shape: Shapes,
	Body: PersonStanding,
	Name: Tag,
	Discover: Compass,
	Articulate: Feather,
	Settle: Wind,
	Reflect: Sunrise,
}
const descriptions = {
	Discover: 'Start with a story or question',
	Articulate: 'Put it into words',
	Settle: 'Pause or follow a breath',
	Reflect: 'Notice what stays with you',
}
type Dialog =
	| 'mix'
	| 'sketch'
	| 'words'
	| 'feelings'
	| 'settings'
	| 'help'
	| 'clear'
	| 'explore'
	| 'delete'
const storage = 'wdyf.tab.v1'

function restore(): Session | null {
	try {
		const data = sessionStorage.getItem(storage)
		if (!data) return null
		const s = JSON.parse(data)
		return s &&
			Array.isArray(s.feelings) &&
			Array.isArray(s.answers) &&
			typeof s.next === 'number'
			? s
			: null
	} catch {
		return null
	}
}
function Modal({
	title,
	close,
	children,
}: { title: Dialog; close: () => void; children: ReactNode }) {
	const ref = useRef<HTMLDialogElement>(null)
	useEffect(() => {
		const node = ref.current
		node?.showModal()
		return () => node?.close()
	}, [])
	return (
		<dialog
			aria-label={title}
			ref={ref}
			onCancel={close}
			onPointerUp={(e) => {
				if (e.target === ref.current) close()
			}}
		>
			<div className="modal">
				<button
					className="icon close"
					aria-label="Close"
					type="button"
					onClick={close}
				>
					<X />
				</button>
				{children}
			</div>
		</dialog>
	)
}
export default function App() {
	const [saved] = useState(restore)
	const [session, setSession] = useState<Session>(() => saved ?? initial())
	const [retain, setRetain] = useState(!!saved)
	const [error, setError] = useState(false)
	const [still, setStill] = useState(
		() =>
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
	)
	const [failed, setFailed] = useState(false)
	const unavailable = useCallback(() => setFailed(true), [])
	const [use3D, set3D] = useState(true)
	const [mode, setMode] = useState<Mode>('Color')
	const [dialog, setDialog] = useState<Dialog | null>(null)
	const [deleting, setDeleting] = useState(0)
	const [finish, setFinish] = useState<Finish>('Vivid')
	const [earlier, setEarlier] = useState(false)
	const [breath, setBreath] = useState<number | null>(null)
	const panel = useRef<HTMLElement>(null)
	const f = current(session)
	const data = experience(session)
	const core = paths.some((p) => p === mode)
	const scene =
		mode === 'Color'
			? 'sphere'
			: mode === 'Body' ||
					(mode !== 'Shape' &&
						mode !== 'Name' &&
						session.feelings.some((m) => m.position))
				? 'body'
				: 'orb'
	const active = session.feelings.some((item) => item.id === session.active)
	const [orient, setOrient] = useState<{ back: boolean } | null>(null)
	const patch = useCallback((change: Partial<Feeling>) => {
		if (change.position) setOrient({ back: change.position[2] < 0 })
		setSession((s) => edit(s, change))
	}, [])
	const close = () => setDialog(null)
	const go = useCallback((m: Mode) => {
		setDialog(null)
		setEarlier(false)
		setMode(m)
		setBreath(null)
	}, [])
	const addFeeling = () => {
		setSession((s) => add(s))
		go('Color')
	}
	const mix = () => setDialog('mix')
	const select = useCallback(
		(id: number) => {
			setSession((s) => ({ ...s, active: id }))
			go('Body')
		},
		[go]
	)
	const choose = useCallback(
		(color: string) => {
			patch({ color })
			go('Shape')
		},
		[patch, go]
	)
	const place = useCallback(
		(position: Point, id?: number) => {
			setSession((s) => {
				const target = id
					? { ...s, active: id }
					: current(s).position
						? add(s)
						: s
				return edit(target, { position, region: regionAt(position) })
			})
			go('Body')
		},
		[go]
	)
	useEffect(() => {
		try {
			if (retain) sessionStorage.setItem(storage, JSON.stringify(session))
			else sessionStorage.removeItem(storage)
			setError(false)
		} catch {
			if (retain || saved) setError(true)
		}
	}, [retain, session, saved])
	useEffect(() => {
		if (panel.current?.getAttribute('aria-label') === mode) {
			if (window.scrollY) window.scrollTo(0, 0)
			panel.current.scrollTop = 0
			if (document.activeElement !== document.body)
				panel.current.focus({ preventScroll: true })
		}
	}, [mode])
	const chooseWord = (word: string) => patch({ words: toggle(f.words, word) })
	const editor = { f, go, patch, plain: failed || !use3D }
	const Icon = symbols[mode]

	return (
		<div className={`app${still ? ' still' : ''}${!use3D ? ' no3d' : ''}`}>
			<header>
				<strong>What do you feel?</strong>
				<div className="utilities">
					<button
						className="secondary session"
						type="button"
						onClick={() => setDialog('feelings')}
					>
						<Layers /> My feelings{' '}
						{session.feelings.length > 0 && (
							<span className="badge">{session.feelings.length}</span>
						)}
					</button>
					<button
						className="icon"
						aria-label="Settings"
						title="Settings"
						type="button"
						onClick={() => setDialog('settings')}
					>
						<Settings2 />
					</button>
				</div>
			</header>
			{error && (
				<div className="warning" role="alert">
					Tab storage unavailable. Changes may not persist or clear.
				</div>
			)}
			<main>
				<section className="panel" tabIndex={-1} ref={panel} aria-label={mode}>
					<div key={mode} className={`content ${mode}`}>
						{active && mode !== 'Color' && mode !== 'Settle' ? (
							<button
								type="button"
								className="eyebrow"
								onClick={() => setDialog('feelings')}
							>
								<span
									className="dot"
									style={{ background: f.color ?? fallbackColor }}
								/>
								<span>{label(f)}</span>
								<ChevronDown />
							</button>
						) : (
							<div className="eyebrow">
								<Icon />
								{mode}
							</div>
						)}
						{mode === 'Color' && (
							<ColorPanel
								add={addFeeling}
								{...editor}
								finish={finish}
								setFinish={setFinish}
								mix={mix}
							/>
						)}
						{mode === 'Shape' && (
							<ShapePanel
								{...editor}
								sketch={() => setDialog('sketch')}
								mix={mix}
							/>
						)}
						{mode === 'Body' && (
							<BodyPanel
								{...editor}
								session={session}
								add={addFeeling}
								snapshot={() =>
									setSession((s) => ({ ...s, earlier: s.feelings }))
								}
								compare={() => setEarlier(!earlier)}
								earlier={earlier}
							/>
						)}
						{mode === 'Name' && (
							<NamePanel
								{...editor}
								openWords={() => setDialog('words')}
								add={addFeeling}
							/>
						)}
						{mode === 'Settle' && (
							<Settle
								start={breath}
								change={setBreath}
								still={still || !use3D || failed}
							/>
						)}
						{(mode === 'Discover' ||
							mode === 'Articulate' ||
							mode === 'Reflect') && (
							<Explore
								mode={mode}
								experience={data}
								go={go}
								update={(changes) =>
									setSession((s) => ({
										...s,
										...changes,
										feelings: s.feelings,
									}))
								}
							/>
						)}
					</div>
				</section>
				<Space
					unavailable={unavailable}
					orient={orient}
					chooseWord={mode === 'Name' ? chooseWord : undefined}
					scene={scene}
					still={still || !!dialog}
					use3D={use3D}
					finish={finish}
					feeling={f}
					feelings={
						earlier && session.earlier ? session.earlier : session.feelings
					}
					reading={earlier}
					onColor={choose}
					onPlace={place}
					onSelect={select}
					mix={mix}
					breathStart={breath}
				/>
			</main>
			<footer>
				<button
					type="button"
					className="quiet privacy"
					onClick={() => setDialog('settings')}
				>
					<LockKeyhole />
					{retain ? 'Kept in this tab' : 'Private session'}
				</button>
				<nav aria-label="Explore a feeling">
					{paths.map((path) => {
						const NavIcon = symbols[path]
						return (
							<button
								type="button"
								key={path}
								onClick={() => go(path)}
								aria-current={mode === path ? 'page' : undefined}
							>
								<NavIcon />
								{path}
							</button>
						)
					})}
					<span className="divider" />
					<button
						type="button"
						aria-current={!core ? 'page' : undefined}
						aria-haspopup="dialog"
						onClick={() => setDialog('explore')}
					>
						<Sparkles />
						{core ? 'Explore' : mode}
						<ChevronUp className="chevron" />
					</button>
				</nav>
				<button
					className="quiet help"
					aria-label="How it works"
					type="button"
					onClick={() => setDialog('help')}
				>
					<CircleHelp />
					<span>How it works</span>
				</button>
			</footer>
			{dialog && (
				<Modal key={dialog} title={dialog} close={close}>
					{dialog === 'sketch' && (
						<Sketch
							initial={f.outline}
							onUse={(outline) => {
								patch({ outline, form: 'Draw' })
								close()
							}}
						/>
					)}
					{dialog === 'words' && (
						<Vocabulary
							entries={distinctions(data)}
							feeling={f}
							chooseWord={chooseWord}
							done={close}
						/>
					)}
					{dialog === 'mix' && (
						<PickAColor
							color={f.color}
							finish={finish}
							choose={(color) => {
								patch({ color })
								go(mode === 'Color' ? 'Shape' : mode)
							}}
						/>
					)}
					{dialog === 'explore' && (
						<>
							<h2>Explore</h2>
							{otherPaths.map((item) => {
								const NavIcon = symbols[item]
								return (
									<button
										type="button"
										className="option"
										key={item}
										onClick={() => go(item)}
									>
										<NavIcon />
										<span>
											{item}
											<small>{descriptions[item]}</small>
										</span>
										<ArrowRight />
									</button>
								)
							})}
						</>
					)}
					{dialog === 'feelings' && (
						<>
							<h2>My feelings</h2>
							{!session.feelings.length && (
								<p>
									Choose a color, shape, place or name. Your feelings will
									appear here as you go.
								</p>
							)}
							{session.feelings.map((item) => (
								<div className="item" key={item.id}>
									<button
										className="option"
										type="button"
										aria-pressed={item.id === session.active}
										onClick={() => {
											setSession({ ...session, active: item.id })
											if (item.position)
												setOrient({ back: item.position[2] < 0 })
											go(
												item.position
													? 'Body'
													: item.form || item.color
														? 'Shape'
														: 'Name'
											)
										}}
									>
										<span
											className="dot"
											style={{ background: item.color ?? fallbackColor }}
										/>
										<span>
											{label(item)}
											<small>
												{[
													item.color && describe(item.color),
													item.form,
													item.region,
													item.intensity && `${item.intensity}/10`,
												]
													.filter(Boolean)
													.join(' · ')}
											</small>
										</span>
									</button>
									<button
										type="button"
										className="icon"
										aria-label={`Remove ${label(item)}`}
										onClick={() => {
											setDeleting(item.id)
											setDialog('delete')
										}}
									>
										<Trash2 />
									</button>
								</div>
							))}
							<button className="primary" type="button" onClick={addFeeling}>
								<Plus /> Add feeling
							</button>
							<button
								type="button"
								className="link"
								onClick={() => go('Reflect')}
							>
								Reflect on this session <ArrowRight />
							</button>
						</>
					)}
					{dialog === 'settings' && (
						<>
							<h2>Session settings</h2>
							<label className="switch">
								Show interactive 3D
								<input
									type="checkbox"
									checked={use3D}
									onChange={(e) => set3D(e.target.checked)}
								/>
							</label>
							<label className="switch">
								Reduce motion
								<input
									type="checkbox"
									checked={still}
									onChange={(e) => setStill(e.target.checked)}
								/>
							</label>
							<label className="switch">
								Keep on reload in this tab
								<input
									type="checkbox"
									checked={retain}
									onChange={(e) => setRetain(e.target.checked)}
								/>
							</label>
							<p>
								Your colors, marks and words stay in this browser. By default,
								refreshing clears them. If you keep them, the browser may
								restore them when reopening this tab.
							</p>
							<button
								type="button"
								className="secondary"
								onClick={() => setDialog('clear')}
							>
								<Trash2 /> Clear session
							</button>
							<button
								type="button"
								className="link"
								onClick={() => setDialog('help')}
							>
								How it works <ArrowRight />
							</button>
						</>
					)}
					{dialog === 'help' && (
						<>
							<h2>How it works</h2>
							<p>
								Start anywhere. Spin the sphere and tap a color, shape it, place
								it on the body, or give it a name. Each choice is optional.
							</p>
							<p>
								Use “Mix your own” for a precise color and the location menu to
								place a shape without dragging. Open My feelings to switch or
								add another.
							</p>
							<p>
								Explore offers questions, wording, a pause or reflection. The
								suggestions use local rules. Only you decide what fits.
							</p>
							<button
								className="secondary"
								type="button"
								onClick={() => setDialog('settings')}
							>
								Session settings <ArrowRight />
							</button>
						</>
					)}
					{(dialog === 'clear' || dialog === 'delete') && (
						<>
							<h2>
								{dialog === 'clear'
									? 'Clear this session?'
									: 'Remove this feeling?'}
							</h2>
							<p>
								{dialog === 'clear'
									? 'This removes all feelings, snapshots and writing in this session.'
									: 'This removes the feeling from the map and snapshot. Your writing stays as you left it.'}
							</p>
							<div className="row">
								<button
									type="button"
									className="primary"
									onClick={() => {
										if (dialog === 'clear') {
											setRetain(false)
											setSession(initial())
											setOrient({ back: false })
											setFinish('Vivid')
											go('Color')
										} else {
											setSession((s) => remove(s, deleting))
											setEarlier(false)
											close()
										}
									}}
								>
									{dialog === 'clear' ? 'Clear session' : 'Remove feeling'}
								</button>
								<button type="button" className="link" onClick={close}>
									Cancel
								</button>
							</div>
						</>
					)}
				</Modal>
			)}
		</div>
	)
}
