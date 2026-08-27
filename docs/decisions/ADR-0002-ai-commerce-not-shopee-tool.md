# ADR-0002: Modelar como AI commerce, nao como Shopee tool

## Status

Accepted

## Date

2026-08-27

## Context

Shopee Affiliate e o primeiro canal comercial porque ja existe uma conta e permite validar monetizacao com baixo risco.

Mas o objetivo de longo prazo e descobrir demanda real, validar criativos, escalar produtos vencedores, pesquisar fornecedores, investigar white label e eventualmente criar marca propria.

## Decision

O projeto sera modelado como uma operacao de AI commerce, product discovery e creative validation.

Shopee sera tratado como primeiro canal, nao como identidade do produto, da marca ou da arquitetura.

## Consequences

- As tabelas devem aceitar multiplas plataformas.
- A marca deve existir independentemente da Shopee.
- Scores e lifecycle devem contemplar affiliate, scaling, supplier research, white label e own brand.
- Ferramentas de IA devem ser tratadas como infraestrutura substituivel.

