import { readFileSync } from 'node:fs'
import { Mesh, Raycaster, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { makeBody, regionAt, regions } from './body'

afterEach(() => {
	vi.unstubAllGlobals()
})

it('maps each keyboard landmark to a reachable point on the real mesh', async () => {
	vi.stubGlobal(
		'fetch',
		async (path: string) => new Response(readFileSync(`public${path}`))
	)
	const body = new Mesh(await makeBody())
	body.geometry.computeBoundingBox()
	expect(body.geometry.boundingBox?.max.y).toBe(1)
	expect(body.geometry.boundingBox?.min.y).toBe(-1)

	for (const [name, [x, y, z]] of Object.entries(regions)) {
		const side = Math.sign(z)
		const ray = new Raycaster(new Vector3(x, y, side), new Vector3(0, 0, -side))
		const hit = ray.intersectObject(body)[0]
		expect(hit?.point.z, name).toBeCloseTo(z, 4)
		expect(regionAt(hit.point.toArray()), name).toBe(name)
	}
})

it('rejects unavailable geometry so the caller can show the list', async () => {
	vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }))
	await expect(makeBody()).rejects.toThrow('Body model unavailable')
})
