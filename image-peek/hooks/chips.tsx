// Chips: the "▣ Image N" a picture is clicked by, in the band above the prompt
// and under a sent message. In the fullscreen layout a chip shows its picture
// on hover: it lights the picture's hover scope, which reveals the preview. A
// draft's preview is in the band, above its chip. A sent picture's is a card
// placed over the transcript beside its chip: one in the band would make the
// band taller, and a full transcript would scroll the chip out from under the
// pointer, its click lost. On the main screen (no pointer) small thumbnails
// are drawn inline instead.

import type { EngineInterface, PluginOptions, RenderElement, RenderInput } from 'claude-code'

import type { PeekImage } from '../types'
import { drafts, forRow } from './list'
import { openPane } from './pane'
import { CARD, INLINE, byteBudget, draw } from './picture'
import { pictures } from './pictures'
import { isDebugOn, isFullscreen, probe } from './session'

type $ = EngineInterface
type Input = RenderInput<'UserMessage' | 'AbovePrompt'>
/** Where a chip is drawn: in the band above the prompt, or under its message. */
type Where = 'band' | 'message'

/** Fewest rows a hover preview is drawn in; with fewer the band shows a hint. */
const MIN_CARD_ROWS = 6

/** Fewest columns a sent picture's card is drawn in; with fewer its chip only opens the pane. */
const MIN_CARD_COLUMNS = 20
/** Columns between a row's chips, and before the first. */
const CHIP_GAP = 2

/** The hover group that ties a chip to its preview. */
const scopeOf = (img: PeekImage) => `peek-${img.id}`.slice(0, 64)

const KEYS: Record<Where, { box: string; button: string }> = {
  band: { box: 'band', button: 'draft' },
  message: { box: 'chip', button: 'peek' },
}

/**
 * Whether chips show their pictures on hover: a terminal in the fullscreen
 * layout, where a pointer reaches them. A drawing goes by the layout it
 * reports, else by the terminal's (see session.ts), as a drawing may report none.
 */
function canHover(e: Input) {
  return e.surface === 'terminal' && (e.viewport?.isFullscreen ?? isFullscreen())
}

const chipText = (img: PeekImage) => `▣ Image ${img.n}`

/** A picture's chip, pressed to show it big in the pane; it lights the picture's hover scope. */
function chip($: $, e: Input, img: PeekImage, where: Where): RenderElement {
  const { Button, Text } = $.ui.resolve(e)
  return (
    <Button key={`${KEYS[where].button}-${img.id}`} plain onPress={() => openPane($, img)}>
      <Text color="cyan" hover={{ scope: scopeOf(img), bold: true, underline: true }}>{chipText(img)}</Text>
    </Button>
  )
}

/** A chip whose hover shows the picture's preview (the fullscreen layout): the band's, or the `card` placed beside it. */
function hoverChip($: $, e: Input, img: PeekImage, where: Where, card?: RenderElement): RenderElement {
  const { Box } = $.ui.resolve(e)
  return (
    <Box key={`${KEYS[where].box}-${img.id}`} hover={{ scope: scopeOf(img) }}>
      {chip($, e, img, where)}
      {card}
    </Box>
  )
}

/**
 * The cards a sent row's chips show on hover, by picture: over the transcript,
 * moving nothing. Each stands on the chips' row, right of the last chip: near
 * the top of the screen the terminal moves a card down to fit it, and one over
 * its own chip would take the chip's click. None with too little room.
 */
async function cards($: $, e: RenderInput<'UserMessage', 'terminal'>, options: PluginOptions, mine: readonly PeekImage[]) {
  const { Box } = $.ui.resolve(e)
  const { columns, rows } = e.viewport ?? { columns: 80, rows: 24 }
  const starts: number[] = []
  let end = CHIP_GAP
  for (const img of mine) {
    starts.push(end)
    end += chipText(img).length + CHIP_GAP
  }
  const room = Math.min(CARD.columns, columns - end - CHIP_GAP)
  // The transcript has at least half the window, less with a pane's borders:
  // about a third leaves the message itself in sight.
  const cardRows = Math.min(CARD.rows, Math.floor(rows * 0.3))
  if (room < MIN_CARD_COLUMNS || cardRows < MIN_CARD_ROWS) return []
  const budget = byteBudget()
  const pictures = await Promise.all(mine.map(img => draw($, e, options, img, 'card', room, cardRows, budget)))
  return mine.map((img, i) => (
    <Box key={`card-${img.id}`} position="absolute" left={end - starts[i]!} bottom={0} display="none" hover={{ scope: scopeOf(img), display: 'flex' }}>
      {pictures[i]}
    </Box>
  ))
}

