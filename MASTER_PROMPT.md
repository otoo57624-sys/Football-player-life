# MASTER_PROMPT.md — Architectural Specification ("1 in 8,000,000,000" Edition)

## 1. Project Identity & Scope

- **Title**: Football Player Life: 1 in 8,000,000,000
- **Genre**: `16-bit` Pixel-Art Football Career & Life Simulation Web Game
- **Target Platform**: Desktop, Tablet, and Mobile Web Browsers + `itch.io` HTML5 Embed (`vite.config.ts` with `base: './'`)
- **Tech Stack**: `React`, `TypeScript` (strict mode), `Vite`, `Tailwind CSS`, HTML5 Canvas / inline SVG, Web Audio API

---

## 2. Strict Visual & Pixel-Art Rules (Zero Unicode Emoji Policy)

1. **100% Bespoke `16-bit` Pixel-Art Assets**:
   - Every icon, portrait, avatar layer, pitch, player sprite, ball, trophy, weather badge, mood indicator, money/contract emblem, medical/injury icon, and UI ornament MUST be custom-crafted `16-bit` pixel-art sprites or crisp pixel-aligned SVG/Canvas iconography.
   - Crisp pixel rendering (`image-rendering: pixelated`) must be preserved across all sprite canvases and pixel-art SVGs.
2. **Strictly Zero Unicode Emojis**:
   - Unicode emojis (such as smileys, flags, sports balls, trophies, arrows, stars, hearts, or pictographs) are **STRICTLY FORBIDDEN** everywhere in the project: source code, UI components, achievement descriptions, match commentary, localization dictionaries, comments, and documentation.
   - All visual badges, flags, indicators, and status symbols must be rendered via dedicated pixel-art SVG/Canvas components.

---

## 3. Global UI Chrome, Accessibility & Creator Credit

1. **Persistent Settings Gear Button**:
   - A custom `16-bit` pixel-art Settings Gear button MUST be rendered persistently and remain keyboard/touch accessible on **every single screen** of the application (Title screen, Character Creation, Career Hub, Match Simulation, League Tables, Transfers, Life Events, Endings, and Modals).
   - Opening the Settings panel allows live switching of language, Thai display font, UI scale (`50%` to `150%`), audio/music volume, and simulation speed without losing game state.
2. **Title Screen Creator Credit Badge**:
   - Display a non-overlapping, gold-bordered `16-bit` pixel-art creator credit badge on the Title screen.
   - Exact copy only (no extra text or emojis):
     - Thai (`th`): `"จัดทำโดยออโต้"`
     - English (`en`): `"Created by auto"`

---

## 4. Bilingual Parity, Typography & Responsive Scaling

1. **100% Live Bilingual Parity (`th` / `en`)**:
   - Default language is Thai (`th`).
   - Switching between Thai (`th`) and English (`en`) must update 100% of visible UI labels, tooltips, news headlines, match commentary, contracts, life events, achievements, and endings instantaneously.
   - No untranslated keys or mixed-language leaks are permitted.
2. **Live Thai Font Switching**:
   - Players can switch live at any time among the three Thai display fonts imported in `index.html`:
     - `Chakra Petch`
     - `Noto Serif Thai`
     - `IBM Plex Sans Thai`
   - Retro `16-bit` pixel headings, scores, timers, and numeric badges may pair with `Press Start 2P` where appropriate.
3. **Responsive `50%` to `150%` UI Scaling**:
   - Support smooth, live UI scale adjustment from `50%` to `150%` across mobile, tablet, and desktop layouts while respecting safe-area insets (`viewport-fit=cover`) and preventing overflow or overlapping controls.
4. **Strict Thai Bilateral Spacing Rule**:
   - Inside every Thai (`th`) sentence or phrase, there MUST be a single space **before and after** every number and every English/Latin word or acronym (bilateral spacing).
   - Example: `"คุณลงเล่นครบ 100 นัดในลีก Tier 1 แล้ว"` — never `"คุณลงเล่นครบ100นัดในลีกTier 1แล้ว"`.
   - Automated unit tests in `src/tests/` should verify compliance across all Thai localization strings.

---

## 5. "1 in 8,000,000,000" Fate-Determined Birth & Character Creation System

1. **World Seed Driven Destiny (Zero Birth Privilege Dropdowns)**:
   - Player birth circumstances are determined **strictly** by the deterministic World Seed (`seed`) PRNG.
   - There MUST be **ZERO** manual selection dropdowns, radio buttons, or sliders for:
     - Birth nation
     - Football region tier
     - Family wealth / socioeconomic background
     - Physical frame / genetics
     - Hidden potential ceiling
