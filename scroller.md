# Product Rail Scroller (Template-Agnostic) — Implementation Guide

## Purpose
Add a reusable horizontal “rail scroller” (left/right arrows + swipe/trackpad scrolling) to **any template** using a **stable data-attribute contract**. This prevents coupling the scroller to template-specific class names such as `.product`, `.card`, `.col-*`.

---

## What you get
- Horizontal scrollable rails that:
  - Support touch/trackpad scrolling
  - Provide left/right arrow navigation
  - Hide arrows at the start/end (and when there’s no overflow)
  - Support multiple rails on the same page automatically
  - Allow per-rail sizing/tuning via CSS variables and `data-*` config

---

## Scope / Non-goals
### In scope
- Markup contract (data attributes)
- Core CSS (generic rail behavior + arrows)
- Single JS initializer supporting any number of rails
- Integration patterns for common template structures

### Not in scope
- Product card styling
- Lazy-loading images, analytics, tracking (can be added separately)

---

## Assumptions / Requirements
- You can add:
  - A small number of `data-*` attributes
  - Core rail CSS to a shared stylesheet
  - Core rail JS to a shared bundle (loaded once)
- The rail track uses **flex** and its children are the **scroll items**
- Each rail has:
  - One viewport (scroll container)
  - One track (flex container)
  - Two arrow buttons (prev/next)

---

## Contract: Required data attributes

| Element | Required attribute | Meaning |
|---|---|---|
| Rail root | `data-pr-rail` | Marks a rail component instance |
| Viewport | `data-pr-viewport` | The scroll container (`overflow-x: auto`) |
| Track | `data-pr-track` | The flex row that contains items |
| Item | `data-pr-item` | Each scroll “tile” / “card” |
| Prev button | `data-pr-prev` | Scroll left |
| Next button | `data-pr-next` | Scroll right |

### Optional configuration attributes (per rail)

| Attribute | Example | Purpose |
|---|---|---|
| `data-pr-scroll-ratio` | `0.85` | Scroll distance as % of viewport width per click |
| `data-pr-edge-threshold` | `1` | Pixel threshold for “at start/end” arrow hiding |

---

## Core implementation

### 1) HTML (template-agnostic rail skeleton)
Use this structure in **any** template. Only the content inside each `data-pr-item` changes.

```html
<div
  data-pr-rail
  data-pr-scroll-ratio="0.85"
  data-pr-edge-threshold="1"
  style="--pr-item-width: 280px; --pr-side-padding: 56px; --pr-gap: 16px;"
  aria-label="Products rail"
>
  <button type="button" data-pr-prev aria-label="Scroll left">
    <span aria-hidden="true">‹</span>
  </button>

  <div data-pr-viewport tabindex="0">
    <div data-pr-track>
      <article data-pr-item>
        <!-- Any markup: product card, article card, promo, etc. -->
      </article>

      <article data-pr-item>
        <!-- Any markup -->
      </article>
    </div>
  </div>

  <button type="button" data-pr-next aria-label="Scroll right">
    <span aria-hidden="true">›</span>
  </button>
</div>
```

**Notes**
- `tabindex="0"` on the viewport allows keyboard users to focus the scroll region.
- `aria-label` on the rail root provides a readable name for screen readers (alternative: `aria-labelledby` referencing a heading).

---

### 2) CSS (core styles)
Add this to a **shared CSS file** (loaded for all templates that may render rails).

```css
/* =========================
   Product Rail (generic)
   ========================= */

[data-pr-rail] {
  --pr-gap: 16px;
  --pr-side-padding: 56px;
  --pr-item-width: 280px;
  --pr-item-height: auto;
  --pr-btn-size: 44px;

  position: relative;
  max-width: 100%;
}

/* Viewport scroll container */
[data-pr-viewport] {
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
  scrollbar-width: none;
  padding: 8px 0;
}
[data-pr-viewport]::-webkit-scrollbar {
  display: none;
}

/* Track */
[data-pr-track] {
  display: flex;
  gap: var(--pr-gap);
  padding: 0 var(--pr-side-padding);
  scroll-snap-type: x proximity;
}

/* Item */
[data-pr-item] {
  flex: 0 0 auto;
  width: var(--pr-item-width);
  height: var(--pr-item-height);
  scroll-snap-align: start;
}

/* =========================
   Arrows (generic)
   ========================= */

[data-pr-prev],
[data-pr-next] {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: var(--pr-btn-size);
  height: var(--pr-btn-size);
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(8px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  display: grid;
  place-items: center;
  cursor: pointer;
  z-index: 2;
  padding: 0;
}

[data-pr-prev] { left: 8px; }
[data-pr-next] { right: 8px; }

[data-pr-prev].is-hidden,
[data-pr-next].is-hidden {
  opacity: 0;
  pointer-events: none;
}

/* Optional: arrow glyph styling (if using simple text spans) */
[data-pr-prev] > span,
[data-pr-next] > span {
  font-size: 26px;
  line-height: 1;
  color: rgba(0, 0, 0, 0.75);
}
```

