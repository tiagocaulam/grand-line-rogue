# One Piece: Grand Line Rogue

Roguelike tático por turnos em JavaScript puro (ES Modules, sem dependências externas) ambientado no arco **East Blue** de One Piece. Monte seu bando pirata, navegue por rotas ramificadas em 3 ilhas icônicas, conquiste Akuma no Mi lendárias e enfrente chefes temidos até cruzar a Reverse Mountain.

## Mecânicas Principais

- **3 Ilhas do East Blue:**
  1. **Shells Town** (Chefe: Capitão Morgan "Mão de Machado")
  2. **Orange Town** (Chefe: Buggy, o Palhaço)
  3. **Vila Syrup** (Chefe: Capitão Kuro dos Cem Planos)
- **Recrutamento Estilo Pokelike (Zero Clones):** Escolha entre Monkey D. Luffy, Roronoa Zoro ou Vinsmoke Sanji como capitão inicial e recrute até 4 titulares na linha de frente (além de reservas no convés). Personagens já recrutados nunca aparecem duplicados.
- **Regra Irreversível de 1 Akuma no Mi:** Cada pirata possui no máximo 1 slot de Akuma no Mi. Quem já nasce com fruta (como Luffy com a *Gomu Gomu no Mi* ou Chopper com a *Hito Hito no Mi*) não pode consumir outra; tripulantes sem fruta podem comer 1 fruta encontrada em eventos ou comprada no Mercado Negro de forma permanente.
- **Haki, Kairoseki e Imunidades Canônicas:**
  - *Bara Bara no Mi* reduz drasticamente golpes cortantes (`IMUNE BARA BARA!`).
  - *Mera Mera no Mi* concede intangibilidade Logia contra ataques normais, sendo perfurada por usuários com **Manual de Haki** ou **Algemas de Kairoseki**.
  - **Kairoseki (Pedra do Mar)** aplica +30% de dano contra qualquer usuário de Akuma no Mi.
  - Sistema de afinidades elementais OPTC (`STR > DEX > QCK > STR`, `PSY <-> INT`).
- **Sinergias de Tripulação:** Cozinheiro (cura pós-batalha e desconto no banquete), Navegadora (+20% Berries), Médico (+30% eficiência de cura), Atirador (disparo gratuito na abertura do combate), Dupla de Espadachins (+ATQ e crítico) e Laços do Chapéu de Palha (+8% nos atributos base).
- **Mapas Procedurais em Camadas (DAG):** Cada ilha gera rotas ramificadas da camada 0 até o Chefe na camada 6, com portos de recrutamento, encontros no mar, combates comuns, elites e tavernas/mercadores.

## Como Rodar Localmente

Requer **Node.js 18+** (recomendado Node 20 ou 22).

```bash
node server.js
```

Depois acesse no navegador:

```text
http://localhost:3030
```

Para executar a suíte de verificação de integridade, regras canônicas e simulação estatística de 150 runs:

```bash
node tests/verify_and_balance.mjs
```

## Como Publicar no GitHub Pages

O jogo é totalmente estático (`index.html`, `style.css`, `js/`, `assets/`), não exigindo processo de build:

1. Crie um repositório no GitHub e envie os arquivos da branch `main`.
2. Acesse **Settings > Pages** no repositório.
3. Em **Build and deployment**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`.
4. Salve e aguarde alguns instantes para acessar o link gerado pelo GitHub Pages.
