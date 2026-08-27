# Team Workflow

Este documento define como duas pessoas operam o negocio usando o repositorio.

## Roles

### Founder / Business Operator

Responsavel por:

- estrategia;
- produto;
- pesquisa;
- analise;
- decisoes;
- tecnologia;
- automacao;
- financas.

### Creative / Distribution Operator

Responsavel por:

- producao de criativos;
- Higgsfield;
- edicao;
- publicacao;
- gestao das redes;
- execucao dos testes;
- coleta de dados.

## Founder view

O founder deve conseguir enxergar:

- estado do negocio;
- produtos em teste;
- winners;
- resultados;
- gargalos;
- proximas decisoes.

Arquivos principais:

- `data/products.csv`
- `data/experiments.csv`
- `data/performance.csv`
- `data/winners.csv`
- `data/losers.csv`
- `data/tasks.csv`
- `DECISIONS.md`
- `PROJECT_MEMORY.md`

## Creative view

A creative operator deve conseguir abrir o repositorio e saber:

- o que precisa fazer;
- quais criativos produzir;
- quais produtos testar;
- onde publicar;
- quais dados registrar;
- o que fazer quando um criativo performa bem.

Arquivos principais:

- `data/production_queue.csv`
- `data/content_calendar.csv`
- `data/creative_database.csv`
- `data/hooks.csv`
- `data/scripts.csv`
- `data/prompts.csv`
- `templates/creative-brief.md`

## Rotina diaria

1. Ver `data/tasks.csv`.
2. Ver criativos em `production_queue.csv` com status `ready`, `editing` ou `scheduled`.
3. Publicar conteudos planejados em `content_calendar.csv`.
4. Registrar publicacoes em `published_content.csv`.
5. Registrar metricas disponiveis em `performance.csv`.
6. Atualizar status do criativo.

## Quando um criativo performa bem

1. Registrar resultado em `performance.csv`.
2. Atualizar experimento em `experiments.csv`.
3. Registrar aprendizado em `learnings.csv`.
4. Se superar benchmark interno, marcar em `winners.csv`.
5. Decompor hook, visual, narrativa, oferta, CTA, duracao e edicao.
6. Criar novas variacoes em `production_queue.csv`.

## Review semanal

Usar `templates/weekly-review.md`.

Perguntas obrigatorias:

- O que foi publicado?
- O que vendeu?
- Quais produtos merecem mais testes?
- Quais criativos merecem variacoes?
- Quais produtos devem ser pausados ou descartados?
- Qual e a decisao mais importante da semana?

