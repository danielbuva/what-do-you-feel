import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { HexColorPicker } from 'react-colorful'
import { type Finish, describe, fallbackColor, swatch } from '../lib/colors'

export default function PickAColor({
	color,
	finish,
	choose,
}: { color: string | null; finish: Finish; choose: (hex: string) => void }) {
	const [hex, setHex] = useState(color ?? fallbackColor)
	const valid = /^#[a-f0-9]{6}$/i.test(hex)
	return (
		<>
			<h2>Mix your own</h2>
			<HexColorPicker color={valid ? hex : fallbackColor} onChange={setHex} />
			<label className="row">
				Hex
				<input
					className="hex"
					value={hex}
					maxLength={7}
					spellCheck={false}
					onChange={(e) => setHex(`#${e.target.value.replace(/^#/, '')}`)}
				/>
				{valid ? (
					<>
						<span className="dot" style={{ background: hex }} />
						{describe(hex)}
					</>
				) : (
					<span className="hint">Six hex digits</span>
				)}
			</label>
			<div className="swatches">
				{[
					...Array.from({ length: 20 }, (_, i) =>
						swatch((i % 10) * 36, i < 10 ? 0 : 0.45, finish)
					),
					'#ffffff',
					'#c5c5c5',
					'#888888',
					'#454545',
					'#000000',
					'#debd94',
					'#af8059',
					'#79462c',
					'#572816',
					'#37201d',
				].map((c) => (
					<button
						key={c}
						className="chip"
						type="button"
						aria-label={`${describe(c)} ${c}`}
						style={{ background: c }}
						aria-pressed={hex === c}
						onClick={() => setHex(c)}
					/>
				))}
			</div>
			<button
				className="primary"
				type="button"
				disabled={!valid}
				onClick={() => choose(hex.toLowerCase())}
			>
				Use color <ArrowRight />
			</button>
		</>
	)
}
