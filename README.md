# iPhone Duo PWA Fix

On an unfolded iPhone Duo (iOS 27.2.1), a web app opened from the Home Screen in landscape leaves an empty strip on the right, 84 points wide. This small script asks for the full size after launch.

It filled the screen on a plain test page. **In a real game, Shuck County, it did not clear the strip reliably.** So look at the edge of the screen yourself. The width the browser reports can be wrong.

[Download duo-fit.js](https://raw.githubusercontent.com/dexedrne/iphone-duo-pwa-fix/main/duo-fit.js) · [Open the test page on your phone](https://survivors.lol/edge.html)

## Install

Put [duo-fit.js](duo-fit.js) on your site and load it in the head, after the viewport tag. If your page already has a viewport tag, add only the script line.

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="./duo-fit.js"></script>
```

It leaves Safari tabs, other screen sizes and zoomed pages alone. It has no dependencies, makes no network requests and stores nothing. If your page clips or zooms, take the script out and reload.

## Check it on your phone

1. Put [example.html](example.html) and the script on an HTTPS site. Open the page in Safari, choose **Share → Add to Home Screen** and turn on **Open as Web App**. An app you already installed can stay where it is.
2. Open the new icon in landscape with the phone unfolded. The striped pink ruler should sit at the far right, with gold lines on the other three sides.
3. Switch apps, come back and wait two seconds. Do it again after rotating and after split view. Look for cut-off edges and taps that land in the wrong place.

The first result was checked on one real phone. Coming back from another app, rotating and split view were only tested in simulated browsers. Other iOS versions and display settings may behave differently.

If your game still shows a strip, [docs/details.md](docs/details.md) has the measurements, what to compare and what the script does.

Tests: `node --test test.mjs` with Node 18 or newer. They simulate the viewport and can't show where the pixels land. MIT, see [LICENSE](LICENSE). Keep that notice with the script.

More tools for mobile web games: [dexedrne.github.io/tools](https://dexedrne.github.io/tools/#mobile)
