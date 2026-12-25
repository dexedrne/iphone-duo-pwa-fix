# Measurements and details

## Why the numbers disagree

These measurements came from the same test page on one physical device in landscape at 1× zoom.

| Launch | Painted area in points | Gap on the right |
| --- | ---: | ---: |
| Safari tab | 951 × 537 | 0 |
| Home Screen, default | 867 × 669 | 84 |
| Home Screen, cover alone | 867 × 669 | 84 |
| Home Screen, explicit size after layout | 951 × 669 | 0 |

**The page can fill the display while both `innerWidth` and `visualViewport.width` still report 867.** The document and the test field measured 951 wide. A 16 CSS pixel ruler reached the last column of a 2853 × 2007 screenshot at its full 48 physical pixels. Undoing the change because of the reported visible width brought the bar back.

## When the game still shows a strip

In the Shuck County Home Screen app, the game stopped at physical pixel 2,600 (counting from zero). The remaining 252 pixels matched the page background. After opening the Home link in Safari and returning, game art reached pixel 2,852, so this works as a manual fix on this phone. The automatic retry failed on a later cold launch. The game's **Fit screen** button then forced the game layer to the full size, on the same phone:

| What we measured | Before tap | After tap |
| --- | ---: | ---: |
| Document width (CSS pixels) | 951 | 951 |
| Game width (CSS pixels) | 951 | 951 |
| Visible viewport after the tap (CSS pixels) | — | 867 |
| Right strip (physical pixels) | 252 | 252 |

The tap registered and the button changed to **Undo fit**, but a 951 pixel game layer did not bring back the hidden area. In this state, use **Home** on the Shuck County title screen, dismiss Safari and return to the app. We don't know what causes this in iOS.

Compare these values before and after switching apps. Replace `canvas` with the element that frames your game.

```js
const frame = document.querySelector('canvas')
console.table({
  document: document.documentElement.clientWidth,
  game: frame?.getBoundingClientRect().width,
  visible: window.visualViewport?.width,
  window: innerWidth
})
```

- Document 951, game 867: look for an inline width copied from `visualViewport`, or a fixed parent that clips the game.
- Both 951: look at the real edge of the screen before you change the layout again. A screenshot shows things the reported widths don't.

For a game, size the renderer from its container's `clientWidth` and `clientHeight`. Use a `ResizeObserver` if the container changes size on its own. Keep controls clear of the system indicators and check touch targets separately. [Touch Lab](https://github.com/dexedrne/touch-lab) can help with both.

## What the script does

- It only acts in standalone mode, at a 3× pixel ratio and 1× zoom, and not inside a Capacitor app. Viewport sizes are rounded to whole CSS pixels before matching. The measured landscape widths were 867 and 951, with heights of 669 or 587 during transitions. A fresh launch can report 951 × 669 while a bar is still visible.
- It waits 550 ms for resizing to settle, then requests `width=951, height=669, initial-scale=1, viewport-fit=cover`.
- 1.3 seconds after a fresh page appears it releases viewport cover for a moment and fits once more. Interaction, focus, rotation or an app switch cancels this retry. A game can also set `data-playing` on the body to skip it. The retry alone was not enough in Shuck County.
- After coming to the foreground, rotating, or a page restored from the back-forward cache, it restores your original viewport and checks again. If typing or zoom gets in the way, the next settled resize or focus change does it. The narrower layout may show up briefly.
- It listens for window and visual viewport resizes, so a narrow split view gets your original settings back. It never reloads the page.

## Zoom

Keep zoom available in your app. The example page uses the original game's fixed 1× viewport for comparison. In Chromium emulation a zoomable page sometimes came back from split view at 1.097×. The script leaves any view that is not at 1× alone, to respect what the user zoomed. Check this with your own viewport settings.
