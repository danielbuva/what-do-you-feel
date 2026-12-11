import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { makeBody, regionAt, regions } from './body'
import { markerPosition, nearestPoint } from './bodyPoints'

async function model() {
	vi.stubGlobal(
		'fetch',
		async () => new Response(readFileSync('public/body.bin'))
	)
	return makeBody()
}
afterEach(() => {
	vi.unstubAllGlobals()
})

it('snaps surface picks to an actual particle in the selected region', async () => {
	const geometry = await model()
	for (const [name, anchor] of Object.entries(regions)) {
		const point = nearestPoint(geometry, anchor)
		expect(regionAt(point), name).toBe(name)
		expect(nearestPoint(geometry, point)).toEqual(point)
		expect(
			new Vector3(...anchor).distanceTo(new Vector3(...point))
		).toBeLessThan(0.02)
	}
})

it('raises and buries a shape relative to its own side without moving its anchor', async () => {
	const geometry = await model()
	for (const name of ['Chest', 'Back']) {
		const position = nearestPoint(geometry, regions[name])
		const anchor = new Vector3(...position)
		const place = (depth: number) =>
			new Vector3(...markerPosition(geometry, { position, depth }))
		const raised = place(10)
		const lowered = place(-10)
		expect(place(0)).toEqual(anchor)
		expect(raised.distanceTo(anchor)).toBeCloseTo(0.28)
		expect(lowered.distanceTo(anchor)).toBeCloseTo(0.12)
		expect(raised.distanceTo(lowered)).toBeCloseTo(0.4)
		expect(Math.sign(raised.z - lowered.z)).toBe(name === 'Back' ? -1 : 1)
		expect(position).toEqual(anchor.toArray())
	}
})
