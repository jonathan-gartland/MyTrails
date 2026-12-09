# MyTrails icon and splash

Source art for `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash-icon.png`
and `assets/favicon.png`: a mountain with a rider in front, white and light green on
`#166534`, the green the map uses for bike trails.

| Source | Output | Notes |
|---|---|---|
| `icon.svg` | `icon.png` (1024), `favicon.png` (48) | Opaque, full bleed; iOS rounds the corners |
| `adaptive.svg` | `adaptive-icon.png` (1024) | Transparent, shrunk into Android's safe zone; its background `#166534` is set in `app.config.ts` |
| `splash.svg` | `splash-icon.png` (1024) | Transparent, shown on `#166534` (`expo-splash-screen` in `app.config.ts`) |

The dark green stroke behind the rider cuts a gap in the mountain outline, so it has to match
the background color. Change them together.

These files live outside `assets/` because everything in `assets/` is bundled into the app.

Render on macOS with the system SVG renderer (no extra tools):

```bash
cd branding
swift render.swift icon.svg ../assets/icon.png 1024
swift render.swift adaptive.svg ../assets/adaptive-icon.png 1024
swift render.swift splash.svg ../assets/splash-icon.png 1024
swift render.swift icon.svg ../assets/favicon.png 48
```

## Credits

The mountain and bike shapes are from [Tabler Icons](https://tabler.io/icons) v3.56.0
(`mountain` and `bike`), MIT License:

> Copyright (c) 2020-2026 Paweł Kuna
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software
> and associated documentation files (the "Software"), to deal in the Software without
> restriction, including without limitation the rights to use, copy, modify, merge, publish,
> distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
> Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or
> substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
> BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
> NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
> DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
