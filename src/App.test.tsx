// @vitest-environment jsdom
import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import App from './App'

// Native rendering is covered separately by the pointer/touch walkthrough.
vi.mock('./components/scene/Scene', () => ({ default: () => null }))
beforeAll(() => {
	HTMLDialogElement.prototype.showModal = function () {
		this.open = true
	}
	HTMLDialogElement.prototype.close = function () {
		this.open = false
	}
})
afterEach(() => {
	cleanup()
	sessionStorage.clear()
})
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const change = (field: string, value: string) =>
	fireEvent.change(screen.getByLabelText(field), { target: { value } })
function start() {
	render(<App />)
	click('Settings')
	fireEvent.click(screen.getByLabelText('Show interactive 3D'))
	click('Close')
}
test('a word, a body mark, and an exact color can be added in any order', () => {
	start()
	click('Name')
	change('Feeling name', 'A little tug')
	click('Browse all names')
	change('Search words or meanings', 'wistful')
	click(/^Wistful/)
	click('Back to my feeling')
	click('Body')
	change('Body location', 'Chest')
	change('Depth', '-6')
	click('Color')
	click('Mix your own')
	fireEvent.change(within(screen.getByRole('dialog')).getByRole('textbox'), {
		target: { value: '#7a15b3' },
	})
	click('Use color')
	click('Ring')
	click('Place on body')
	expect((screen.getByLabelText('Depth') as HTMLInputElement).value).toBe('-6')
	click('Name it')
	expect(
		(screen.getByLabelText('Feeling name') as HTMLInputElement).value
	).toBe('A little tug')
	expect(button('Wistful').getAttribute('aria-pressed')).toBe('true')
	click('Put it into words')
	click('Use this')
	const text = (
		screen.getByLabelText('Your description') as HTMLTextAreaElement
	).value
	expect(text).toMatch(/chest.*A little tug.*wistful/)
	expect(sessionStorage.length).toBe(0)
})
test('words survive switching paths, and explicit tab storage can be cleared', () => {
	start()
	click('Explore')
	click(/^Discover/)
	fireEvent.click(screen.getByText('Start with a thought or story'))
	change('Your story', 'I want to leave but I want to stay.')
	const answer = 'I may want a little more time.'
	fireEvent.change(screen.getByPlaceholderText('Whatever comes to mind…'), {
		target: { value: answer },
	})
	click('Body')
	change('Body location', 'Back')
	click('Settings')
	fireEvent.click(screen.getByLabelText('Keep on reload in this tab'))
	click('Close')
	cleanup()
	start()
	click('Body')
	expect(
		(screen.getByLabelText('Body location') as HTMLSelectElement).value
	).toBe('Back')
	click('Explore')
	click(/^Articulate/)
	click('Use this')
	expect(
		(screen.getByLabelText('Your description') as HTMLTextAreaElement).value
	).toContain(answer)
	click('Settings')
	click('Clear session')
	click('Clear session')
	expect(sessionStorage.length).toBe(0)
	expect(button('My feelings')).toBeTruthy()
})
