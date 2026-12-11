import { useFrame } from '@react-three/fiber'
import { type RefObject, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Object3D, Vector3 } from 'three'
import { type Finish, swatch } from '../../lib/colors'
import { beadFragment, beadVertex } from '../../lib/three/BreathingMaterial'

const count = 1220
// Fibonacci shell retained from the first prototype. Use the pole axis for
// lightness instead of using the same hue on both sides of the projection.
export const beads = Array.from({ length: count }, (_, i) => {
	const phi = Math.acos(1 - (2 * i) / (count - 1))
	const theta = (i * Math.PI * (1 + Math.sqrt(5))) % (Math.PI * 2)
	const center = new Vector3(
		Math.cos(theta) * Math.sin(phi),
		Math.sin(theta) * Math.sin(phi),
		Math.cos(phi)
	)
	const hue = (242 + (theta * 180) / Math.PI + 360) % 360
	return {
		center,
		hue,
		y: 0.24 * center.z + 0.76 * Math.sign(center.z) * Math.abs(center.z) ** 6,
		radius: 0.0405 + 0.003 * Math.sin(i * 87),
	}
})
export function SphereOfColors({
	finish,
	hovered,
	solid,
	time,
	opacity,
}: {
	finish: Finish
	hovered: number
	solid: boolean
	time: RefObject<number>
	opacity: RefObject<number>
}) {
	const mesh = useRef<InstancedMesh>(null)
	const uniforms = useMemo(
		() => ({
			uTime: { value: 0 },
			uHovered: { value: -1 },
			uOpacity: { value: 1 },
		}),
		[]
	)
	useLayoutEffect(() => {
		const object = mesh.current
		if (!object) return
		const dummy = new Object3D()
		const color = new Color()
		beads.forEach(({ center, hue, y, radius }, i) => {
			dummy.position.copy(center)
			dummy.scale.setScalar(radius)
			dummy.updateMatrix()
			object.setMatrixAt(i, dummy.matrix)
			object.setColorAt(i, color.set(swatch(hue, y, finish)))
		})
		object.instanceMatrix.needsUpdate = true
		if (object.instanceColor) object.instanceColor.needsUpdate = true
	}, [finish])
	useFrame(() => {
		uniforms.uTime.value = time.current
		uniforms.uHovered.value = hovered
		uniforms.uOpacity.value = opacity.current
	})
	return (
		<instancedMesh ref={mesh} args={[undefined, undefined, count]}>
			<planeGeometry args={[2, 2]} />
			<shaderMaterial
				depthWrite={solid}
				uniforms={uniforms}
				vertexShader={beadVertex}
				fragmentShader={beadFragment}
				transparent
			/>
		</instancedMesh>
	)
}
