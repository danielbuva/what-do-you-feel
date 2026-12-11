import { Minus, Plus, Rotate3D, RotateCcw } from 'lucide-react'
import {
	Component,
	type ReactNode,
	Suspense,
	lazy,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react'
import { describe, fallbackColor } from '../lib/colors'
import { WordOrbit } from './Words'
import type { SceneProps } from './scene/Scene'

const Scene = lazy(() => import('./scene/Scene'))
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
	state = { failed: false }
	static getDerivedStateFromError() {
		return { failed: true }
	}
	componentDidCatch() {
		this.props.fail()
	}
	render() {
		return this.state.failed ? null : this.props.children
	}
}

export default function Space(
	props: Omit<SceneProps, 'onHover' | 'onFail' | 'zoom' | 'reset'> & {
		use3D: boolean
		unavailable: () => void
		mix: () => void
		chooseWord?: (word: string) => void
	}
) {
	const { scene, feeling, use3D, mix, chooseWord } = props
	const [hover, setHover] = useState<string | null>(null)
	const [reset, setReset] = useState(0)
	const [magnify, setMagnify] = useState({ sphere: 1, orb: 1, body: 1 })
	const zoom = chooseWord ? 0.45 : magnify[scene]
	const [failed, setFailed] = useState(false)
	const { unavailable } = props
	const fail = useCallback(() => {
		setFailed(true)
		unavailable()
	}, [unavailable])
	const visual = useRef<HTMLDivElement>(null)
	const adjust = useCallback(
		(delta: number) =>
			setMagnify((current) => ({
				...current,
				[scene]: Math.min(1.65, Math.max(0.7, current[scene] + delta)),
			})),
		[scene]
	)
	useEffect(() => {
		const target = visual.current
		if (!target || chooseWord || !use3D || failed) return
		const wheel = (e: WheelEvent) => {
			if (e.ctrlKey || e.metaKey) return
			e.preventDefault()
			adjust(-e.deltaY * 0.001)
		}
		target.addEventListener('wheel', wheel, { passive: false })
		return () => target.removeEventListener('wheel', wheel)
	}, [adjust, chooseWord, use3D, failed])
	const alternative = failed || !use3D
	return (
		<section
			className={`space ${scene}${alternative ? ' flat' : ''}${chooseWord ? ' naming' : ''}`}
			aria-label="Interactive preview"
		>
			<div className="visual" ref={visual}>
				{alternative ? (
					<div className="alternative">
						{failed && (
							<p>3D is unavailable. All choices are still editable.</p>
						)}
						{scene === 'sphere' ? (
							<button className="primary" type="button" onClick={mix}>
								Open color picker
							</button>
						) : scene === 'body' ? (
							!props.feelings.some((f) => f.position) ? (
								<p>No locations chosen yet.</p>
							) : (
								props.feelings
									.filter((f) => f.position)
									.map((f) => (
										<button
											type="button"
											disabled={props.reading}
											key={f.id}
											className="secondary"
											aria-pressed={f.id === feeling.id}
											onClick={() => props.onSelect(f.id)}
										>
											<span
												className="dot"
												style={{ background: f.color ?? fallbackColor }}
											/>{' '}
											{f.region} · {f.form ?? 'Orb'}{' '}
											{f.intensity && `${f.intensity}/10`}{' '}
											{f.depth !== 0 && `· depth ${f.depth}`}
										</button>
									))
							)
						) : (
							<span
								className="sample"
								style={{ background: feeling.color ?? fallbackColor }}
							/>
						)}
					</div>
				) : (
					<Boundary fail={fail}>
						<Suspense fallback={<div className="loading">Opening 3D…</div>}>
							<Scene
								{...props}
								zoom={zoom}
								reset={reset}
								onHover={setHover}
								onFail={fail}
							/>
						</Suspense>
					</Boundary>
				)}
				{chooseWord && !alternative && (
					<WordOrbit feeling={feeling} chooseWord={chooseWord} />
				)}
			</div>
			{!alternative && !chooseWord && (
				<div className="tools">
					<span>
						{hover ? (
							<>
								<i className="dot" style={{ background: hover }} />
								{describe(hover)} {hover.toUpperCase()}
							</>
						) : (
							<>
								<Rotate3D /> Drag to rotate
							</>
						)}
					</span>
					<div className="zoom">
						<button
							type="button"
							title="Zoom out"
							aria-label="Zoom out"
							disabled={zoom <= 0.7}
							onClick={() => adjust(-0.15)}
						>
							<Minus />
						</button>
						<button
							type="button"
							title="Zoom in"
							aria-label="Zoom in"
							disabled={zoom >= 1.65}
							onClick={() => adjust(0.15)}
						>
							<Plus />
						</button>
						<button
							type="button"
							title="Reset view"
							aria-label="Reset view"
							onClick={() => {
								setReset((n) => n + 1)
								adjust(1 - zoom)
							}}
						>
							<RotateCcw />
						</button>
					</div>
				</div>
			)}
		</section>
	)
}
