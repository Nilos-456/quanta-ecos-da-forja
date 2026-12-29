# Direção de Arte e Prompts — Quanta: Ecos da Forja

## Prompt-Mestre Travado (Estilo Consistente)

```text
Fantasy trading card game illustration, mythological creature digital painting, vibrant golden hour rim lighting, high detail, crisp silhouette, dramatic composition, clean focal point, centered subject, no text, no letters, no watermark, no border, no card frame, [SUBJECT], color palette of [PALETTE], 3:4 aspect ratio
```

---

## Catálogo de Prompts das 24 Cartas Mitológicas + 3 Sínteses

### Fogo 🔥
- `fogo_pilar_01` (**Pilar de Fogo**): Obsidian volcanic monolith engraved with glowing molten runes rising from magma crags, fiery ember storm, crimson and molten gold palette.
- `fogo_fenix_01` (**Fênix de Cinzas**): Majestic fiery phoenix rising from glowing embers with outstretched wings of flame, radiant amber and crimson palette.
- `fogo_dragao_01` (**Dragão de Ignição**): Fierce winged fire dragon perched on dark basalt rocks breathing blazing golden-orange fire, obsidian and flame palette.
- `fogo_salamandra` (**Salamandra Ígnea**): Agile mythological fire salamander wreathed in crackling flames crawling over glowing volcanic stones, scarlet and gold palette.

### Água 💧
- `agua_pilar_01` (**Pilar de Água**): Ancient sapphire ocean obelisk glowing with aqua runes amidst crashing tidal waves, deep navy and cyan palette.
- `agua_leviata_01` (**Leviatã do Abismo**): Colossal horned sea serpent erupting from stormy ocean waves with glowing amber eyes, deep teal and foam white palette.
- `agua_sereia_01` (**Sereia da Maré**): Ethereal mythological siren summoning swirling luminous ocean currents under moonlit mist, aquamarine and silver palette.
- `agua_kraken_01` (**Kraken dos Mares**): Giant armored kraken rising from dark abyssal swells with glowing bioluminescent tentacles, cobalt and cyan palette.

### Terra 🪨
- `terra_pilar_01` (**Pilar de Terra**): Massive mossy granite obelisk bound by glowing emerald roots in a sunlit canyon, forest green and stone grey palette.
- `terra_minotauro` (**Minotauro de Pedra**): Towering stone-skinned minotaur wielding a rune-carved boulder axe in an ancient labyrinth, bronze and granite palette.
- `terra_basilisco` (**Basilisco de Cristal**): Armored reptilian basilisk encrusted with glowing emerald crystals in a subterranean cavern, jade and slate palette.
- `terra_tita_01` (**Titã de Granito**): Colossal living mountain golem carved of rugged granite with glowing mossy veins, earthy brown and emerald palette.

### Ar 🌪️
- `ar_pilar_01` (**Pilar de Ar**): Floating marble spire encircled by glowing wind rings high above golden storm clouds, sky blue and silver palette.
- `ar_grifo_01` (**Grifo de Tempestade**): Noble winged griffin soaring across crackling lightning clouds, bronze feathers and electric blue palette.
- `ar_roc_01` (**Roc dos Céus**): Titanic mythological bird of prey spreading colossal wings over mountain peaks, sunlit gold and cerulean palette.
- `ar_harpia_01` (**Harpia das Rajadas**): Swift winged harpy diving through swirling wind currents with razor talons, pearl white and azure palette.

### Luz ✨
- `luz_pilar_01` (**Pilar de Luz**): Radiant alabaster temple obelisk emitting golden solar beams toward the heavens, ivory and warm gold palette.
- `luz_unicornio` (**Unicórnio Sagrado**): Luminous white mythological unicorn with a glowing golden spiral horn standing in sunlit mist, champagne gold and pearl palette.
- `luz_valquiria` (**Valquíria Celestial**): Armored winged valkyrie holding a radiant golden spear floating in bright clouds, gold, white and warm amber palette.
- `luz_esfinge_01` (**Esfinge Solar**): Regal winged golden sphinx guarding an illuminated desert sanctuary at sunrise, sun gold and sandstone palette.

### Trevas 🌑
- `sombra_pilar_01` (**Pilar de Trevas**): Cursed amethyst obsidian obelisk leaking violet shadow wisps under a dark eclipse, deep purple and charcoal palette.
- `sombra_cerbero` (**Cérbero das Sombras**): Three-headed shadowy hound with glowing fiery eyes prowling over charred underworld rocks, obsidian, crimson and violet palette.
- `sombra_quimera` (**Quimera Sombria**): Dark mythological chimera with lion, goat and serpent heads emerging from purple mist, midnight violet and ember palette.
- `sombra_banshee` (**Banshee Ancestral**): Spectral hooded banshee floating amidst glowing purple soul wisps, indigo and ghostly lilac palette.

### Sínteses Lendárias ✨
- `fusao_magma_01` (**Golem de Magma**): Colossal magma golem fused from obsidian, lava veins and emerald crystal shards, molten orange and basalt palette.
- `fusao_tempestade_01` (**Leviatã Celeste**): Winged celestial storm leviathan soaring through thunderclouds and ocean spray, cyan lightning and silver palette.
- `fusao_eclipse_01` (**Serafim do Eclipse**): Six-winged seraphim bathed in golden solar corona and swirling violet shadow mist beneath an eclipse, radiant gold and amethyst palette.

---

## Parâmetros do Recortador 3×8 (`sliceMythologicalSheet`)
Disponível na aba **Galeria & Forja de Cartas** do jogo:
- `gridLeft = 0.0175`, `gridRight = 0.9825`
- `gridTop = 0.106`, `gridBottom = 0.982`
- `sx = (gridLeft + col * cellW + cellW * 0.115) * W`
- `sy = (gridTop + row * cellH + cellH * 0.135) * H`
- `sw = (cellW * 0.77) * W`, `sh = (cellH * 0.495) * H`
