# ⚔️ Quanta: Ecos da Forja

Um **Trading Card Game (TCG) Estratégico Elemental** 100% jogável no navegador, inspirado em *Elements the Game*, com 24 cartas mitológicas ilustradas, 3 fusões lendárias de Síntese, 6 Ecos (armadilhas ocultas), sistema de Clima Compartilhado, Campanha PvE com 6 Chefes Elementais, Deckbuilder e Galeria/Recortador de Folha 3×8.

## 🎮 Jogar Online
Após a ativação do GitHub Pages, o jogo fica disponível diretamente no navegador sem instalação.

## ✨ Destaques e Mecânicas
- **6 Elementos & Economia de Pilares:** Fogo 🔥, Água 💧, Terra 🪨, Ar 🌪️, Luz ✨ e Trevas 🌑.
- **Sacrifício de Pilar (Anti-Mana Screw):** 1x por turno, converta qualquer carta da mão em `+1 Pilar` do elemento dela.
- **Reações de Clima Compartilhado (2 turnos):**
  - `Fogo + Água → Vapor` (`-1 ATQ` global e bloqueia cura)
  - `Água + Ar → Tempestade` (`+1 Quanta` extra nos Pilares de Água e Ar)
  - `Luz + Trevas → Eclipse` (`-1 custo` mín. 1 e pausa *Muralha* / *Égide*)
- **Síntese / Fusão na Mão:** Combine pares lendários diretamente da mão (`Golem de Magma`, `Leviatã Celeste`, `Serafim do Eclipse`).
- **Ecos (Armadilhas Ocultas):** Slot secreto disparado automaticamente em ações do oponente.
- **Fadiga do Pilar & Convergência:** Acima de 6 Pilares do mesmo elemento causa `1 de dano/turno` por excedente; atingir `25+ Quanta` em um elemento por 2 turnos seguidos vence por **Convergência**.
- **Campanha PvE & Forja de Upgrades:** Derrote os 6 Chefes Elementais, ganhe *Eletros* e fortaleça suas cartas.
- **Deckbuilder (30–35 cartas):** Monte e salve decks personalizados em `localStorage`.
- **Galeria & Slicer 3×8:** Explore todas as cartas, configure URL remota (jsDelivr/GitHub) ou recorte novas folhas 3×8 direto no navegador.
- **Áudio Procedural (Web Audio API):** Efeitos sonoros sintetizados em tempo real sem dependências externas.

## 🗂️ Estrutura do Projeto
```text
├── index.html                  # Entrada principal do jogo
├── ANTIGRAVITY_BLUEPRINT.md    # Especificação técnica completa
├── docs/
│   ├── GDD.md                  # Game Design Document
│   └── PROMPTS_ARTE.md         # Guia de direção de arte e prompts
├── assets/cards/               # 24 cartas mitológicas + 3 cartas de Síntese
└── src/
    ├── styles.css              # Design system e animações
    ├── data/cards.js           # Banco de cartas, receitas, Ecos e chefes
    ├── engine/                 # Motor de jogo, IA tática e áudio Web Audio
    └── ui/                     # Renderização de cartas, arena, campanha, deckbuilder e galeria
```

## 🚀 Executar Localmente
Como o projeto utiliza ES Modules nativos, sirva a pasta raiz com qualquer servidor estático:

```bash
npx serve .
# ou
python -m http.server 8080
```

Abra `http://localhost:8080` no navegador.
