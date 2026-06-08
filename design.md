# ReativaMente Hub — Design System

## Brand Identity
- **Nome:** ReativaMente Hub
- **Vibe:** Neurotecnológico premium. Acolhedor + inteligente + transformador. NÃO hospitalar frio.
- **Tagline:** "Inteligência clínica que transforma"

## Typography
- **Display:** Plus Jakarta Sans (700, 800) — headings, hero
- **Body:** Plus Jakarta Sans (400, 500, 600)
- **Monospace:** JetBrains Mono — apenas dados clínicos, scores

## Color Palette
```css
--color-bg:         #0A0A0F   /* background principal dark */
--color-surface:    #13131A   /* cards, painéis */
--color-surface-2:  #1C1C26   /* inputs, sub-painéis */
--color-border:     #2A2A38   /* bordas sutis */
--color-rose:       #F4A7B9   /* primária — rosa suave */
--color-rose-deep:  #E8839A   /* rose hover/active */
--color-lilac:      #C8A4D4   /* secundária — lilás */
--color-lilac-deep: #B088C2   /* lilac hover */
--color-white:      #FAFAFA   /* texto principal */
--color-muted:      #8A8A9E   /* texto secundário */
--color-success:    #6FCF97
--color-warning:    #F2C94C
--color-error:      #EB5757
```

## Glass / Card Style
- `background: rgba(255,255,255,0.03)`
- `border: 1px solid rgba(244,167,185,0.12)`
- `border-radius: 16px`
- `backdrop-filter: blur(12px)`

## Motion
- Entrada: stagger 60ms, `opacity 0→1 + translateY 20px→0`, ease-out 400ms
- Hover cards: `translateY(-2px)` + border opacity 0.25
- Loading: skeleton shimmer com gradiente rose→lilac
- Sem animações excessivas — 1 orquestrada por página

## Layout
- Max width: 1280px
- Sidebar: 240px fixed dark
- Content: fluid
- Mobile-ready mas foco web
- Spacing scale: 4px base (4, 8, 12, 16, 24, 32, 48, 64, 96)

## Components
- **Button primary:** bg-rose, text-black, rounded-xl, font-semibold
- **Button secondary:** border rose, text-rose, transparent bg
- **Input:** bg-surface-2, border-border, focus:border-rose, rounded-xl
- **Badge:** rounded-full, small, color-coded por mecanismo cognitivo
- **Score bar:** gradiente rose→lilac baseado em intensidade

## Mechanism Colors (badges)
- Desorganização Cognitiva: `#F4A7B9` (rose)
- Déficit de Atenção: `#C8A4D4` (lilac)
- Interferência Emocional: `#F2C94C` (warning)
- Sobrecarga Executiva: `#EB5757` (error)
- Fadiga Neural: `#8A8A9E` (muted)
- Hipervigilância Corporal: `#6FCF97` (success)
