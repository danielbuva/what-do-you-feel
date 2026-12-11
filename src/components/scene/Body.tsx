import { useFrame } from '@react-three/fiber'
import { type RefObject, useMemo, useRef } from 'react'
import {
	type BufferGeometry,
	type Group,
	type LineSegments,
	type Mesh,
	type ShaderMaterial,
	Vector3,
} from 'three'
import type { Feeling } from '../../lib/session'
import { depthOffset, surfaceNormal } from '../../lib/three/bodyPoints'
import { FormMesh } from './Forms'

// A barely visible depth-writing silhouette hides the far-side particles and
// lets a pointer hit the spaces between them.
const surfaceVertex = /* glsl */ `
varying float rim;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  float facing = dot(normalize(normalMatrix * normal), normalize(-mv.xyz));
  rim = pow(1. - clamp(facing, 0., 1.), 2.);
  gl_Position = projectionMatrix * mv;
}`
const surfaceFragment = /* glsl */ `
varying float rim;
void main() {
  gl_FragColor = vec4(.51, .55, .96, .09 + .18 * rim);
}`

const starsVertex = /* glsl */ `
uniform float uTime;
uniform float uHeight;
varying vec4 tint;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vec3 n = normalize(normalMatrix * normal);
  float facing = dot(n, normalize(-mv.xyz));
  float seed = fract(52.982 * fract(dot(position, vec3(23.963, 61.832, 47.179))));
  float breath = sin(uTime * 1.08 + position.y * 4. + 2. * seed);
  float light = smoothstep(-.42, 1., dot(n, normalize(vec3(-.68,.8,.43))));
  float glint = pow(seed, 6.);
  vec3 color = mix(vec3(.47,.56,1.), vec3(.84,.79,1.), light);
  color = mix(color, vec3(1.,.78,.66), smoothstep(.35,.96,dot(n,normalize(vec3(.88,.6,.15)))));
  color += .14 * glint;
  float fade = smoothstep(-.03,.22,facing);
  tint = vec4(color, (.48 + .33 * light + .21 * seed + .065 * breath) * fade);
  // A small depth bias keeps a sprite's edges above its own sloping surface.
  mv.z += .012;
  gl_Position = projectionMatrix * mv;
  float scale = length(modelViewMatrix[1].xyz);
  float pixels = uHeight * projectionMatrix[1][1] * .5 * scale / -mv.z;
  gl_PointSize = max(2., pixels * (.015 + .006*seed + .009*glint + .001*breath));
}`
const starsFragment = /* glsl */ `
varying vec4 tint;
void main() {
  vec2 p = 2. * gl_PointCoord - 1.;
  float r = dot(p,p);
  float alpha = (1. - smoothstep(.045,.19,r)) + .27 * exp(-4.*r);
  gl_FragColor = vec4(tint.rgb, tint.a * min(1.,alpha));
}`

type BodyProps = {
	geometry: BufferGeometry
	mesh: RefObject<Mesh | null>
	feelings: Feeling[]
	active: number
	time: RefObject<number>
}

export function Body({ geometry, mesh, feelings, active, time }: BodyProps) {
	const material = useRef<ShaderMaterial>(null)
	const uniforms = useMemo(
		() => ({ uTime: { value: 0 }, uHeight: { value: 1 } }),
		[]
	)
	useFrame(({ gl }) => {
		if (!material.current) return
		material.current.uniforms.uTime.value = time.current
		material.current.uniforms.uHeight.value = gl.domElement.height
	})
	return (
		<>
			<mesh ref={mesh} geometry={geometry}>
				<shaderMaterial
					vertexShader={surfaceVertex}
					fragmentShader={surfaceFragment}
					transparent
					depthWrite
				/>
			</mesh>
			<points renderOrder={1}>
				{/* Share attributes and drop the triangle index so each star draws once. */}
				<bufferGeometry attributes={geometry.attributes} />
				<shaderMaterial
					ref={material}
					uniforms={uniforms}
					vertexShader={starsVertex}
					fragmentShader={starsFragment}
					transparent
					depthWrite={false}
				/>
			</points>
			{feelings.map(
				(f) =>
					f.position && (
						<Marker
							key={f.id}
							geometry={geometry}
							f={f}
							time={time}
							active={active === f.id}
						/>
					)
			)}
		</>
	)
}

const tether = new Float32Array([0, 0, 0, 1, 1, 1])

function Marker({
	geometry,
	f,
	time,
	active,
}: Pick<BodyProps, 'geometry' | 'time'> & { f: Feeling; active: boolean }) {
	const anchor = useRef<Group>(null)
	const shape = useRef<Group>(null)
	const line = useRef<LineSegments>(null)
	const normal = useMemo(() => new Vector3(), [])
	const previous = useMemo(
		() => new Vector3(Number.POSITIVE_INFINITY, 0, 0),
		[]
	)
	const towardCamera = useMemo(() => new Vector3(), [])
	useFrame(({ camera }) => {
		const group = anchor.current
		if (!group || !shape.current) return
		// Drag previews change the anchor before committing it to the session.
		if (!previous.equals(group.position)) {
			normal.fromArray(surfaceNormal(geometry, group.position.toArray()))
			previous.copy(group.position)
		}
		shape.current.position
			.copy(normal)
			.multiplyScalar(depthOffset(f.depth ?? 0))
		line.current?.scale.copy(shape.current.position)
		group.worldToLocal(towardCamera.copy(camera.position))
		// Draw near-side shapes first. The depth test lets particles pass over
		// buried shapes. On the far side the body occludes shapes as usual.
		group.renderOrder = normal.dot(towardCamera) > 0 ? -1 : 0
		shape.current.renderOrder = group.renderOrder
	})
	return (
		<group
			ref={anchor}
			userData={{ id: f.id }}
			position={f.position ?? undefined}
		>
			<group ref={shape}>
				<FormMesh feeling={f} time={time} marker active={active} />
				{active && <Halo size={f.size} />}
			</group>
			{!!f.depth && (
				<>
					<lineSegments ref={line} renderOrder={2}>
						<bufferGeometry>
							<bufferAttribute
								attach="attributes-position"
								args={[tether, 3]}
							/>
						</bufferGeometry>
						<lineBasicMaterial transparent opacity={0.62} />
					</lineSegments>
					<mesh renderOrder={2}>
						<sphereGeometry args={[0.011, 12, 8]} />
						<meshBasicMaterial color="#fff3e6" />
					</mesh>
				</>
			)}
		</group>
	)
}

function Halo({ size }: { size: number }) {
	const ring = useRef<Mesh>(null)
	useFrame(({ camera }) => {
		if (!ring.current?.parent) return
		ring.current.parent
			.getWorldQuaternion(ring.current.quaternion)
			.invert()
			.multiply(camera.quaternion)
	})
	const r = 0.06 + 0.006 * size
	return (
		<mesh ref={ring} renderOrder={5}>
			<ringGeometry args={[r, r + 0.004, 64]} />
			<meshBasicMaterial transparent opacity={0.85} depthWrite={false} />
		</mesh>
	)
}
