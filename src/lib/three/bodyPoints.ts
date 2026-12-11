import type { BufferGeometry } from 'three'
import type { Feeling } from '../session'
import type { BodyPoint } from './body'

// The particle cloud and the picking surface share their position attribute.
// Search the 7k points only on an edit, never on an animation tick.
function closestVertex(geometry: BufferGeometry, [x, y, z]: BodyPoint) {
	const points = geometry.getAttribute('position')
	let closest = 0
	let best = Number.POSITIVE_INFINITY
	for (let i = 0; i < points.count; i++) {
		const dx = points.getX(i) - x
		const dy = points.getY(i) - y
		const dz = points.getZ(i) - z
		const distance = dx * dx + dy * dy + dz * dz
		if (distance < best) {
			closest = i
			best = distance
		}
	}
	return closest
}

export function nearestPoint(
	geometry: BufferGeometry,
	point: BodyPoint
): BodyPoint {
	const i = closestVertex(geometry, point)
	const p = geometry.getAttribute('position')
	return [p.getX(i), p.getY(i), p.getZ(i)]
}

export function surfaceNormal(
	geometry: BufferGeometry,
	point: BodyPoint
): BodyPoint {
	const i = closestVertex(geometry, point)
	const n = geometry.getAttribute('normal')
	return [n.getX(i), n.getY(i), n.getZ(i)]
}

export function depthOffset(depth: number) {
	return depth > 0 ? depth * 0.028 : depth * 0.012
}

// Only the anchor and signed depth belong in session state. Derive the same
// shape center in model space for screen picking and display.
export function markerPosition(
	geometry: BufferGeometry,
	{ position, depth }: Pick<Feeling, 'position' | 'depth'>
): BodyPoint {
	if (!position) return [0, 0, 0]
	if (!depth) return position
	const [x, y, z] = position
	const [nx, ny, nz] = surfaceNormal(geometry, position)
	const d = depthOffset(depth)
	return [x + nx * d, y + ny * d, z + nz * d]
}
