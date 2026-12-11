import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
	type BufferGeometry,
	Euler,
	type Group,
	type Mesh,
	Quaternion,
	Raycaster,
	Vector2,
	Vector3,
} from 'three'
import { swatch } from '../../lib/colors'

import { makeBody } from '../../lib/three/body'
import { markerPosition, nearestPoint } from '../../lib/three/bodyPoints'
import { Body } from './Body'
import { FormMesh } from './Forms'
import type { SceneProps } from './Scene'
import { SphereOfColors, beads } from './SphereOfColors'

function rotation(scene: SceneProps['scene']) {
	return scene === 'sphere'
		? new Quaternion().setFromEuler(new Euler(-0.27, -0.33, 0.1))
		: new Quaternion()
}

let loaded: Promise<BufferGeometry> | undefined

export default function Experience({
	scene,
	finish,
	feeling,
	feelings,
	still,
	orient,
	reset,
	zoom,
	breathStart,
	reading,
	onColor,
	onPlace,
	onSelect,
	onHover,
	onFail,
}: SceneProps) {
	const group = useRef<Group>(null)
	const body = useRef<Mesh>(null)
	const [model, setModel] = useState<BufferGeometry>()
	const [hover, setHover] = useState(-1)
	const { camera, gl, invalidate } = useThree()
	const time = useRef(0)
	const previous = useRef(scene)
	const spin = useMemo(
		() => ({
			sphere: rotation('sphere'),
			orb: rotation('orb'),
			body: rotation('body'),
		}),
		[]
	)
	const entrance = useRef({
		from: new Vector3(),
		amount: 1,
		picked: false,
		scale: 1,
	})
	const shell = useRef<Group>(null)
	const opacity = useRef(1)

	useEffect(() => {
		if (scene !== 'body' || model) return
		let cancelled = false
		loaded ??= makeBody()
		loaded
			.then((geometry) => {
				if (!cancelled) setModel(geometry)
			})
			.catch(() => {
				loaded = undefined
				if (!cancelled) onFail()
			})
		return () => {
			cancelled = true
		}
	}, [model, scene, onFail])
	useEffect(() => {
		if (still) return
		const timer = window.setInterval(() => {
			if (!document.hidden) invalidate()
		}, 1000 / 30)
		return () => clearInterval(timer)
	}, [still, invalidate])
	useLayoutEffect(() => {
		const intro = entrance.current
		if (previous.current !== scene) {
			intro.amount =
				scene === 'orb' &&
				previous.current === 'sphere' &&
				intro.picked &&
				!still
					? 0
					: 1
			intro.picked = false
		}
		previous.current = scene
		setHover(-1)
		onHover(null)
	}, [scene, still, onHover])
	// Demand mode also needs a frame for prop-only changes (size, depth, zoom).
	useLayoutEffect(() => {
		if (still) invalidate()
	})
	const lastReset = useRef(reset)
	useLayoutEffect(() => {
		if (lastReset.current === reset) return
		lastReset.current = reset
		spin[scene].copy(rotation(scene))
		invalidate()
	}, [reset, spin, scene, invalidate])
	useLayoutEffect(() => {
		if (!orient) return
		spin.body.setFromAxisAngle(new Vector3(0, 1, 0), orient.back ? Math.PI : 0)
		invalidate()
	}, [orient, spin, invalidate])
	useFrame((_, dt) => {
		const object = group.current
		if (!object) return
		if (!still) time.current += Math.min(dt, 0.08)
		const intro = entrance.current
		intro.amount = still
			? 1
			: Math.min(1, intro.amount + Math.min(dt, 0.05) * 1.9)
		const progress = 1 - (1 - intro.amount) ** 3
		// Keep the original shell in place as a picked bead comes forward.
		if (shell.current) {
			if (scene === 'sphere') intro.scale = zoom
			opacity.current = scene === 'sphere' ? 1 : 1 - progress
			shell.current.visible = opacity.current > 0
			shell.current.quaternion.copy(spin.sphere)
			shell.current.scale.setScalar(
				intro.scale * (scene === 'sphere' ? 1 : 1 + 0.17 * progress)
			)
		}
		const breath =
			breathStart && !still
				? (1 - Math.cos(((performance.now() - breathStart) * Math.PI) / 4000)) *
					0.5
				: 0
		object.position.copy(intro.from).multiplyScalar(1 - progress)
		object.scale.setScalar(
			zoom *
				(0.06 + 0.94 * progress) *
				(1 + breath * (scene === 'body' ? 0.025 : 0.16))
		)
		object.quaternion.copy(spin[scene])
		if (scene === 'body')
			object.scale.x *=
				1 + 0.012 * Math.sin(time.current * 0.98) + 0.055 * breath
	})

	useEffect(() => {
		const node = gl.domElement
		const ray = new Raycaster()
		const pointer = new Vector2()
		const projected = new Vector3()
		const candidate = new Vector3()
		let drag: {
			id: number
			x: number
			y: number
			lastX: number
			lastY: number
			moved: boolean
			marker?: number
		} | null = null
		function pick(e: PointerEvent) {
			const object = group.current
			if (!object) return null
			const rect = node.getBoundingClientRect()
			pointer.set(
				(2 * (e.clientX - rect.left)) / rect.width - 1,
				1 - (2 * (e.clientY - rect.top)) / rect.height
			)
			if (scene === 'sphere') {
				let index = -1
				let best =
					Math.max((0.068 * zoom) / (1 - zoom / 3.4), 21 / rect.width) ** 2
				for (let i = 0; i < beads.length; i++) {
					candidate.copy(beads[i].center).applyQuaternion(object.quaternion)
					if (candidate.z < zoom / 3.4 - 0.015) continue
					projected.copy(candidate).multiplyScalar(zoom).project(camera)
					const d =
						(pointer.x - projected.x) ** 2 + (pointer.y - projected.y) ** 2
					if (d < best) {
						index = i
						best = d
					}
				}
				if (index < 0) return null
				const { hue, y, center } = beads[index]
				return {
					index,
					color: swatch(hue, y, finish),
					center: center.clone().applyMatrix4(object.matrixWorld),
				}
			}
			if (scene !== 'body' || !body.current || reading) return null
			ray.setFromCamera(pointer, camera)
			const hit = ray.intersectObject(body.current, false)[0]
			let closest = Math.max(0.093 * zoom, 30 / rect.width) ** 2
			let marker: number | undefined
			for (const item of feelings) {
				if (!item.position) continue
				candidate.fromArray(item.position).applyMatrix4(object.matrixWorld)
				if (hit && hit.point.z - candidate.z > 0.065) continue
				projected
					.fromArray(markerPosition(body.current.geometry, item))
					.applyMatrix4(object.matrixWorld)
					.project(camera)
				const d =
					(pointer.x - projected.x) ** 2 + (pointer.y - projected.y) ** 2
				if (d < closest) {
					closest = d
					marker = item.id
				}
			}
			const point = hit
				? nearestPoint(
						body.current.geometry,
						object.worldToLocal(hit.point).toArray()
					)
				: undefined
			return { marker, point }
		}
		const clear = () => {
			setHover(-1)
			onHover(null)
			node.style.cursor = 'grab'
		}
		const down = (e: PointerEvent) => {
			if (drag || e.button !== 0) return
			node.setPointerCapture(e.pointerId)
			drag = {
				id: e.pointerId,
				x: e.clientX,
				y: e.clientY,
				lastX: e.clientX,
				lastY: e.clientY,
				moved: false,
				marker: scene === 'body' ? pick(e)?.marker : undefined,
			}
		}
		const move = (e: PointerEvent) => {
			if (!drag) {
				const hit = pick(e)
				setHover(hit?.index ?? -1)
				onHover(hit?.color ?? null)
				node.style.cursor =
					hit?.color || hit?.point || hit?.marker ? 'pointer' : 'grab'
				return
			}
			if (drag.id !== e.pointerId) return
			const dx = e.clientX - drag.lastX
			const dy = e.clientY - drag.lastY
			if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)
				return
			drag.moved = true
			drag.lastX = e.clientX
			drag.lastY = e.clientY
			clear()
			node.style.cursor = 'grabbing'
			if (drag.marker !== undefined) {
				const point = pick(e)?.point
				if (point && body.current) {
					const mark = body.current.parent?.children.find(
						(child) => child.userData.id === drag?.marker
					)
					mark?.position.fromArray(point)
				}
			} else {
				const rate = 4.3 / node.clientWidth
				spin[scene]
					.premultiply(
						new Quaternion().setFromEuler(
							new Euler(scene === 'body' ? 0 : dy * rate, dx * rate, 0)
						)
					)
					.normalize()
			}
			invalidate()
		}
		const up = (e: PointerEvent) => {
			if (!drag || e.pointerId !== drag.id) return
			const start = drag
			drag = null
			clear()
			const hit = pick(e)
			if (start.moved) {
				if (start.marker !== undefined) {
					const mark = body.current?.parent?.children.find(
						(child) => child.userData.id === start.marker
					)
					const old = feelings.find((f) => f.id === start.marker)?.position
					if (mark && old) mark.position.fromArray(old)
					if (e.type === 'pointerup' && hit?.point)
						onPlace(hit.point, start.marker)
					invalidate()
				}
				return
			}
			if (!hit || e.type !== 'pointerup') return
			if (hit.color && hit.center) {
				entrance.current.from.copy(hit.center)
				entrance.current.picked = true
				onColor(hit.color)
			} else if (hit.marker !== undefined) onSelect(hit.marker)
			else if (hit.point) onPlace(hit.point)
		}
		node.addEventListener('pointerdown', down)
		node.addEventListener('pointermove', move)
		node.addEventListener('pointerup', up)
		node.addEventListener('pointercancel', up)
		node.addEventListener('lostpointercapture', up)
		node.addEventListener('pointerleave', clear)
		return () => {
			node.removeEventListener('pointerdown', down)
			node.removeEventListener('pointermove', move)
			node.removeEventListener('pointerup', up)
			node.removeEventListener('pointercancel', up)
			node.removeEventListener('lostpointercapture', up)
			if (drag) {
				if (node.hasPointerCapture(drag.id)) node.releasePointerCapture(drag.id)
				const old = feelings.find((f) => f.id === drag?.marker)?.position
				if (old) {
					body.current?.parent?.children
						.find((c) => c.userData.id === drag?.marker)
						?.position.fromArray(old)
					invalidate()
				}
				node.style.cursor = 'grab'
			}
			node.removeEventListener('pointerleave', clear)
		}
	}, [
		camera,
		gl,
		scene,
		spin,
		zoom,
		finish,
		invalidate,
		feelings,
		onSelect,
		onPlace,
		onColor,
		onHover,
		reading,
	])

	return (
		<>
			<group ref={shell}>
				<SphereOfColors
					finish={finish}
					time={time}
					hovered={hover}
					opacity={opacity}
					solid={scene === 'sphere'}
				/>
			</group>
			<group ref={group}>
				{scene === 'orb' && <FormMesh feeling={feeling} time={time} />}
				{scene === 'body' && model && (
					<Body
						geometry={model}
						active={feeling.id}
						feelings={feelings}
						time={time}
						mesh={body}
					/>
				)}
			</group>
		</>
	)
}
