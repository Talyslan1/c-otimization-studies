# Apresentação — Otimização em Compiladores C

Deck em **Astro + HTML/CSS/JS** baseado no mini artigo da Guia 3, com visual inspirado nos decks de referência (preto, azul elétrico e cards azul-gelo) e fonte **Poppins**.

## Rodar localmente

```bash
npm install
npm run dev
# abrir http://localhost:4321
```

Build de produção + servidor Node (necessário para a demo com GCC real):

```bash
npm run build
npm run preview
```

## Navegação

- `←` / `→` ou `Espaço`: trocar slide
- `Home` / `End`: primeiro / último slide
- `F`: tela cheia
- `N` ou botão **Notas** no rodapé: abrir/fechar as notas detalhadas do apresentador (fechadas por padrão)
- `Esc`: fechar as notas quando abertas
- Clique nos indicadores do rodapé ou swipe no touch

## Demo ao vivo

- **Demo 1 (slide 17):** troca o assembly de `computa()` entre `-O0` e `-O3`; o botão compila com o GCC real via API local.
- **Demo 2 (slide 18):** o botão executa o benchmark `saxpy` com GCC de verdade (`/api/demo.json`), atualizando tempos, speedup, tamanho e checksum.

A rota `src/pages/api/demo.json.ts` usa o `gcc` disponível na máquina. Se a API não estiver disponível (ex.: hospedagem estática), a apresentação avisa e mantém os valores medidos do artigo.

## GitHub Pages

O workflow `.github/workflows/deploy.yml` faz o build estático com `BASE_PATH=/c-otimization-studies/` e publica `apresentations/dist/client` no GitHub Pages:

```text
https://talyslan1.github.io/c-otimization-studies/
```

No Pages (hospedagem estática) a API local com GCC não roda; a demo executa o mesmo C compilado para WebAssembly (`public/demo/saxpy_O0..O3.wasm`) no navegador e atualiza as barras com os tempos medidos. A compilação com GCC real fica disponível automaticamente quando a apresentação roda localmente (`npm run dev` ou `npm run preview`).

## Estrutura

```text
src/
  layouts/DeckLayout.astro
  pages/index.astro          # 21 slides
  pages/api/demo.json.ts     # compila e executa o benchmark com GCC
  scripts/deck.js            # navegação + demos
  styles/deck.css            # design system do deck
public/images/               # gráficos, fórmulas e logo IFAL
public/demo/                 # C compilado para WebAssembly (-O0..-O3) usado no Pages
```
