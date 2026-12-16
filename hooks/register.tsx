import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'barre-usage', key: 'limits' } as const, [], {
  shape: 'limits-1',
})
const now = atom({ plugin: 'barre-usage', key: 'now' } as const, 0)
const isOpen = atom({ plugin: 'barre-usage', key: 'isOpen' } as const, false)

// Shared by every session on this computer, so they all show the latest figures.
const STORE_KEY = 'limits'
const MINUTE = 60_000
const POPUP_CELLS = 46

const WINDOWS = [
  { kind: 'five_hour', short: '5h', name: 'Limite 5 h' },
  { kind: 'seven_day', short: 'W', name: 'Semaine' },
] as const

const resetTime = (limit: Limit) =>
  limit.resetsAt === undefined ? NaN : Date.parse(limit.resetsAt)

/** Of two readings of one window, the later: usage only grows until a reset. */
const latest = (a: Limit, b: Limit) => {
  const gap = resetTime(a) - resetTime(b)
  if (Math.abs(gap) > MINUTE) {
    return gap > 0 ? a : b
  }

  return a.percentUsed >= b.percentUsed ? a : b
}

const merge = (live: readonly Limit[], stored: readonly Limit[]) => {
  const kinds = [...new Set([...live, ...stored].map(one => one.kind))]

  return kinds.map(kind => {
    const a = live.find(one => one.kind === kind)
    const b = stored.find(one => one.kind === kind)

    return (a && b ? latest(a, b) : (a ?? b)) as Limit
  })
}

const countdown = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  if (days > 0) {
    return `${days} j ${hours} h`
  }

  return hours > 0 ? `${hours} h ${String(rest).padStart(2, '0')}` : `${rest} min`
}

/** The share used, as the app's own ring shows it, to the nearest quarter. */
const ring = (used: number) => {
  if (used <= 0) {
    return '○'
  }

  return used >= 95 ? '●' : (['◔', '◑', '◕'][Math.round(used / 25) - 1] ?? (used < 50 ? '◔' : '◕'))
}

const view = (list: readonly Limit[], at: number) =>
  WINDOWS.map(({ kind, short, name }) => {
    const limit = list.find(one => one.kind === kind)
    if (limit === undefined) {
      return { short, name, used: null, wait: NaN }
    }
    const wait = resetTime(limit) - at
    const used = wait <= 0 ? 0 : Math.round(Math.min(100, Math.max(0, limit.percentUsed)))

    return { short, name, used, wait }
  })

const stored = async ($: EngineInterface) =>
  ((await $.store.get(STORE_KEY)) as Limit[] | undefined) ?? []

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const refresh = async (live: readonly Limit[]) => {
      const list = merge(live, await stored($))
      const at = await $.clock.now()
      // An empty store says nothing: what is on screen stays.
      if (list.length > 0) {
        await update($, limits, () => list)
      }
      await update($, now, () => at)
    }

    await refresh((await $.session.usage()).rateLimits)
    $.clock.every(MINUTE, () => void refresh([]))

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      const list: Limit[] = e.rateLimits.map(one => ({ ...one }))
      const at = await $.clock.now()
      await $.store.set(STORE_KEY, list)
      await update($, limits, () => list)
      await update($, now, () => at)
    }

    return next(e)
  })

  // The right of the line under the prompt, by the model's name. The desktop
  // keeps one line of Text and Buttons there, so the rings are characters.
  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const windows = view(await read($, limits), await read($, now))
    const label = windows
      .map(({ short, used }) => (used === null ? `${short} …` : `${short} ${ring(used)} ${used}%`))
      .join(' │ ')

    if (e.surface !== 'desktop') {
      return next({ ...e, props: { ...e.props, modes: [...e.props.modes, label] } })
    }

    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Button key="usage" label={label} plain onPress={() => update($, isOpen, open => !open)}>
          <Text color="text">{label}</Text>
        </Button>
        {await next(e)}
      </Box>
    )
  })

  on('prompt.submit', async ($, e, next) => {
    await update($, isOpen, () => false)

    return next(e)
  })

  // The detail, shown by a press on the rings: a cell of no width beside the
  // prompt, from which a popup floats over the conversation and moves nothing.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || !(await read($, isOpen))) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const windows = view(await read($, limits), await read($, now))

    return (
      <Box width={0}>
        <Box
          position="absolute"
          anchor="above"
          right={0}
          width={Math.min(POPUP_CELLS, e.props.floatColumns)}
          flexDirection="column"
          rowGap={1}
          borderStyle="round"
          backgroundColor="clawd_background"
        >
          <Text dimColor>Limites d'usage du forfait</Text>
          {windows.map(({ name, used, wait }) => (
            <Box flexDirection="column" rowGap={0.4}>
              <Box flexDirection="row" justifyContent="space-between" columnGap={2}>
                <Text>{name}</Text>
                <Text dimColor>
                  {used === null
                    ? 'en attente'
                    : wait <= 0
                      ? 'réinitialisé  0%'
                      : Number.isNaN(wait)
                        ? `${used}%`
                        : `Réinit. dans ${countdown(wait)}  ${used}%`}
                </Text>
              </Box>
              <Box width="100%" height={0.3} backgroundColor="promptBorderShimmer">
                <Box
                  width={`${used ?? 0}%`}
                  height={0.3}
                  backgroundColor={(used ?? 0) >= 90 ? 'error' : 'rate_limit_fill'}
                />
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    )
  })
}
