# AI Commerce / Product Discovery & Creative Validation

Este repositorio e a memoria operacional de uma operacao de AI commerce, descoberta de produtos e validacao criativa.

Shopee Affiliate e o primeiro canal comercial, mas nao e o destino final.

Visao de longo prazo:

**Affiliate -> Product Discovery -> Creative Validation -> Demand Validation -> Scaling -> Supplier Research -> White Label -> Own Brand**

Ele deve responder, de forma simples:

- o que estamos tentando alcancar;
- quais produtos estamos testando;
- quais criativos estao sendo produzidos;
- quais conteudos foram publicados;
- quais resultados foram obtidos;
- quais hipoteses estao em teste;
- quais produtos ou criativos venceram;
- quais foram descartados;
- quais decisoes foram tomadas;
- qual e a proxima acao recomendada.

## Fase atual

**Shopee-first validation**

A primeira fase comercial usa Shopee Affiliate, sem esperar elegibilidade no TikTok Shop.

Canais iniciais:

- TikTok organic
- Instagram Reels
- Facebook Reels
- Shopee Video
- links de afiliado Shopee

## Como usar

1. Registre produtos em `data/products.csv`.
2. Registre links e Sub_ids em `data/affiliate_links.csv`.
3. Registre sinais de mercado em `data/product_signals.csv`.
4. Crie hipoteses em `data/experiments.csv`.
5. Estude criativos externos em `data/creative_database.csv`.
6. Produza criativos a partir de `data/production_queue.csv`.
7. Publique e registre em `data/published_content.csv`.
8. Atualize resultados em `data/performance.csv`.
9. Transforme aprendizados em `data/learnings.csv`.
10. Marque winners e losers em `data/winners.csv` e `data/losers.csv`.
11. Documente decisoes em `docs/decisions/`.

## How to run locally

Install dependencies:

```bash
npm install
```

Run the local dashboard:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

Build and run production-like localhost:

```bash
npm run build
npm start
```

Open:

```text
http://127.0.0.1:8787
```

## How two operators collaborate

Operator A:

1. `git pull`
2. Open dashboard
3. Work
4. Save
5. `git status`
6. `git diff`
7. `git add .`
8. `git commit -m "Update operating data"`
9. `git push`

Operator B:

1. `git pull`
2. Open dashboard
3. Work
4. Save
5. `git status`
6. `git diff`
7. `git add .`
8. `git commit -m "Update operating data"`
9. `git push`

Do not edit the same CSV simultaneously without syncing first.

If Git reports a conflict, do not resolve it silently. Inspect the conflict, decide which rows are correct, then commit the resolved file.

## Memoria permanente

- `PROJECT_MEMORY.md`
- `DECISIONS.md`
- `AGENTS.md`
- `CHANGELOG.md`

Claude-Mem pode ser usado como camada adicional, mas a memoria permanente nao deve depender exclusivamente dela.

## Operadores

**Founder / Business Operator**

Responsavel por estrategia, pesquisa, analise, tecnologia, automacao, priorizacao e decisoes.

**Creative / Distribution Operator**

Responsavel por criacao, edicao, publicacao, gerenciamento das contas sociais e execucao dos testes criativos.

## Principio central

O objetivo nao e apenas criar conteudo.

O objetivo e construir uma maquina que descubra:

**produto certo + criativo certo + audiencia certa + plataforma certa = vendas**

Loop operacional:

**Research -> Test -> Measure -> Learn -> Update Knowledge -> Test Again**