2. **Unlimited Zero-Cost Reroll Destiny**:
   - Provide an unlimited, zero-cost `"Reroll Destiny"` / `"สุ่มชะตาชีวิตใหม่"` action that generates a fresh World Seed and recalculates the complete fate-determined origin profile transparently.
3. **Full Player Customization**:
   - Players freely customize:
     - Gender
     - Player Name (first/last or full name, plus optional nickname)
     - World Seed (editable text/numeric input or Reroll Destiny button)
     - `16-bit` Pixel-Art Appearance (skin tone, hairstyle, hair color, eye style, facial hair/accessories, kit preview)
4. **Gold-Bordered Focal Plaque on Character Creation**:
   - The Character Creation screen MUST feature a prominent gold-bordered pixel-art focal plaque displaying the exact quote:
     - Thai (`th`): `"ไม่ต้องเกิดมามีทุกอย่างเริ่มสร้างจากศูนย์สิท้าทายกว่าตั้งเยอะ!"`
     - English (`en`): `"You don't need to be born with everything—building your legacy from nothing is far more thrilling!"`

---

## 6. Deep Simulation Systems & Gameplay Pillars

1. **Multi-Tier Club & International Football Pyramid**:
   - Global football regions and multi-tier domestic league pyramids (grassroots/amateur academies through top-flight elite divisions), domestic cups, continental club competitions, and international national team call-ups, qualifiers, and major tournaments.
   - Dynamic club reputation, squad competition, promotion/relegation, and managerial tactics.
2. **Animated `2D` Pixel-Art Match Simulation & Key Highlight Moments**:
   - Live animated `2D` top-down/isometric-style `16-bit` pixel-art pitch showing ball movement, pixel players, kits, pitch markings, weather/time conditions, scoreboard, and match clock.
   - Interactive tactical **Key Highlight Moments** where the player makes split-decision choices (shoot, finesse, pass, dribble, press, tackle, set-piece choice) weighted by attributes, stamina, morale, and tactical context.
3. **Training, Progression & Injury Management**:
   - Weekly/monthly training regimes targeting technical, physical, mental, and goalkeeper/positional attributes.
   - Fatigue, match sharpness, physical wear, short-term knocks, long-term injuries, rehabilitation choices (rush back vs. full recovery), and medical staff quality.
4. **Contracts, Agents & Transfer Market**:
   - Youth scholarships, professional contracts, wage negotiations, appearance/goal bonuses, release clauses, agent representation tiers, loan spells, transfer requests, and club bidding wars.
5. **Off-Pitch Life Simulation**:
   - Family support, friendships, romance, media/social reputation, lifestyle & housing, financial management/investments, side businesses or education, mental health/morale, and branching narrative life events shaped by birth tier and fame.
6. **Procedural `16-bit` Web Audio SFX & Chiptune Music**:
   - Zero external audio file dependencies required: synthesize authentic `16-bit` Web Audio API sound effects (menu clicks, whistle, kick, post clang, crowd roar, goal fanfare, contract stamp, injury alert) and procedural chiptune background tracks with independent SFX/Music mute & volume controls.
7. **Pixel-Badged Achievements & Multi-Factor Career Endings**:
   - Extensive achievement library where every achievement renders a bespoke `16-bit` pixel badge (never Unicode emojis), tracking milestones from humble beginnings to global immortality.
   - Rich multi-factor career endings evaluating trophies, caps, loyalty, wealth, scandal/integrity, injuries overcome, life relationships, and post-retirement paths (coach, pundit, club owner, community legend, etc.).

---

## 7. Modular Architecture & Engineering Standards

- `public/`: Static public assets if needed (kept minimal so everything bundles cleanly with `base: './'`).
- `src/data/`: Immutable game datasets, league/nation tables, trait catalogs, achievement definitions, life event templates, and complete `th`/`en` localization dictionaries.
- `src/engine/`: Pure, deterministic TypeScript simulation logic (seeded PRNG, fate generator, match engine, season calendar, transfers, training, life events, endings, Web Audio synthesizer, save/load serialization).
- `src/ui/`: Reusable `16-bit` pixel-art UI primitives, bespoke SVG/Canvas sprite renderers, persistent Settings Gear & modal, pixel buttons, plaques, and shared layout chrome.
- `src/ui/pages/`: Top-level game screens (Title, Character Creation, Career Hub, Match Day, Training & Health, Transfers & Contracts, Life & Finances, Trophy Room & Achievements, Career Ending Summary).
- `src/tests/`: Automated verification suites (deterministic seed tests, Thai bilateral spacing validator, zero-emoji scanner, localization parity checker, simulation invariants).
- **Code Quality**: Zero `any` leaks, strict TypeScript (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`), and `npx tsc --noEmit` + `npm run build` must remain green at the end of every development part.
