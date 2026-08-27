# Project Memory

Este arquivo guarda a memoria permanente de alto nivel do projeto.

## Identidade do projeto

O projeto e uma operacao de AI commerce, product discovery e creative validation.

Shopee Affiliate e o primeiro canal de validacao, nao o destino final.

## Tese central

Usar afiliados como mecanismo de baixo risco para descobrir produtos com demanda real antes de investir capital em estoque, fornecedores, branding, white label ou marca propria.

## Loop de aprendizado

Research -> Test -> Measure -> Learn -> Update Knowledge -> Test Again

## Stack atual

- ChatGPT
- Claude
- Higgsfield
- Codex
- Claude-Mem
- OmniRoute
- Higgsfield MCP, quando configurado

## Principio de arquitetura

AI e infraestrutura da empresa, nao o produto. A operacao deve permanecer vendor-agnostic sempre que possivel.

## Regra epistemologica (invariante)

Nunca apresentar inferencia de IA como fato. Toda inteligencia carrega evidence_level (FACT, SUPPORTED, INFERENCE, ASSUMPTION, UNKNOWN) + fonte. Suposicao/inferencia so vira fato via experimento com amostra suficiente.

## Pipeline central

Produto -> Inteligencia -> Comprador -> Hipoteses (angles) -> Criativos -> Experimentos -> Dados -> Aprendizado -> Proxima acao.

## Roadmap v2.0 (8 fases)

1 Product Intelligence · 2 Buyer Intelligence · 3 Angle Engine · 4 Creative Engine · 5 Creative Workspace · 6 Publishing & Metrics · 7 Winner Engine · 8 Learning Engine. Implementacao incremental, sistema sempre utilizavel, CSV+Git como fonte de verdade, sem DB/scraping/auth/publicacao automatica. Fases 1 (Product Intelligence), 2 (Buyer Intelligence), 3 (Angle Engine), 4 (Creative Strategist) e 5 (Creative Workspace) concluidas em 2026-08-27.

Creative Workspace (Fase 5): STRATEGY != PRODUCTION. creatives.csv tem strategy_status (decisao) e production_status (esteira) independentes + owner (JOAO/PIETRA) + image_asset/video_asset/final_asset (paths/links, sem upload) + production_notes. production.ts nextActionFor deriva WHAT+tool por etapa (IMAGE->Nano Banana, ANIMATION->Higgsfield, EDIT->CapCut). Tela Creative Workspace = Kanban por production_status; cada card responde WHO (owner) / WHAT (hook) / NEXT ACTION. Producao manual.

Creative Strategist (Fase 4): creatives.csv (C###) = Creative Pack completo, nasce de um angle_id (herda buyer_hypothesis_id + mechanism). Cadeia rastreavel product->buyer->angle->creative. briefContext.ts compila o contexto para o operador. LLM = cerebro; Claude Code = operador sem API (le CSVs, propoe packs no chat, grava apos aprovacao); ai_operator torna API-agnostico. Producao Nano Banana->Higgsfield->CapCut->publicacao e manual. explore vs exploit por pack. A LLM nunca transforma inferencia em fato.

Angle Engine: angles.csv (A###) liga buyer_hypothesis_id + mechanism + promise/creative_hypothesis; angle e hipotese de comunicacao testavel, obrigatoriamente vinculada a uma buyer hypothesis; angle != format != hook. Ranking explicavel (ranking.ts rankAngles, fatores nomeados, sem score magico, historical=UNKNOWN sem dados). Prepara o handoff para o Creative Pipeline (Fase 4/5) e para comandos futuros do Claude Code (ANALYZE / GENERATE CREATIVES), ainda nao implementados.

Buyer Intelligence: buyer signals granulares reusam product_signals.csv (signal_type buyer_*); buyer_hypotheses.csv guarda as hipoteses compostas (H###) com mechanism + evidence_level, unidade de entrada do futuro Angle Engine. Mecanismos = vocabulario controlado (persuasion.ts); os que fazem claim factual exigem evidencia (aviso, nao bloqueio). Protocolo futuro "ANALYZE <product_id>": Claude Code le products/product_signals, propoe buyer signals + hypotheses no chat com defaults conservadores, grava so apos aprovacao (assistido, sem API de LLM). Ainda nao implementado.