/** The band's preview for a draft's picture, hidden until its chip is hovered; with no picture, a hint to click. */
function preview($: $, e: Input, img: PeekImage, picture: RenderElement | undefined): RenderElement {
  const { Box, Text } = $.ui.resolve(e)
  return (
    <Box key={`preview-${img.id}`} flexDirection="column" display="none" hover={{ scope: scopeOf(img), display: 'flex' }}>
      <Text color="cyan" wrap="truncate">
        Image {img.n}
        {picture ? '' : ' · click to open'}
      </Text>
      {picture}
    </Box>
  )
}

/**
 * The band above the prompt: a chip for each picture in the draft, with its
 * thumbnail on the main screen, and fullscreen the hidden preview it shows on
 * hover. Undefined when the draft has none.
 */
export async function drawBand($: $, e: RenderInput<'AbovePrompt'>, options: PluginOptions): Promise<RenderElement | undefined> {
  if (e.props.hasSurvey) return undefined
  const inPrompt = drafts(await pictures($))
  if (inPrompt.length === 0) return undefined
  const isHover = canHover(e)
  const hovered = isHover ? inPrompt : []
  const { Box } = $.ui.resolve(e)
  if (e.surface !== 'terminal') {
    return (
      <Box flexDirection="row" gap={2}>
        {inPrompt.map(img => chip($, e, img, 'band'))}
      </Box>
    )
  }
  // A preview, its title and the chip row fit the band whole: taller, it
  // scrolls, and the chips go out from under the pointer, the hover stuck.
  // With too little room (a small window, a tall prompt, a turn running)
  // a one-line hint stands in for a picture too small to see.
  const room = e.props.maxRows - 1
  const bigRows = room - 1
  const hasRoom = bigRows >= MIN_CARD_ROWS
  const budget = byteBudget()
  const previews = hasRoom
    ? await Promise.all(hovered.map(img => draw($, e, options, img, 'card', e.props.bodyColumns - 2, bigRows, budget)))
    : []
  const rows = Math.max(2, Math.min(INLINE.rows, e.props.maxRows - 1))
  const pics = isHover ? [] : await Promise.all(inPrompt.map(img => draw($, e, options, img, 'inline', INLINE.columns, rows, budget)))
  return (
    <Box flexDirection="column">
      {room >= 1 && hovered.map((img, i) => preview($, e, img, previews[i]))}
      <Box flexDirection="row" gap={isHover ? 2 : 3}>
        {inPrompt.map((img, i) =>
          isHover ? (
            hoverChip($, e, img, 'band')
          ) : (
            <Box key={`band-${img.id}`} flexDirection="column">
              {chip($, e, img, 'band')}
              {pics[i]}
            </Box>
          ),
        )}
      </Box>
    </Box>
  )
}

/**
 * A sent prompt's row with a chip per picture under it: `own` draws the row
 * itself. Undefined when the row has no pictures.
 */
export async function drawRow(
  $: $,
  e: RenderInput<'UserMessage'>,
  options: PluginOptions,
  own: () => Promise<RenderElement>,
): Promise<RenderElement | undefined> {
  if (!e.props.text.includes('[Image #')) return undefined
  const list = await pictures($)
  const mine = forRow(list, e.requestId, e.props.text)
  if (await isDebugOn($)) {
    void probe($, 'UserMessage', { requestId: e.requestId, matched: mine.length, ids: list.map(img => img.messageId) })
  }
  if (mine.length === 0) return undefined

  const row = await own()
  if (e.surface !== 'terminal') {
    const { Box, Button } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        {row}
        <Box flexDirection="row" gap={2}>
          {mine.map(img => (
            <Button key={`peek-${img.id}`} plain label={`▣ Image ${img.n}`} onPress={() => openPane($, img)} />
          ))}
        </Box>
      </Box>
    )
  }

  const { Box, Text } = $.ui.resolve(e)
  if (!canHover(e)) {
    const budget = byteBudget()
    const thumbs = await Promise.all(mine.map(img => draw($, e, options, img, 'inline', INLINE.columns, INLINE.rows, budget)))
    return (
      <Box flexDirection="column">
        {row}
        <Box flexDirection="row" flexWrap="wrap" gap={2} marginLeft={2}>
          {mine.map((img, i) => (
            <Box key={`thumb-${img.id}`} flexDirection="column">
              <Text dimColor>Image {img.n}</Text>
              {thumbs[i]}
            </Box>
          ))}
        </Box>
      </Box>
    )
  }

  const previews = await cards($, e, options, mine)
  return (
    <Box flexDirection="column">
      {row}
      <Box flexDirection="row" gap={CHIP_GAP} marginLeft={CHIP_GAP}>
        {mine.map((img, i) => hoverChip($, e, img, 'message', previews[i]))}
      </Box>
    </Box>
  )
}
