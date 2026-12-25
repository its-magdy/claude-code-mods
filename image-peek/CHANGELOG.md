# Changelog

Each version matches `version` in `.claude-plugin/plugin.json` and is tagged
`image-peek-v<version>`.

## 0.1.4 — 2026-12-25

### Fixed

- In iTerm2 outside the fullscreen layout, the Images pane draws pictures as
  colored half-blocks. It used to show only an "Image N" label.
- Esc closes a pane opened by **Open the pane when you paste an image**, as
  its header says. It used to only give the keys back to the prompt.

### Docs

- README: on macOS the mod can copy any image saved to your screenshot folder
  in the last two minutes, not only a screenshot, and not only with Full Disk
  Access.
- README: more limits (how many images are kept, the 2 MiB drawing limit, the
  pane's minimum width, SSH, tmux, compaction) and a table of `/peek` commands.

## 0.1.3 — 2026-12-25

### Fixed

- In the fullscreen layout, clicking a sent message's chip opens the Images
  pane even when the chat fills the screen. The hover preview used to push
  the chip away from the pointer, and the click did nothing.
- The Images pane's header no longer breaks in the middle of a word in a
  narrow pane.
- In iTerm2 and tmux, several large pictures together no longer make the
  draft's chips or the pane's list disappear. Pictures past Claude Code's
  2 MiB limit are drawn as colored half-blocks.
- After a `/clear`, `/resume` or `/peek clear`, a recent screenshot dropped
  into the prompt again can show in the draft. It used to be skipped.
- Hover previews and **Open the pane when you paste an image** go by the
  terminal's own layout, also while the session is open on another device.

### Changed

- The hover preview of a sent image opens over the chat, right of the chips,
  not above the prompt. In a window under 20 rows, or with too little room
  beside the chips, there is none; click the chip.
- Checked against Claude Code 2.1.358.

## 0.1.2 — 2026-10-28

### Fixed

- The Images pane lists a picture you just sent under **Sent**. Until the
  sent prompt's bytes arrived, it showed under **In your prompt**.
- A resumed session reads back pictures of a prompt sent more than once,
  even when the copies differ only in Claude Code's hidden reminders.

### Docs

- README: a file dropped or pasted as a path shows once sent; Claude Code
  doesn't tell a mod which file it was. On macOS a recent screenshot may
  show until then, as a guess.

## 0.1.1 — 2026-10-28

### Changed

- The `/peek` command's description in the slash menu lists `/peek clear`.
- The plugin description says sent-message previews show on hover only in the
  fullscreen layout.

### Docs

- README: the draft band, `/peek debug` (a toggle), `/peek N` with drawing
  `off`, cleanup on `/clear` and `/resume`, the macOS screenshot copy, and a
  Settings table for both options.

## 0.1.0 — 2026-10-28

First release.

- A band above the prompt shows each `[Image #N]` in the draft.
- A `▣ Image N` chip under each sent message: a hover preview in the
  fullscreen layout, inline thumbnails on the main screen.
- The **Images** pane and `/peek`, `/peek N`, `/peek open N`, `/peek clear`,
  `/peek debug`.
- Images read back from resumed sessions.
- Drawing by terminal: PNG files (Ghostty, kitty), PNG bytes (iTerm2, tmux) or
  colored half-blocks, set with **How to draw images**.
- **Open the pane when you paste an image** setting.
