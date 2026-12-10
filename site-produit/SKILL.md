---
name: site-produit
description: Conductor for building a one-product showcase website with a premium, playful feel — an object to grab and pull (spring physics), the whole page changing colour per variant as you scroll, ingredients floating at different speeds for depth, a buy button matching the variant. Chains the installed design skills (Impeccable, emil:*) step by step. Use when the user asks for "un site produit", "une page pour mon produit", a product landing page, or "un site comme celui de la vidéo" (TikTok "brune" lip-tint site).
---

# Site produit (chef d'orchestre)

This skill does not replace the design skills: it decides the order and calls the right one at each step. The user often works from a phone: short messages in French, show images, not long explanations.

`exemple.html` (next to this file) is a tested reference for a fictional product "Mira" with 3 variants: pull-the-tag intro with a stretching string and an interruptible spring, colour change per section through an IntersectionObserver, 7 parallax placeholders per section, buy button in `--ink`, reduced-motion fallback, no dependency. Start from it rather than from scratch; replace everything brand-specific.

## 0. Ask first, in one message

1. The product: name, one-line description.
2. The variants (flavours, colours, models): names, and a colour for each if the user has one.
3. Images available: product photo, cut-out ingredient PNGs (6–8 per variant). If none: placeholders of the right size, to swap later.
4. What the button does: cart, link to a shop, contact form.
5. Where it goes: a GitHub repo, or just a preview.

Always the user's own name, colours and images. Never reproduce an existing brand (logo, name, packaging, photos), even if they show one as inspiration: take the techniques, not the identity.

## 1. Art direction — Impeccable

Use the `impeccable:impeccable` skill to set the direction: typography, layout, tone, and one palette per variant (`--bg` light background, `--ink` dark text and button colour; check contrast ≥ 4.5:1 between them). Keep it to one product, generous space, one clear action per screen.

## 2. The intro object — `emil:gestures`, `emil:apple-design`, `emil:interrupt-ui`

The object to grab (a tag on a string in the example; could be the product, a ribbon, a lid…) must:
- follow the finger 1:1 (`pointer` events, `touch-action: none`, `setPointerCapture`), with resistance in the wrong direction;
- spring back when released, and be catchable mid-spring (cancel the animation on `pointerdown`);
- go to the first variant when pulled past a threshold; also work with the keyboard (Enter/Space).

Read `emil:gestures` and `emil:apple-design` for the spring and feel; check interruption with `emil:interrupt-ui`.

## 3. Colour per variant — `emil:animate`

- Each variant section: `id` and `data-variant`; one CSS palette per variant on `:root[data-variant="…"]`.
- `IntersectionObserver` with `rootMargin: "-50% 0px -50% 0px"`: when a section crosses the middle of the screen, set `document.documentElement.dataset.variant`.
- `body { transition: background-color 600ms, color 600ms }`. Use `emil:animate` to tune duration and easing.

## 4. Depth — `emil:choreograph`

- 6–8 ingredient images per variant, absolutely positioned, each moving at 0.2–0.6 × the scroll (`translate3d` in a `requestAnimationFrame`, passive scroll listener, skip off-screen sections).
- Small ones slower with `filter: blur(2px)`, big ones faster and sharp. No WebGL.
- Use `emil:choreograph` so the group reads as one motion, not a pile.

## 5. Buy button — `emil:emil-design-eng`

Background `var(--ink)`, text `var(--bg)`: it always matches the variant on screen. Press feedback (`scale(.97)` on `:active`), hover only under `@media (hover: hover)`, min height 48 px.

## 6. Phone — `emil:mobile-native`, `emil:animation-performance`, `emil:fix-layout-shift`

- `viewport-fit=cover`, safe-area paddings, `100svh` not `100vh`, no tap highlight, inputs ≥ 16 px.
- Animate only `transform`, `opacity` and colours; `will-change` only on moving pieces.
- Images with explicit `width`/`height` so nothing jumps while loading.

## 7. Reduced motion — `emil:apple-design`

Under `prefers-reduced-motion: reduce`: no parallax, no spring (the object snaps back), instant colour change, `scrollIntoView` without smooth.

## 8. Final check — `/impeccable audit`, `emil:review-animations`

1. Test on an emulated phone with Playwright (`devices['iPhone 13']`): pull the object (mouse down, move, up), scroll through every variant, read the computed `data-variant` and background colour, and collect console errors.
2. Screenshot the intro, the object pulled, and each variant; assemble them side by side into one image and send it to the user (SendUserFile, display `render`).
3. Run `/impeccable audit` and `emil:review-animations`; fix what they find.

## 9. Deliver

- One `index.html` (+ an `images/` folder), no build step, unless the user's project already has a stack.
- Commit and push if the user named a repo; for a public link, offer GitHub Pages.
- End with one or two lines: what is placeholder (images, texts), and anything not checked on a real phone.