**How sizing works**
- Rail sizing is controlled by CSS variables on the root:
  - `--pr-item-width`: width of each tile
  - `--pr-gap`: spacing between tiles
  - `--pr-side-padding`: track padding left/right
- Override per-rail using inline style or template CSS.

---

### 3) JavaScript (single initializer for all rails)
Add to a shared JS bundle and ensure it runs after the DOM is available.

```js
(function initProductRails() {
  const rails = document.querySelectorAll("[data-pr-rail]");
  if (!rails.length) return;

  rails.forEach((rail) => {
    const viewport = rail.querySelector("[data-pr-viewport]");
    const leftBtn = rail.querySelector("[data-pr-prev]");
    const rightBtn = rail.querySelector("[data-pr-next]");

    if (!viewport || !leftBtn || !rightBtn) return;

    // Per-rail optional config
    const scrollRatioRaw = rail.dataset.prScrollRatio;
    const edgeThresholdRaw = rail.dataset.prEdgeThreshold;

    const scrollRatio = Number.isFinite(Number(scrollRatioRaw))
      ? Math.min(Math.max(Number(scrollRatioRaw), 0.1), 1)
      : 0.85;

    const edgeThreshold = Number.isFinite(Number(edgeThresholdRaw))
      ? Math.max(Number(edgeThresholdRaw), 0)
      : 1;

    function updateButtons() {
      const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;

      // If it can't scroll, hide both
      if (maxScrollLeft <= 0) {
        leftBtn.classList.add("is-hidden");
        rightBtn.classList.add("is-hidden");
        return;
      }

      const atStart = viewport.scrollLeft <= edgeThreshold;
      const atEnd = viewport.scrollLeft >= maxScrollLeft - edgeThreshold;

      leftBtn.classList.toggle("is-hidden", atStart);
      rightBtn.classList.toggle("is-hidden", atEnd);
    }

    function scrollByPage(direction) {
      const amount = Math.round(viewport.clientWidth * scrollRatio) * direction;
      viewport.scrollBy({ left: amount, behavior: "smooth" });
    }

    leftBtn.addEventListener("click", () => scrollByPage(-1));
    rightBtn.addEventListener("click", () => scrollByPage(1));

    viewport.addEventListener("scroll", () => requestAnimationFrame(updateButtons));
    window.addEventListener("resize", updateButtons);

    updateButtons();
  });
})();
```

---

## Integration steps (any template)

### Step 1 — Include core CSS and JS
- Add the CSS to a global stylesheet (or component stylesheet loaded where rails exist).
- Add the JS initializer to a shared JS bundle loaded once.

### Step 2 — Add the rail contract to your template
In the template you’re adapting:
- Add `data-pr-rail` to the rail root
- Add:
  - `data-pr-prev`, `data-pr-next`
  - `data-pr-viewport`, `data-pr-track`
  - `data-pr-item` on each item

### Step 3 — Ensure items are scroll items (flex children)
**Rule:** elements with `data-pr-item` must be direct flex children of `[data-pr-track]`.

✅ Correct:
```html
<div data-pr-track>
  <article data-pr-item class="product">...</article>
  <article data-pr-item class="product">...</article>
</div>
```

✅ Correct (grid wrapper present):
```html
<div data-pr-track>
  <div class="col col-6" data-pr-item>
    <article class="product">...</article>
  </div>
</div>
```

❌ Incorrect:
```html
<div data-pr-track>
  <div class="col col-6">
    <article data-pr-item class="product">...</article>
  </div>
</div>
```

### Step 4 — Tune per-rail sizing (optional)
```html
<div data-pr-rail style="--pr-item-width: 200px; --pr-side-padding: 24px;">
```

### Step 5 — Duplicate rails
You can add multiple rails without any JS change. Each instance must keep the same `data-pr-*` contract.

---

## Accessibility
- Buttons must have `aria-label` values (“Scroll left”, “Scroll right”).
- Viewport should be focusable (`tabindex="0"`).
- Rail container should be labeled via:
  - `aria-label="..."` or `aria-labelledby="some-heading-id"`

---

## Troubleshooting

### Arrows never show
- No horizontal overflow:
  - Not enough items
  - Item width too small
  - Container too wide
- Check: `viewport.scrollWidth > viewport.clientWidth`

### Items wrap instead of scrolling
- Track CSS overridden or missing:
  - Ensure `[data-pr-track] { display:flex; }` is applied

### Grid system conflicts (`col-*`)
- Mark the wrapper as `data-pr-item`, not the inner card (unless wrapper removed)

---

## Copy/paste checklist
- [ ] Rail root has `data-pr-rail`
- [ ] Prev/next buttons have `data-pr-prev` / `data-pr-next`
- [ ] Viewport has `data-pr-viewport`
- [ ] Track has `data-pr-track`
- [ ] Each tile has `data-pr-item`
- [ ] Core CSS loaded
- [ ] Core JS loaded once
- [ ] Items overflow horizontally (or arrows correctly hide)
