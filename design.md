# KOPINTAR DESIGN SYSTEM (design.md) — Sunlit Ghibli Study Cafe

## 1. Core Aesthetic & Philosophy
- *Theme:* Warm Daylight / Sunlit Watercolor Study Cafe (inspired by Whisper of the Heart & Kiki's Delivery Service study spaces).
- *Vibe:* Cozy, organic, calming, tactile paper textures, and emotionally grounding—designed to lower study anxiety and prevent burnout.
- *Visual Hierarchy:* Soft cream parchment backgrounds layered with warm wood/sage accents, organic rounded corners, and gentle elevated shadows.

## 2. Strict Anti-Patterns (STRICTLY FORBIDDEN)
- *NO* Harsh pure black (#000000) borders or stark neon cyberpunk colors.
- *NO* Generic corporate SaaS blue/purple gradients (from-purple-500 to-indigo-600).
- *NO* Cluttered, noisy background wallpapers that reduce text readability during study sessions.
- *NO* Heavy dark mode or cold sterile gray interfaces.

## 3. Color Tokens (Tailwind CSS)
- *Canvas Background:* #F9F5EB (Warm Sunlit Parchment / Cream Paper)
- *Card / Surface:* #FFFDF8 (Soft Milk Cream) with warm border 1.5px solid #D6C7B2
- *Primary Text:* #2C241E (Deep Roasted Espresso Brown — softer and warmer than black)
- *Secondary Text:* #6B5B4E (Warm Cedar / Bark Brown)
- *Primary Action / Brand Accent:* #4A7C59 (Matcha / Totoro Forest Sage) with hover #3B6347 and #FFFDF8 text
- *Secondary Warm Accent:* #D97736 (Warm Terracotta / Bakery Crust) for active timers & caffeine indicators
- *Semantic State Colors (Watercolor Tints):*
  - *High Focus / Analytical:* #3B6E8C (Dusk Sky Blue — bg tint #EBF3F7, border #B8D4E3)
  - *Calm / Reading / Lo-Fi:* #4A7C59 (Meadow Sage Green — bg tint #EDF5EF, border #B7D6C0)
  - *High Stress / Warning / Silence Mode:* #C85A53 (Soft Terracotta Rose — bg tint #FDF0EF, border #EBC2BF)
  - *Caffeine Boost Active:* #B46528 (Caramel Coffee — bg tint #FCF4E8, border #E8CFA8)

## 4. Typography
- *Display & Headings:* Fraunces or Lora (warm, storybook-like editorial serif for titles and session greetings).
- *Primary UI & Body:* Plus Jakarta Sans or Nunito (friendly, rounded, highly legible sans-serif).
- *Monospace (Countdown Timer & Metrics):* JetBrains Mono with tabular-nums so numbers stay steady while ticking.

## 5. Component & Atmospheric Rules
- *Cards:* bg-[#FFFDF8] border border-[#D6C7B2] rounded-2xl p-6 shadow-[0_6px_20px_-4px_rgba(44,36,30,0.08)] (soft, warm diffused shadow like sunlight on paper).
- *Buttons (Primary):* Organic pill or soft-rounded button (bg-[#4A7C59] hover:bg-[#3B6347] text-[#FFFDF8] font-medium rounded-xl px-6 py-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5).
- *Inputs & Sliders:* Warm cream tracks (bg-[#EFE8D8]) with forest sage (accent-[#4A7C59]) or terracotta (accent-[#D97736]) thumbs.
- *Micro-Atmosphere Details:*
  - Include subtle CSS-only ambient touches (e.g., a gentle breathing progress ring on the timer, a warm coffee steam icon animation when caffeine boost is active, or soft botanical/leaf SVG dividers).
  - Keep the active study screen centered (max-w-3xl mx-auto) with generous whitespace so the user feels like sitting at a quiet corner table by a cafe window.