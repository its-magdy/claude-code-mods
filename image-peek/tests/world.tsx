// What the suites share above the machine: the sample picture, the session's
// stored values kept in memory, and the events the person and the engine raise.

import type { On, PromptChangeInput } from 'claude-code'
import type { TestBody } from 'claude-code/testing'

import type { PeekImage } from '../types'
import { IMAGES_SHAPE } from '../hooks/pictures'

export type $ = Parameters<TestBody>[0]

/** The folder of the machine's session on macOS, with its default environment. */
export const DIR = '/t/claude-image-peek/sess-1'

export const SHOT: PeekImage = {
  id: 'msg-1-1',
  n: 1,
  path: `${DIR}/msg-1-1.png`,
  thumb: `${DIR}/msg-1-1.thumb.png`,
  small: `${DIR}/msg-1-1.small.png`,
  width: 800,
  height: 400,
  source: 'transcript',
  stage: 'stored',
  messageId: 'msg-1',
  promptText: 'fix the margin in [Image #1]',
  addedAt: 1,
}

/** The session's stored values, in memory, the image list seeded with `images`. */
export function memory(on: On, images: PeekImage[] = []) {
  const stored = new Map<string, unknown>()
  // With its shape tag, as the atom's `{ shape }` writes it.
  const setList = (list: PeekImage[]) => void stored.set('images', { shape: IMAGES_SHAPE, value: list })
  setList(images)
  let version = 1
  on('state.get', (_, e) => ({ value: { value: stored.get(e.key), version } }))
  on('state.set', (_, e) => {
    stored.set(e.key, e.value)
    return { value: { isSet: true, version: ++version } }
  })
  return { stored, setList, list: () => (stored.get('images') as { value: PeekImage[] }).value }
}

/** The engine's own drawing of a row or the band, which the mod adds to. */
export function engineRow(on: On) {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine row</Text>
  })
}

/** Runs `/peek` with `args`; resolves to what it answers. */
export const peek = async ($: $, args: string) =>
  ((await $.command.run({ command: 'peek', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })) as { text?: string }).text

/**
 * Raises `prompt.change` as the engine does when it puts a placeholder in the
 * box itself. The kit dispatches it through every hook, though the type of
 * its `$` lists only the calls a plugin can make.
 */
export const promptChange = ($: $, text: string) =>
  ($.prompt as unknown as { change: (e: PromptChangeInput) => Promise<unknown> }).change({ text, cursor: text.length, origin: { kind: 'engine' } })
