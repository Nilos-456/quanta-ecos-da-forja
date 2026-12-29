# Game Design Document (GDD) — Quanta: Ecos da Forja

## 1. Conceito Central
**Quanta: Ecos da Forja** é um Trading Card Game tático por turnos inspirado em *Elements the Game*, projetado para navegador com partidas rápidas (5–10 minutos), profundidade econômica multi-elemental e mecânicas modernas anti-frustração (*Sacrifício de Pilar*, *Fadiga do Pilar*, *Clima Compartilhado*, *Síntese na Mão* e *Ecos*).

## 2. Economia de Quanta e Pilares
Cada jogador gerencia **6 reservas independentes de Quanta**:
- **Fogo (`fogo`)** 🔥 — Dano explosivo e dano contínuo (*Queimadura*).
- **Água (`agua`)** 💧 — Controle de ritmo (*Submergir*), cura e roubo de recursos.
- **Terra (`terra`)** 🪨 — Absorção passiva de dano (*Muralha*) e corpos robustos.
- **Ar (`ar`)** 🌪️ — Compra de cartas, proteção contra habilidades (*Evasão*) e retorno à mão (*Bounce*).
- **Luz (`luz`)** ✨ — Cura elevada, purificação e reflexão defensiva (*Égide*).
- **Trevas (`sombra`)** 🌑 — Roubo de vida (*Dreno*) e drenagem de Quanta inimiga.

### Geração e Limite Suave
- Cada **Pilar** gera `+1 Quanta` do seu elemento no início do turno do controlador.
- **Sacrifício de Pilar:** 1 vez por turno, qualquer carta da mão pode ser sacrificada para criar `+1 Pilar` do elemento da carta descartada, eliminando travamentos de mana (*mana screw*).
- **Fadiga do Pilar:** Manter mais de `6 Pilares` do mesmo elemento inflige `1 de dano` por turno ao controlador para cada pilar excedente, impedindo acúmulo infinito sem risco.

## 3. Fluxo de Combate e Turnos
1. **Início do Turno:**
   - Geração de Quanta (Pilares + bônus de Clima *Tempestade* + habilidades passivas como *Leviatã Celeste*).
   - Verificação de **Convergência** (25+ Quanta em um único elemento por 2 turnos seguidos = vitória imediata).
   - Aplicação de **Fadiga do Pilar** (>6 pilares de um elemento).
   - Aplicação de **Queimadura** (causa dano igual às cargas acumuladas e reduz 1 carga).
   - Atualização da duração do **Clima Compartilhado** (2 turnos).
   - Compra de 1 carta (se deck vazio → **Exaustão**: 10 de dano direto).
2. **Fase Principal:**
   - Jogar Pilares (custo 0), invocar Criaturas (até 5 no campo), preparar Ecos (1 slot oculto), ativar habilidades ativas de criaturas em campo, sacrificar 1 carta em Pilar ou executar **Síntese** na mão.
   - Jogar cartas elementais em sequência pode disparar **Reações de Clima Compartilhado**.
3. **Fase de Combate:**
   - Criaturas prontas (não recém-invocadas e não Submersas) podem atacar criaturas inimigas ou o herói adversário diretamente.
   - Ao clicar em **Encerrar Turno**, quaisquer criaturas prontas que ainda não atacaram disparam um ataque automático contra o herói oponente (respeitando Muralha, Égide, Dreno e Queimadura).

## 4. Clima Compartilhado (2 Turnos)
| Combinação | Clima | Efeito Global |
| :--- | :--- | :--- |
| Fogo + Água | **Vapor** 🌫️ | `-1 ATQ` em todas as criaturas e bloqueia toda cura. |
| Água + Ar | **Tempestade** ⛈️ | Pilares de Água e Ar geram `+1 Quanta` extra por turno. |
| Luz + Trevas | **Eclipse** 🌘 | Custos reduzidos em `-1 Quanta` (mín. 1); *Muralha* e *Égide* ficam pausadas. |

## 5. Síntese / Fusão na Mão
Com os 2 ingredientes na mão + 2 Quanta totais (qualquer combinação de elementos), o jogador funde ambas as cartas diretamente no campo:
- **Golem de Magma** (`8/9`): *Fênix de Cinzas* + *Basilisco de Cristal* → Muralha 2 + Queimadura 2 ao atacar.
- **Leviatã Celeste** (`7/8`): *Sereia da Maré* + *Harpia das Rajadas* → Evasão + gera `+1💧` e `+1🌪️` por turno.
- **Serafim do Eclipse** (`8/8`): *Unicórnio Sagrado* + *Banshee Ancestral* → Égide 2 + Dreno 3 + ativa **Eclipse** automaticamente.

## 6. Campanha PvE & Progressão
- **6 Chefes Elementais** com decks temáticos e estratégias distintas (Ignis, Thalassa, Terron, Zephyra, Solaris e Umbra).
- Vitórias concedem **Eletros**, usados para aprimorar cartas da coleção (*Forja de Upgrade*, concedendo `+1 ATQ` ou `+1 HP` até o Nível 3) com progresso persistido em `localStorage`.
