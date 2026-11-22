# Migrar o NER AGENCY OS para o Lovable

O repositório é grande: ~36 mil linhas, 59 tabelas, servidor Express + Prisma/Postgres, Redis, n8n, Stripe, Gemini e conectores de Ads. Ele não roda como está aqui (Express/Docker/Redis não existem neste ambiente), então será recriado em fases, preservando telas e regras.

## Fase 1 — Fundação (este primeiro ciclo)
- Ativar o Lovable Cloud (banco, login, arquivos).
- Recriar o visual do app original (cores, fontes, layout, menu lateral).
- Login por e-mail/senha e Google; organizações, papéis (RBAC) e isolamento por cliente.
- Esquema do banco: NER Core + NER Business (organizações, usuários, papéis, clientes, leads, oportunidades, propostas, contratos, recebíveis, pagáveis, comissões, auditoria).
- Telas: Login, Dashboard executivo, CRM/Pipeline, Clientes, Financeiro.
- Importar os dados de `database/data/ner-db.json` (filtrando credenciais).

## Fase 2 — Operações
Projetos, briefings, tarefas, entregáveis, aprovações, horas, estratégia, QA, lançamento, tickets, notificações.

## Fase 3 — Criativo, Web e Portal do Cliente
Fábrica de criativos, arquivos, landing pages, UTM, portal do cliente.

## Fase 4 — NER AI Center
Gateway de IA usando a IA integrada do Lovable (sem precisar de chave Gemini), roteamento, prompts, custos, limites e alertas.

## Fase 5 — Integrações externas
Stripe (assinaturas/faturas/webhook), Meta/Google/TikTok Ads, WhatsApp, Resend, webhooks n8n. As chaves serão pedidas pelo formulário seguro quando chegar a hora.

## Notas
- Usuários existentes: na primeira visita confirmam o e-mail e criam nova senha.
- Redis/BullMQ e Docker são substituídos por funções do servidor do Lovable.
- Cada fase termina testada antes da próxima.
