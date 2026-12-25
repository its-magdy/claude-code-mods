# image-peek

> See the images you paste into Claude Code instead of just `[Image #1]`.

- [What you get](#what-you-get)
- [Install](#install)
- [Needs](#needs)
- [How it gets the picture](#how-it-gets-the-picture)
- [Terminals](#terminals)
- [Settings](#settings)
- [Limits](#limits)
- [Permissions and privacy](#permissions-and-privacy)
- [Changelog](CHANGELOG.md)

## What you get

- **While you type:** a band right above the prompt shows a `▣ Image N` chip for each `[Image #N]` in your draft: hover over it to see the image in the fullscreen layout, while the main screen draws a thumbnail under each chip. Click a chip in the fullscreen layout to see it big; on the main screen, use `/peek N`.
- **On sent messages:** each image gets a `▣ Image N` chip under your message. In the fullscreen layout, hover over it to see the image and click to open it in the pane. On the main screen, small thumbnails are drawn inline instead.
- **Old chats:** when you resume a session, its images are read back from the conversation, so the chips work there too.

| Command | What it does |
| --- | --- |
| `/peek` | Opens the **Images** pane: beside the chat in the fullscreen layout (110 columns or wider), otherwise above the prompt |
| `/peek N` | Shows image N big in the pane (in your system viewer when drawing is `off`) |
| `/peek open N` | Opens image N in your system viewer (Preview on macOS) |
| `/peek clear` | Empties the list and deletes its files |
| `/peek debug` | Turns the mod's probe lines in the transcript on or off |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install image-peek --marketplace its-magdy/claude-code-mods
```

Answer `y` to add the marketplace, then pick a scope (user is first; Enter takes it).

From a shell:

```
claude plugin install image-peek --marketplace its-magdy/claude-code-mods
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `its-magdy/claude-code-mods`, then Add plugin.

Turn it off or on again with `claude plugin disable image-peek` / `claude plugin enable image-peek`.

## Needs

- macOS: nothing extra (`osascript` and `sips` are built in).
- Linux: `wl-clipboard` (Wayland) or `xclip` (X11) to read the clipboard; ImageMagick for the half-block preview and any image that isn't a PNG (without it, neither shows), and to make the smaller copies thumbnails are drawn from.
- Windows / WSL: Windows PowerShell 5.1 (`powershell.exe`).

## How it gets the picture

1. **As you paste:** when an `[Image #N]` appears in the prompt, the mod saves the clipboard's image, or a copy of the image file you copied in your file manager (macOS `osascript`, Linux `wl-paste`/`xclip`, Windows `powershell`). A dropped or pasted file path is different: Claude Code turns it into `[Image #N]` without telling a mod which file it was. The image shows once you send; until then the mod may show a guess (see [Limits](#limits)).
2. **When you send:** the image bytes stored with your prompt replace that guess, so what you see is exactly what Claude got.
3. **When you resume:** images in the conversation are written back out to files.

The files live in a folder only you can read (macOS: your per-user temp folder; Linux: `$XDG_RUNTIME_DIR` or `~/.cache`; Windows: `%LOCALAPPDATA%`), under `claude-image-peek/<session>/`, and are removed when the session ends or you `/clear` or `/resume` (on Windows, a session that exits is cleaned up by a later session once its folder is a day old).

## Terminals

| Terminal | What you see |
| --- | --- |
| Ghostty, cmux, kitty | Real pixels (the terminal reads the PNG from disk) |
| iTerm2 3.5+ (fullscreen layout; blocks inline on the main screen), tmux with `allow-passthrough on` and `focus-events on` | Real pixels (PNG bytes) |
| VS Code, Windows Terminal, GNOME Terminal, Konsole, Terminal.app, … | A colored half-block preview; `/peek open N` for full quality |

## Settings

Both are in `/config`:

| Setting | Values | Default |
| --- | --- | --- |
| **How to draw images** | `auto` picks by terminal (table above); `file`, `bytes`, `blocks` or `off` (labels only) | `auto` |
| **Open the pane when you paste an image** | Opens the Images pane the first time an image lands in the prompt in a session. Fullscreen layout only, and at least 144 columns wide (110 once you have opened the pane yourself, until you close it by hand) | off |

## Limits

- Pictures are drawn in the terminal only. In Claude Code's other apps you get chips on sent messages, and the pane shows a picture's file path with an **Open** button.
- The mod keeps the newest 40 images of a session, and the pane lists the newest 12 sent ones.
- In iTerm2 and tmux, Claude Code draws at most 2 MiB of images at once (the draft's, one message's, or the pane's list). A picture past that is drawn as colored half-blocks.
- You see only an "Image N" label in tmux without the options above, in tmux inside a terminal that can't draw images, and in the pane on iTerm2's main screen. Set **How to draw images** to `blocks` there.
- After a resume, images from before the last compaction are not read back.
- Claude Code doesn't hand a normal mod the pasted image before you send, so the preview shown while typing is the mod's own copy from the clipboard. If the clipboard changed in between (or Claude Code dropped the paste), it can be wrong until you send.
- A file you drop or paste as a path shows once you send, since Claude Code doesn't tell a mod which file it was. Until then the mod may show a guess, which can be a different picture: the image on your clipboard or, on macOS, the newest image saved to your screenshot folder in the last two minutes.
- Over SSH there is no local clipboard: images show once sent. In Ghostty and kitty, set **How to draw images** to `blocks` too, since the terminal can't read files on the remote machine.
- Hovering needs the fullscreen layout, where Claude Code tracks the mouse.
- The hover preview of a sent image opens over the chat, right of the chips. In a window under 20 rows, or with too little room beside the chips, there is none; click the chip. Near the top of the screen, lines of the reply can show through the picture's lower part.
- The hover preview of an image in your draft gets the rows left above the prompt. When there are fewer than 6 (a short window, a long draft), it shows "Image N · click to open" instead of a tiny picture.
- The Images pane takes the keyboard when it opens only if the prompt is empty. With a draft in the prompt, click inside the pane before using Esc, `b`, `o` or `c` there.

## Permissions and privacy

- It reads your clipboard only when an `[Image #N]` appears in the prompt, and copies an image file only when a paste names it to the mod (Claude Code currently doesn't), when it is the file on your clipboard, or, on macOS, when it picks up a recent image from your screenshot folder (below).
- On macOS, when the clipboard has no new image, it copies the newest image file saved in the last two minutes, screenshot or not, from your screenshot folder (Desktop unless you changed it) or macOS's temporary screenshot folder. macOS may refuse to list those folders unless your terminal has Full Disk Access; a refused folder is skipped.
- It runs these local commands, nothing else: `osascript`, `sips`, `open`, `defaults read com.apple.screencapture location` (macOS); `wl-paste` or `xclip`, ImageMagick (`magick`/`convert`), `xdg-open` (Linux); `powershell.exe`, `explorer.exe`, `wslpath` (Windows/WSL); and `uname`, `sh`, `cp`, `chmod`, `head`, `base64`, `rm` for its own folder.
- The pictures stay on your machine in a folder only you can read, deleted when the session ends. What an exit leaves behind (always on Windows) is deleted when a later session starts, once it is a day old.
- It makes no network requests.
