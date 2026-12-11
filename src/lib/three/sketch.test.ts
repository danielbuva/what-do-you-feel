import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { makeSketch } from './sketch'

const bent: [number, number][] = [
	[0, 0],
	[110, 0],
	[110, 34],
	[40, 34],
	[40, 110],
	[0, 110],
]

it('keeps front-facing concavities at both resolutions and flips SVG y', () => {
	for (const marker of [true, false]) {
		const geometry = makeSketch(bent, marker)
		const mesh = new Mesh(geometry)
		const hit = (x: number, y: number) =>
			new Raycaster(
				new Vector3(x, y, 3),
				new Vector3(0, 0, -1)
			).intersectObject(mesh)
		expect(hit(0.38, 0.45)[0].point.z).toBeGreaterThan(0.05)
		expect(hit(0.38, -0.45)).toHaveLength(0)
		expect(hit(-0.45, -0.45)[0].point.z).toBeGreaterThan(0.05)
		expect(geometry.boundingSphere?.radius).toBeCloseTo(1)
		expect(geometry.boundingBox?.getCenter(new Vector3()).length()).toBeCloseTo(
			0
		)
	}
})

it('welds both sides even on a stroke that doubles back or crosses itself', () => {
	const mesh = makeSketch(
		[
			[0, 0],
			[1, 1],
			[1, 1],
			[0, 1],
			[1, 0],
		],
		false
	)
	expect(mesh.getAttribute('normal').array.every(Number.isFinite)).toBe(true)
	const edges = new Map<string, number>()
	const indices = mesh.getIndex()?.array ?? []
	expect(indices.length).toBeGreaterThan(0)
	for (let i = 0; i < indices.length; i++) {
		const a = indices[i]
		const b = indices[i % 3 === 2 ? i - 2 : i + 1]
		const key = [Math.min(a, b), Math.max(a, b)].join(',')
		edges.set(key, (edges.get(key) ?? 0) + 1)
	}
	expect(new Set(edges.values())).toEqual(new Set([2]))
	const shape = new Mesh(mesh)
	const hit = (x: number, y: number) =>
		new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(
			shape
		)
	expect(hit(0, 0.4).length).toBeGreaterThan(0)
	expect(hit(0, -0.4).length).toBeGreaterThan(0)
	expect(hit(0.4, 0)).toHaveLength(0)
})

it('uses a cheaper marker geometry and stays finite on invalid inputs', () => {
	const large = makeSketch(bent, false)
	const small = makeSketch(bent, true)
	expect(small.getAttribute('position').count).toBeLessThan(
		large.getAttribute('position').count / 4
	)
	for (const sample of [
		[],
		[
			[0, 0],
			[0, 0],
			[0, 0],
		],
		[
			[1, 0],
			[1, 1],
			[1, 2],
		],
	] as [number, number][][]) {
		const pos = makeSketch(sample, true).getAttribute('position')
		expect(pos.count).toBeGreaterThan(0)
		expect(pos.array.every(Number.isFinite)).toBe(true)
	}
})
