import { expect, mock, test } from 'claude-code/testing'

const FOOT = {
  plugin: 'barre-usage',
  component: 'SessionMode',
  surface: 'desktop',
  requestId: 'session-mode',
  props: { modes: [] },
} as const
const POPUP = {
  plugin: 'barre-usage',
  component: 'BesidePrompt',
  surface: 'desktop',
  requestId: 'site:beside-prompt',
  props: { maxColumns: 30, floatColumns: 120, floatRows: 14, isWorking: false, view: {} },
} as const
const TITLE = { type: 'Text', text: /^Limites d'usage/ } as const
const NOW = Date.parse('2026-12-16T23:00:00Z')
const LIMITS = [
  { kind: 'five_hour', percentUsed: 14, resetsAt: '2026-12-17T01:50:00Z' },
  { kind: 'seven_day', percentUsed: 92, resetsAt: '2026-12-19T15:00:00Z' },
]
const usage = (rateLimits: typeof LIMITS) => ({
  value: { startedAt: NOW, context: { window: 200000 }, rateLimits },
}) as never

test('les anneaux ouvrent et ferment le détail', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  on('prompt.submit', (_, e) => ({ text: e.text }))
  mock.store(on)
  on('session.usage', () => usage(LIMITS))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const foot = await $.ui.mount(FOOT)
  expect((await foot.find({ key: 'usage' }))?.props.label).toBe('5h ◔ 14% │ W ◕ 92%')

  expect((await foot.find({ type: 'Text', text: /^5h/ }))?.props.color).toBe('text')

  const card = await $.ui.mount(POPUP)
  expect(await card.find(TITLE)).toBeUndefined()
  await foot.press({ key: 'usage' })
  expect(await card.find(TITLE)).toBeDefined()
  expect(await card.find({ type: 'Text', text: /dans 2 h 50  14%/ })).toBeDefined()
  expect(await card.find({ type: 'Text', text: /dans 2 j 16 h  92%/ })).toBeDefined()

  await clock.advance(60_000 * 60)
  expect(await card.find({ type: 'Text', text: /dans 1 h 50/ })).toBeDefined()
  await clock.advance(60_000 * 120)
  expect((await foot.find({ key: 'usage' }))?.props.label).toBe('5h ○ 0% │ W ◕ 92%')

  await foot.press({ key: 'usage' })
  expect(await card.find(TITLE)).toBeUndefined()

  await foot.press({ key: 'usage' })
  expect(await card.find(TITLE)).toBeDefined()
  await $.prompt.submit({ text: 'bonjour' })
  expect(await card.find(TITLE)).toBeUndefined()
  await card.unmount()
  await foot.unmount()
})

test('une nouvelle session reprend les derniers chiffres connus', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on, { limits: LIMITS })
  on('session.usage', () => usage([]))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const foot = await $.ui.mount(FOOT)
  expect((await foot.find({ key: 'usage' }))?.props.label).toBe('5h ◔ 14% │ W ◕ 92%')
  await foot.unmount()
})

test('sans chiffres, le dit', async ($, on) => {
  mock.clock(on, { now: NOW })
  mock.store(on)
  on('session.usage', () => usage([]))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const foot = await $.ui.mount(FOOT)
  expect((await foot.find({ key: 'usage' }))?.props.label).toBe('5h … │ W …')
  await foot.unmount()
})
