import { type PointerEvent, useRef, useState } from 'react'

type Point = [number, number]
type Props = { initial?: Point[]; onUse: (outline: Point[]) => void }
const seed: Point[] = [
	[141, 28],
	[211, 65],
	[268, 89],
	[243, 153],
	[177, 190],
	[95, 179],
	[53, 122],
	[76, 72],
]
const arrows: Record<string, Point> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}
const bound = (x: number, y: number): Point => [
	Math.round(Math.max(7, Math.min(313, x))),
	Math.round(Math.max(7, Math.min(225, y))),
]
function coords(event: PointerEvent<SVGSVGElement>) {
	const rect = event.currentTarget.getBoundingClientRect()
	return bound(
		((event.clientX - rect.left) * 320) / rect.width,
		((event.clientY - rect.top) * 232) / rect.height
	)
}

// Keep corners and discard the least significant points on long strokes.
// The saved outline is also the set of editable handles.
function simplify(stroke: Point[]) {
	const points = stroke.slice()
	while (points.length > 3) {
		let least = Number.POSITIVE_INFINITY
		let index = 0
		points.forEach(([x, y], i) => {
			const [a, b] = points[(i + points.length - 1) % points.length]
			const [u, v] = points[(i + 1) % points.length]
			const area = Math.abs((x - a) * (v - b) - (y - b) * (u - a))
			if (area < least) {
				index = i
				least = area
			}
		})
		if (points.length <= 64 && least > 13) break
		points.splice(index, 1)
	}
	return points
}

// Check the same even-odd fill as the preview. Signed polygon area would
// reject a figure eight since its two lobes have opposite winding.
function hasArea(points: Point[]) {
	for (let y = 7.5; y < 226; y += 4) {
		const crossings: number[] = []
		points.forEach(([x1, y1], i) => {
			const [x2, y2] = points[(i + 1) % points.length]
			if (y1 > y !== y2 > y)
				crossings.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
		})
		crossings.sort((a, b) => a - b)
		if (crossings.some((x, i) => i % 2 === 1 && x - crossings[i - 1] > 4))
			return true
	}
	return false
}

export default function Sketch({ initial, onUse }: Props) {
	const [points, setPoints] = useState(initial?.length ? initial : seed)
	const [active, setActive] = useState(0)
	const [stroke, setStroke] = useState<Point[] | null>(null)
	const drag = useRef<{
		pointer: number
		handle: number
		from: Point[]
	} | null>(null)
	const [before, setBefore] = useState<Point[] | null>(null)
	const [reverted, setReverted] = useState(false)
	function remember(previous: Point[]) {
		setBefore(previous)
		setReverted(false)
	}
	const valid = hasArea(points)
	function move(index: number, point: Point) {
		setPoints((previous) => previous.map((p, i) => (i === index ? point : p)))
	}
	function down(e: PointerEvent<SVGSVGElement>) {
		if (e.button !== 0 || drag.current) return
		const [x, y] = coords(e)
		const handle = points.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 10)
		drag.current = { pointer: e.pointerId, handle, from: points }
		e.currentTarget.setPointerCapture(e.pointerId)
		if (handle >= 0) setActive(handle)
		else setStroke([[x, y]])
	}
	function trace(e: PointerEvent<SVGSVGElement>) {
		const action = drag.current
		if (!action || action.pointer !== e.pointerId) return
		const [x, y] = coords(e)
		if (action.handle >= 0) move(action.handle, [x, y])
		else
			setStroke((line) => {
				const last = line?.at(-1)
				if (!line || !last || Math.hypot(x - last[0], y - last[1]) < 4)
					return line
				return [...(line.length >= 512 ? simplify(line) : line), [x, y]]
			})
	}
	function end(e: PointerEvent<SVGSVGElement>) {
		const action = drag.current
		if (!action || action.pointer !== e.pointerId) return
		if (e.type === 'pointercancel') setPoints(action.from)
		else if (stroke && stroke.length >= 3) {
			remember(action.from)
			setPoints(simplify(stroke))
			setActive(0)
		} else if (action.from !== points) remember(action.from)
		setStroke(null)
		drag.current = null
	}
	const outline = stroke ?? points
	return (
		<>
			<h2>Draw a shape</h2>
			<p className="hint">
				Draw an outline in one stroke or drag the dots. The ends join on their
				own.
			</p>
			<svg
				viewBox="0 0 320 232"
				style={{
					width: '100%',
					height: 'auto',
					display: 'block',
					touchAction: 'none',
					cursor: 'crosshair',
					background: '#100f21',
					borderRadius: 16,
					boxShadow: 'inset 0 0 0 1px #c2b7ff36',
				}}
				onPointerDown={down}
				onPointerMove={trace}
				onPointerUp={end}
				onPointerCancel={end}
			>
				<title>Edit the outline by drawing or moving a point</title>
				<defs>
					<radialGradient id="ink" cx=".32" cy=".25" r=".8">
						<stop stopColor="#dac6ff" />
						<stop offset=".78" stopColor="#8675d7" />
						<stop offset="1" stopColor="#6655a8" />
					</radialGradient>
				</defs>
				<polygon
					fill="url(#ink)"
					fillRule="evenodd"
					stroke="#ded4ff"
					strokeWidth="1.5"
					strokeLinejoin="round"
					points={outline.map((p) => p.join(',')).join(' ')}
				/>
				{!stroke &&
					points.map(([x, y], i) => (
						// Handles have stable slots while moving. A new stroke replaces them all.
						<circle
							// biome-ignore lint/suspicious/noArrayIndexKey: the slot is the handle identity
							key={i}
							cx={x}
							cy={y}
							r={i === active ? 6 : 3.7}
							stroke="#20183d"
							strokeWidth="1.5"
							fill={i === active ? '#ffdb95' : 'white'}
							style={{ cursor: 'move' }}
						/>
					))}
			</svg>
			<div className="row">
				<button
					type="button"
					className="secondary"
					aria-describedby="point-hint"
					onClick={() => setActive((active + 1) % points.length)}
					onKeyDown={(e) => {
						const delta = arrows[e.key]
						if (!delta) return
						e.preventDefault()
						const [x, y] = points[active]
						const step = e.shiftKey ? 10 : 3
						remember(points)
						move(active, bound(x + delta[0] * step, y + delta[1] * step))
					}}
				>
					Point {active + 1} / {points.length}
				</button>
				<button
					type="button"
					className="link"
					disabled={!before}
					onClick={() => {
						if (!before) return
						setPoints(before)
						setReverted(!reverted)
						setBefore(points)
						setActive(0)
					}}
				>
					{reverted ? 'Redo' : 'Undo'}
				</button>
				<button
					type="button"
					className="link"
					onClick={() => {
						remember(points)
						setPoints(seed)
						setActive(0)
					}}
				>
					Reset
				</button>
			</div>
			<output className="hint" id="point-hint">
				{valid
					? 'Press Point to cycle. Arrow keys move the selected dot.'
					: 'Try a wider outline to give the shape some depth.'}
			</output>
			<button
				type="button"
				className="primary"
				disabled={!valid}
				onClick={() => onUse(points)}
			>
				Use shape
			</button>
		</>
	)
}
