# iPhone Duo PWA landscape fix

On an unfolded iPhone Duo running iOS 27.2.1, a Home Screen web app left an **84‑point strip** on the right in landscape. Changing the viewport after launch filled the display in Edge Check. **It does not reliably clear the strip in Shuck County.** Check the physical edge before treating a reported width as success.

[Download the script](https://raw.githubusercontent.com/dexedrne/iphone-duo-pwa-fix/main/duo-fit.js) · [Try Edge Check](https://survivors.lol/edge.html) · [Self-host the example](example.html)

## Install

Save [duo-fit.js](duo-fit.js) on your own site. Load it once in the head, after your existing viewport tag. If your page already has a viewport tag, add only the script line.

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="./duo-fit.js"></script>
```

Keep zoom available in your app. The diagnostic example reproduces the original game’s fixed 1× starting viewport for comparison. In Chromium emulation a zoomable page sometimes returned from Split View at 1.097×. The script intentionally leaves non‑1× views alone to respect user zoom. Check this transition with your own viewport settings.

There are no dependencies, network requests or storage writes. Keep the [MIT notice](LICENSE) with the script.

## Why the numbers disagree

These measurements came from the same test page on one physical device in landscape at 1× zoom.

| Launch | Painted area in points | Gap on the right |
| --- | ---: | ---: |
| Safari tab | 951 × 537 | 0 |
| Home Screen, default | 867 × 669 | 84 |
| Home Screen, cover alone | 867 × 669 | 84 |
| Home Screen, explicit size after layout | 951 × 669 | 0 |

**The page can fill the display while both `innerWidth` and `visualViewport.width` still report 867.** The document and test field measured 951 wide. A 16 CSS pixel ruler reached the last column of a 2853 × 2007 screenshot at its full 48 physical pixels. Reverting the change based on the reported visible width brought the bar back.

### When the game still shows a strip

On the Shuck County Home Screen app, the game stopped at physical pixel 2,600 (counting from zero). The remaining 252 pixels matched the page background. After opening the Home link in Safari and returning, game art reached pixel 2,852. That confirms the manual recovery on this device. The automatic retry failed on a later cold launch. The game’s **Fit screen** button then forced the game layer to the full size. On the same phone we measured these results.

| What we measured | Before tap | After tap |
| --- | ---: | ---: |
| Document width (CSS pixels) | 951 | 951 |
| Game width (CSS pixels) | 951 | 951 |
| Visible viewport after the tap (CSS pixels) | — | 867 |
| Right strip (physical pixels) | 252 | 252 |

The tap registered and the button changed to **Undo fit**. Forcing a 951-pixel game layer did not recover the hidden area. In this state, use **Home** on the Shuck County title screen, dismiss Safari and return to the app. This is a manual workaround. These measurements do not establish the underlying cause in iOS.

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

If the document measures 951 and the game measures 867, check for an inline width copied from `visualViewport` or a fixed parent that clips the game. If both measure 951, inspect the actual screen edge before changing the layout again. A screenshot can tell you something the reported widths cannot.

For a game, size the renderer from its container’s `clientWidth` and `clientHeight`. Use a `ResizeObserver` if that container changes size independently of the window. Keep controls clear of system indicators and check touch targets separately.

## What the script does

- Checks for standalone mode, a 3× pixel ratio and 1× zoom. Viewport dimensions are rounded to the nearest CSS pixel before matching. The measured landscape widths were 867 and 951, with heights of 669 or 587 during transitions. A fresh launch can report 951 × 669 while a bar is still visible.
- Waits 550 ms for resizing to settle, then requests `width=951, height=669, initial-scale=1, viewport-fit=cover` on a matching viewport.
- Temporarily releases viewport cover and retries the fit once 1.3 seconds after a fresh page appears. Interaction, focus, rotation or an app switch cancels the retry. A game can also set `data-playing` on the body to skip it. The retry alone was insufficient on the Shuck County device test.
- Restores the original viewport before checking again on foreground, rotation or a page restored from the back-forward cache. If typing or zoom blocks a refit, the next settled resize or focus change retries it. The narrower layout may appear briefly.
- Listens for window and visual viewport resizes so a narrow Split View can use the original settings. It never reloads the page.

## Verify on your device

1. Serve [example.html](example.html) and the script together over HTTPS. In Safari choose **Share → Add to Home Screen** and enable **Open as Web App**. Keep your existing install and its data.
2. Launch the new icon in unfolded landscape. Check that the striped pink ruler stays at the far right and the gold lines remain visible on the other three edges.
3. Switch apps and return. Wait two seconds. Repeat after rotating and after expanding from Split View. Check for clipped edges and misplaced taps.

The initial Edge Check result was verified on hardware. App switching, page restoration, rotation and Split View recovery passed simulated browser tests. Check the automatic retry on hardware before relying on it.

The dimensions are a device-specific workaround. Other iOS versions and display settings may behave differently. If your page clips or zooms, remove the script and reload to restore your original layout.

## Tests

Run `node --test test.mjs` with Node.js 18 or later. The tests simulate viewport and lifecycle events. Only a device check can confirm where the pixels land.
