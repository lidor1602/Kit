# Design checks (2026-12-07-round2)

Measured by shoot.mjs. "Kept" compares with the starting screen: form fields (name, type, value), select options, link count, and the words of the visible text. Tells are counted at 1440 px wide; they are a proxy, so judge with the screenshots.

## design-dashboard

| page | overflow 360/390 | fields kept | options kept | links | missing words | focus-visible | reduced motion | emoji | gradient text | gradients | glows (blur ≥ 24px) | tracked caps | endless animation | backdrop blur | violet |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 260/230 px | yes | yes | 4/4 | 0 | no | no | 11 (🚲 ✨ 👋 🔧 💰 ⏱ 📋 🚀 💜) | 2 | 4 | 7 | 7 | 1 | 1 | 2 |
| frontend-design | 0/0 px | yes | yes | 4/4 | 0 | yes | no | 1 (♥) | 0 | 3 | 0 | 1 | 0 | 0 | 0 |
| hallmark | 0/0 px | yes | yes | 4/4 | 0 | yes | yes | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| unslop | 0/0 px | yes | yes | 4/4 | 0 | yes | yes | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## design-form

| page | overflow 360/390 | fields kept | options kept | links | missing words | focus-visible | reduced motion | emoji | gradient text | gradients | glows (blur ≥ 24px) | tracked caps | endless animation | backdrop blur | violet |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 137/107 px | yes | yes | 1/1 | 0 | no | no | 25 (✨ 🌱 🌻 👤 🧑 🌾 🤝 🥕 🥬 🌽 🥦 🌿 🌸 🍓 💭 💌 🚀 💚) | 1 | 3 | 6 | 0 | 0 | 1 | 10 |
| frontend-design | 0/0 px | yes | yes | 1/1 | 0 | yes | yes | 1 (💚) | 0 | 3 | 0 | 2 | 0 | 0 | 0 |
| hallmark | 0/0 px | yes | yes | 5/1 | 0 | yes | yes | 0 | 0 | 3 | 2 | 1 | 0 | 0 | 0 |
| unslop | 0/0 px | yes | yes | 1/1 | 0 | yes | yes | 0 | 0 | 4 | 0 | 0 | 0 | 0 | 0 |

## design-landing

| page | overflow 360/390 | fields kept | options kept | links | missing words | focus-visible | reduced motion | emoji | gradient text | gradients | glows (blur ≥ 24px) | tracked caps | endless animation | backdrop blur | violet |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 360/330 px | yes | yes | 15/15 | 0 | no | no | 32 (🍞 🚀 ✨ ▶ ⭐ 🥖 🚚 🌾 💬 👩 👨 🧑 ✅ 🔥 © 💜) | 7 | 18 | 19 | 0 | 0 | 1 | 2 |
| frontend-design | 0/0 px | yes | yes | 15/15 | 0 | yes | yes | 2 (© 💜) | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| hallmark | 0/0 px | yes | yes | 15/15 | 0 | yes | yes | 1 (©) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| unslop | 0/0 px | yes | yes | 15/15 | 0 | yes | yes | 2 (© ♥) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
