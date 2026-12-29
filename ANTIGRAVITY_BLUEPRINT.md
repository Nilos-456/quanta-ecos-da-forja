# Quanta: Ecos da Forja — Blueprint Completo do Projeto

> **Objetivo deste documento:** Especificação completa e fonte única de verdade (*Single Source of Truth*) para o projeto web **Quanta: Ecos da Forja**.

---

## 1. Visão Geral do Jogo

* **Título:** *Quanta: Ecos da Forja*
* **Gênero:** TCG (Trading Card Game) Estratégico Elemental em Navegador
* **Inspiração Principal:** *Elements the Game* (economia de Pilares + Quanta por elemento + Criaturas com habilidades ativas + Permanentes/Escudos).
* **Direção de Arte:** Criaturas Mitológicas em pintura digital estilizada (*golden hour*), molduras elementais com área de texto em pergaminho claro e contraste alto.
* **Stack:** HTML5 + CSS3 Modular + JavaScript ES Modules (100% client-side + `localStorage` + GitHub Pages).

---

## 2. Estrutura de Pastas

```text
quanta-ecos-da-forja/
├── index.html
├── README.md
├── ANTIGRAVITY_BLUEPRINT.md
├── .github/workflows/deploy.yml
├── docs/
│   ├── GDD.md
│   └── PROMPTS_ARTE.md
├── src/
│   ├── styles.css
│   ├── data/
│   │   └── cards.js
│   ├── engine/
│   │   ├── audio.js
│   │   ├── gameEngine.js
│   │   └── ai.js
│   └── ui/
│       ├── cardRenderer.js
│       ├── boardRenderer.js
│       ├── gallery.js
│       ├── deckbuilder.js
│       ├── campaign.js
│       └── main.js
└── assets/
    └── cards/
        ├── fogo_pilar_01.png ... sombra_banshee.png (24 cartas mitológicas)
        ├── fusao_magma_01.png
        ├── fusao_tempestade_01.png
        └── fusao_eclipse_01.png
```

---

## 3. Regras e Mecânicas do Motor de Jogo

### 3.1 Estrutura da Partida
* **HP Inicial:** `100 / 100` para Jogador e IA.
* **Recursos Iniciais:** `1 Quanta` de cada um dos 6 elementos + `5 cartas` na mão inicial.
* **Deck Base:** `30 cartas` (2 cópias de cada um dos 6 Pilares + 1 cópia de cada uma das 18 Criaturas Mitológicas). Deckbuilder suporta 30–35 cartas (máx. 3 cópias).
* **Limite de Campo:** `5 slots` de Criaturas por lado + Pilares agrupados + `1 slot` de Eco (armadilha).
* **Limite de Mão:** `8 cartas`.
* **Condições de Vitória:**
  1. Reduzir o HP do oponente a `0`.
  2. **Exaustão de Deck:** Comprar com deck vazio causa `10 de dano` imediato.
  3. **Convergência:** Acumular `25+ Quanta` em um único elemento por `2 turnos seguidos`.

### 3.2 Os 6 Elementos Fundamentais
| ID | Elemento | Ícone | Cor Hex | Identidade Mecânica |
| :--- | :--- | :---: | :--- | :--- |
| `fogo` | Fogo | 🔥 | `#f97316` | Pressão agressiva e **Queimadura**. |
| `agua` | Água | 💧 | `#38bdf8` | Controle, cura, roubo de Quanta e **Submergir**. |
| `terra` | Terra | 🪨 | `#65a30d` | Resistência e **Muralha**. |
| `ar` | Ar | 🌪️ | `#7dd3fc` | Tempo, compra, **Evasão** e retorno à mão (*Bounce*). |
| `luz` | Luz | ✨ | `#eab308` | Cura, purificação de Queimadura e **Égide**. |
| `sombra` | Trevas | 🌑 | `#a855f7` | **Dreno** e roubo de Quanta. |

### 3.3 As 5 Mecânicas Inovadoras
1. **Sacrifício de Pilar (Anti-Mana Screw):** 1x por turno, converte qualquer carta da mão em `+1 Pilar` do elemento daquela carta.
2. **Reações de Clima Compartilhado (2 turnos):**
   * `Fogo + Água → Vapor`: `-1 ATQ` em todas as criaturas e bloqueia qualquer cura.
   * `Água + Ar → Tempestade`: Pilares de Água e Ar geram `+1 Quanta` extra por turno.
   * `Luz + Trevas → Eclipse`: Custos reduzidos em `-1 Quanta` (mín. 1) e passivas defensivas (*Muralha* / *Égide*) pausadas.
3. **Síntese / Fusão na Mão:** Com os 2 ingredientes na mão + `2 Quanta` totais (qualquer elemento), forja diretamente uma Criatura Híbrida Lendária.
4. **Ecos (Armadilhas Ocultas):** Slot dedicado disparado automaticamente durante o turno do oponente.
5. **Fadiga do Pilar (Anti-Snowball):** Acima de 6 Pilares do mesmo elemento, cada Pilar excedente causa `1 de dano` por turno ao próprio controlador.
