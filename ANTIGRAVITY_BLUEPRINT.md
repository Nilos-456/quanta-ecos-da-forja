# Quanta: Ecos da Forja — Blueprint Mestre v2.0

> **Fonte única de verdade (*Single Source of Truth*)** consolidando o Jogo Base (6 Elementos, 27 Cartas) + Expansão *Magic: The Gathering* (Vida, Morte & 7 Pecados Capitais — 9 Elementos, 45 Cartas) = **15 Elementos, 72 Cartas e 8 Reações de Clima**.

---

## 1. Estrutura Implementada
- `index.html` — Aplicação principal (Arena, Campanha PvE, Deckbuilder com Presets, Galeria 72 cartas & Slicer 3×8 / 3×3, Grimório de Regras)
- `recortador_cartas.html` — Utilitário dedicado de recorte de folhas 3×8 e 3×3 com exportação de PNGs
- `src/data/elements.js` — 15 Elementos + 8 Climas Compartilhados
- `src/data/cards_base.js` — 24 Cartas Mitológicas Base + 3 Sínteses Lendárias
- `src/data/cards_expansion.js` — 45 Cartas da Expansão (9 Pilares Utilitários, 9 Criaturas Táticas, 9 Lendárias, 9 Feitiços, 9 Permanentes/Ecos)
- `src/data/cards.js` — Índice unificado das 72 cartas, 6 decks prontos de arquétipos, 7 Chefes PvE e persistência `localStorage`
- `src/engine/gameEngine.js` — Motor completo v2.0 (Mulligan T1, 15 Quanta, Permanentes, Feitiços, Ecos, Síntese, 8 Climas, Florescimento, Exumar, Renascer, Toque da Morte, Fúria, Tributo, Ataque Duplo, Espelhar, Torpor/Defensor, Devorar, Sedução/Controle 1t, Supremacia/Soberano)
- `src/engine/ai.js` — IA tática compatível com todos os 15 elementos, feitiços e permanentes
- `assets/sheet/` — Folhas 3×3 da expansão (`expansao_lendarias_3x3.jpg` + folhas geradas)
- `assets/cards/` — Todas as 72 artes individuais `.png`

## 2. Os 15 Elementos
- **Base (6):** Fogo 🔥, Água 💧, Terra 🪨, Ar 🌪️, Luz ✨, Trevas 🌑
- **Expansão MTG (9):** Vida 🌿, Morte 💀, Ira 💢, Ganância 💰, Inveja 🐍, Preguiça 🦥, Gula 🍖, Luxúria 🥀, Soberba 👑

## 3. Os 8 Climas Compartilhados (2 Turnos)
1. 🔥+💧 **Vapor:** `-1 ATQ` global e bloqueia curas.
2. 💧+🌪️ **Tempestade:** Pilares de Água e Ar geram `+1 Quanta` extra.
3. ✨+🌑 **Eclipse:** Feitiços/Ecos custam `-1` (mín. 1); Muralha e Égide pausadas.
4. 🌿+💀 **Ciclo Espectral:** Ao morrer criatura, controlador compra 1 carta e ganha `+2 HP`.
5. 💢+💰 **Febre do Ouro:** Criaturas ganham `+2 ATQ`, mas custam `+1 Quanta` extra.
6. 🐍+🥀 **Obsessão:** Habilidades custam `-1` (mín. 1) e ataques têm 25% de chance de errar.
7. 🦥+🍖 **Letargia Devoradora:** Pilares geram metade do Quanta extra; criaturas ganham `+0/+2` ao fim do turno.
8. 👑+💀 **Tirania Imortal:** Apenas a criatura mais forte de cada lado pode atacar, com `+3 ATQ` e Dreno 2.
