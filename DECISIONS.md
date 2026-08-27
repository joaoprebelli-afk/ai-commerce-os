# Decisions

Indice de decisoes estrategicas.

## Accepted

- `docs/decisions/ADR-0001-shopee-first.md`: iniciar monetizacao por Shopee Affiliate.
- `docs/decisions/ADR-0002-ai-commerce-not-shopee-tool.md`: modelar o projeto como AI commerce/product discovery, nao como ferramenta exclusiva de Shopee.
- `docs/decisions/ADR-0003-local-dashboard-csv-source-of-truth.md`: dashboard local com CSVs como fonte de verdade.
- Regra epistemologica (invariante do sistema): toda informacao de inteligencia carrega um evidence_level — FACT, SUPPORTED, INFERENCE, ASSUMPTION ou UNKNOWN — mais a fonte. Uma inferencia da IA nunca e apresentada como fato; so um experimento com amostra suficiente promove ASSUMPTION/INFERENCE para FACT.
- Product Intelligence e implementada reusando product_signals.csv (+ coluna evidence_level), sem nova tabela nem banco de dados.
- Buyer Intelligence (Fase 2): atributos granulares do comprador reusam product_signals.csv (signal_type buyer_*); hipoteses compostas vivem em buyer_hypotheses.csv (arquivo proprio, unidade que alimenta o Angle Engine); mecanismos de persuasao sao vocabulario controlado em codigo (persuasion.ts), nao dado editavel.
- Mecanismos que fazem claim factual (SOCIAL_PROOF, SCARCITY, PRICE_ANCHORING, TRANSFORMATION, AUTHORITY) exigem evidencia: usar sem signal FACT/SUPPORTED de apoio gera AVISO (nao bloqueio), preservando velocidade. Distinguir "mecanismo possivel" de "prova de que funciona".
- Angle Engine (Fase 3): angles vivem em angles.csv (arquivo proprio, handoff para Creative Pipeline e Claude Code); todo angle e obrigatoriamente vinculado a uma buyer_hypothesis_id existente (impede gatilho solto); Angle != Format != Hook (angle guarda apenas hook_direction, nunca format).
- Ranking de angles e explicavel (funcao pura rankAngles com fatores nomeados), nao um score magico; priority e decisao humana informada pelo scorecard; historicalPerformance fica UNKNOWN enquanto nao houver experiments/performance/learnings reais (nao fingir precisao).
- Creative Strategist (Fase 4): a inteligencia criativa e da LLM (Claude Code como operador inicial, SEM API de LLM no OS); o codigo so compila contexto (brief-context) e guarda o Creative Pack. Campo ai_operator deixa a arquitetura API-agnostica. Creative Pack vive em creatives.csv proprio; todo pack e vinculado a um angle_id existente (herda buyer_hypothesis_id e mechanism do angle). Producao (Nano Banana -> Higgsfield -> CapCut -> publicacao) e manual; o OS so gera/guarda os prompts.
- explore_or_exploit em cada creative pack: EXPLORE (descobrir, domina sem winners) vs EXPLOIT (variacoes de um winner via variation_of). A LLM propoe hipoteses de comunicacao e NUNCA transforma inferencia em fato; claim factual no roteiro exige signal FACT/SUPPORTED; so performance promove.
- Creative Workspace (Fase 5): STRATEGY != PRODUCTION — dois eixos de status independentes num creative (strategy_status = decisao; production_status = esteira de fazer). Nunca misturar. Um creative pode ser strategy=WINNER + production=READY_TO_POST, ou strategy=APPROVED + production=IMAGE, etc. Producao Nano Banana->Higgsfield->CapCut e manual; assets sao paths/links (sem upload/host). owner por creative (JOAO/PIETRA); next_action derivado do production_status (funcao pura nextActionFor). Workspace = tela Kanban dedicada por production_status.
- Roadmap v2.0 em 8 fases incrementais, sempre mantendo o sistema utilizavel, priorizando a meta de primeira venda em 30 dias e evitando over-engineering.

## Proposed

- Nome da marca.
- Primeira categoria de foco.
- Criterios quantitativos minimos para winner.
- Ferramenta paga de product intelligence, se alguma.
