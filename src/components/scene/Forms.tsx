import { useFrame } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import { Color, type Mesh, type ShaderMaterial } from 'three'
import { fallbackColor } from '../../lib/colors'
import { type Feeling, forms } from '../../lib/session'
import { orbFragment, orbVertex } from '../../lib/three/Orb'
import { makeSketch } from '../../lib/three/sketch'

export function FormMesh({
	feeling,
	marker = false,
	active = false,
	time,
}: {
	feeling: Feeling
	marker?: boolean
	active?: boolean
	time: RefObject<number>
}) {
	const material = useRef<ShaderMaterial>(null)
	const mesh = useRef<Mesh>(null)
	const { color, form, texture, size, intensity } = feeling
	const outline = feeling.outline
	const sketch = useMemo(
		() => (form === 'Draw' && outline ? makeSketch(outline, marker) : null),
		[form, outline, marker]
	)
	useEffect(() => () => sketch?.dispose(), [sketch])
	const uniforms = useMemo(
		() => ({
			uNoise: { value: texture / (form === 'Draw' ? 22 : 10) },
			uBrightness: { value: 1 },
			uColor: { value: new Color(color ?? fallbackColor) },
			uTime: { value: 0 },
			uForm: { value: forms.indexOf(form ?? 'Orb') },
		}),
		[color, form, texture]
	)
	useFrame(() => {
		if (!material.current || !mesh.current) return
		const power = (intensity ?? 4) / 10
		const pulse = Math.sin(time.current * (1 + power * 2))
		const u = material.current.uniforms
		u.uTime.value = time.current
		u.uBrightness.value = 0.76 + 0.54 * power + power * 0.13 * pulse
		mesh.current.scale.setScalar(
			(marker ? 0.034 + 0.006 * size : 0.45 + 0.039 * size) *
				(1 + pulse * power * 0.08)
		)
		if (form === 'Draw') mesh.current.scale.z *= 0.15 + 0.17 * feeling.thickness
	})
	return (
		<mesh ref={mesh} renderOrder={marker ? (active ? 4 : 3) : 1}>
			{sketch ? (
				<primitive attach="geometry" object={sketch} />
			) : form === 'Ring' ? (
				<torusGeometry
					args={[0.75, 0.28, marker ? 14 : 52, marker ? 40 : 144]}
				/>
			) : (
				<sphereGeometry args={marker ? [1, 44, 32] : [1, 128, 96]} />
			)}
			<shaderMaterial
				ref={material}
				uniforms={uniforms}
				vertexShader={orbVertex}
				fragmentShader={orbFragment}
				transparent
			/>
		</mesh>
	)
}
