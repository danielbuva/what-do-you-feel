import { Canvas } from '@react-three/fiber'
import { useCallback, useRef } from 'react'
import type { Finish } from '../../lib/colors'
import type { Feeling, Point } from '../../lib/session'
import Experience from './Experience'

export type SceneProps = {
	scene: 'sphere' | 'orb' | 'body'
	finish: Finish
	feeling: Feeling
	feelings: Feeling[]
	still: boolean
	orient: { back: boolean } | null
	reset: number
	zoom: number
	breathStart: number | null
	reading: boolean
	onColor: (color: string) => void
	onSelect: (id: number) => void
	onPlace: (point: Point, id?: number) => void
	onHover: (color: string | null) => void
	onFail: () => void
}

export default function Scene(props: SceneProps) {
	const { onFail } = props
	const element = useRef<HTMLCanvasElement>(null)
	const bind = useCallback(
		(canvas: HTMLCanvasElement | null) => {
			element.current?.removeEventListener('webglcontextlost', onFail)
			element.current = canvas
			canvas?.addEventListener('webglcontextlost', onFail)
		},
		[onFail]
	)
	return (
		<Canvas
			ref={bind}
			camera={{ position: [0, 0, 3.4], fov: 37, near: 0.1, far: 12 }}
			dpr={[1, 1.75]}
			gl={{ alpha: true, antialias: true }}
			frameloop="demand"
		>
			<Experience {...props} />
		</Canvas>
	)
}
