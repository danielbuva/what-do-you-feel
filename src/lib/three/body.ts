import type { BufferGeometry } from 'three'

export type BodyPoint = [number, number, number]

// Model-local coordinates. Left is the person's left, regardless of camera
// orientation. These landmarks sit on the same surface a pointer can reach.
export const regions: Record<string, BodyPoint> = {
	Head: [0, 0.91, 0.12939],
	Jaw: [0, 0.768, 0.12811],
	Neck: [0, 0.705, 0.06616],
	'Left shoulder': [0.19, 0.598, 0.0649],
	'Right shoulder': [-0.19, 0.598, 0.06491],
	Chest: [0, 0.47, 0.13905],
	Back: [0, 0.455, -0.08437],
	Belly: [0, 0.215, 0.1433],
	'Left arm': [0.296, 0.251, 0.03898],
	'Right arm': [-0.296, 0.251, 0.03911],
	'Left hand': [0.34, -0.066, 0.0645],
	'Right hand': [-0.34, -0.066, 0.06493],
	Hips: [0.05, 0.02, 0.12389],
	'Left leg': [0.14, -0.362, 0.08014],
	'Right leg': [-0.14, -0.362, 0.08057],
	'Left foot': [0.153, -0.95, 0.07566],
	'Right foot': [-0.153, -0.95, 0.07545],
}

export function regionAt([x, y, z]: BodyPoint): string {
	const side = x > 0 ? 'Left' : 'Right'
	const width = Math.abs(x)
	if (y > 0.74) return y < 0.81 && z > 0.055 ? 'Jaw' : 'Head'
	if (y > 0.665) return 'Neck'
	if (y > 0.52 && width > 0.135) return `${side} shoulder`
	if (width > (y > 0.29 ? 0.19 : 0.25)) {
		return `${side} ${y < 0.012 ? 'hand' : 'arm'}`
	}
	if (y < -0.88) return `${side} foot`
	if (y < -0.11) return `${side} leg`
	if (y < 0.1) return 'Hips'
	if (z < 0) return 'Back'
	return y < 0.335 ? 'Belly' : 'Chest'
}

export async function makeBody(): Promise<BufferGeometry> {
	const response = await fetch('/body.bin')
	if (!response.ok) throw new Error('Body model unavailable')

	// scripts/prepare-body.py writes a vertex count, signed XYZ coordinates
	// and unsigned quad indices, each in 16 bits. Expand only on entering 3D.
	const data = new DataView(await response.arrayBuffer())
	const count = data.getUint16(0, true)
	const offset = 2 + count * 6
	const quads = (data.byteLength - offset) / 8
	if (!count || !Number.isInteger(quads) || quads <= 0) {
		throw new Error('Invalid body model')
	}
	const positions = new Float32Array(count * 3)
	for (let i = 0; i < positions.length; i++) {
		positions[i] = data.getInt16(2 + i * 2, true) / 32767
	}
	const indices = new Uint16Array(quads * 6)
	for (let i = 0; i < quads; i++) {
		const start = offset + i * 8
		const a = data.getUint16(start, true)
		const b = data.getUint16(start + 2, true)
		const c = data.getUint16(start + 4, true)
		const d = data.getUint16(start + 6, true)
		indices.set([a, b, c, a, c, d], i * 6)
	}
	const { BufferAttribute, BufferGeometry } = await import('three')
	const geometry = new BufferGeometry()
	geometry.setAttribute('position', new BufferAttribute(positions, 3))
	geometry.setIndex(new BufferAttribute(indices, 1))
	geometry.computeVertexNormals()
	return geometry
}
