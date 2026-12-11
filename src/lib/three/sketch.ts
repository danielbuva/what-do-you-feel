import { BufferAttribute, BufferGeometry, SphereGeometry } from 'three'

type Point = [number, number]

// Use SVG's even-odd rule, including where a freehand stroke crosses itself.
// The distance to the nearest edge determines the thickness of the shape.
function distance(points: Point[], x: number, y: number) {
	let inside = false
	let nearest = Number.POSITIVE_INFINITY
	let [a, b] = points[points.length - 1]
	for (const [u, v] of points) {
		const dx = u - a
		const dy = v - b
		if (b > y !== v > y && x < a + ((y - b) * dx) / dy) inside = !inside
		const t = Math.max(
			0,
			Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))
		)
		nearest = Math.min(nearest, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2)
		a = u
		b = v
	}
	// Avoid zero-width triangles if an edge happens to hit a grid intersection.
	return (inside ? 1 : -1) * Math.max(0.0001, Math.sqrt(nearest))
}

export function makeSketch(outline: Point[], marker: boolean): BufferGeometry {
	const n = marker ? 26 : 82
	const fallback = () => new SphereGeometry(0.85, n, n / 2)
	if (outline.length < 3) return fallback()
	const xs = outline.map(([x]) => x)
	const ys = outline.map(([, y]) => y)
	const cx = (Math.max(...xs) + Math.min(...xs)) / 2
	const cy = (Math.max(...ys) + Math.min(...ys)) / 2
	const radius = Math.max(
		...outline.map(([x, y]) => Math.hypot(x - cx, y - cy))
	)
	if (!Number.isFinite(radius) || !radius) return fallback()
	const points: Point[] = outline.map(([x, y]) => [
		(x - cx) / radius,
		(cy - y) / radius,
	])
	const positions: number[] = []
	const indices: number[] = []
	const side = n + 3
	const grid = Array.from({ length: side * side }, (_, i) => {
		const x = (((i % side) - 1) * 2) / n - 1
		const y = ((Math.floor(i / side) - 1) * 2) / n - 1
		const d = distance(points, x, y)
		const index = positions.length / 3
		if (d > 0) {
			const z = 0.73 * Math.sqrt(d * (2 - d))
			positions.push(x, y, z, x, y, -z)
		}
		return { x, y, d, index }
	})
	if (!positions.length) return fallback()
	// Each edge crossing has a single shared vertex. Welding the front and
	// back here prevents displacement in the texture shader opening seams.
	const rim = new Map<number, number>()
	function edge(a: number, b: number) {
		const key = Math.min(a, b) * grid.length + Math.max(a, b)
		const cached = rim.get(key)
		if (cached !== undefined) return cached
		const p = grid[a]
		const q = grid[b]
		const t = p.d / (p.d - q.d)
		const index = positions.length / 3
		positions.push(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, 0)
		rim.set(key, index)
		return index
	}

	// Clip each grid triangle to the outline. Positive vertices always have
	// a matching back vertex at index + 1; rim vertices belong to both faces.
	function triangle(a: number, b: number, c: number) {
		const A = grid[a].d > 0
		const B = grid[b].d > 0
		const C = grid[c].d > 0
		if (!A && !B && !C) return
		const i = grid[a].index
		const j = grid[b].index
		const k = grid[c].index
		if (A && B && C) {
			indices.push(i, j, k, k + 1, j + 1, i + 1)
		} else if (A && !C) {
			const u = edge(c, a)
			if (B) {
				const v = edge(b, c)
				indices.push(i, j, v, v, j + 1, i + 1, i, v, u, u, v, i + 1)
			} else {
				const v = edge(a, b)
				indices.push(i, v, u, u, v, i + 1)
			}
		} else {
			triangle(b, c, a)
		}
	}
	for (let j = 0; j < side - 1; j++) {
		for (let i = 0; i < side - 1; i++) {
			const a = j * side + i
			triangle(a, a + 1, a + side)
			triangle(a + 1, a + side + 1, a + side)
		}
	}
	const geometry = new BufferGeometry()
	geometry.setAttribute(
		'position',
		new BufferAttribute(new Float32Array(positions), 3)
	)
	geometry.setIndex(indices)
	geometry.computeVertexNormals()
	geometry.center()
	geometry.computeBoundingSphere()
	const scale = 1 / (geometry.boundingSphere?.radius || 1)
	geometry.scale(scale, scale, scale)
	return geometry
}
