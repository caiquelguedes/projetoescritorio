# ADR 0004 — Estratégia de testes

- Status: Proposta
- Data: 2026-05-18
- Eixos: Testes de Software; Gerência de Configuração

## Contexto

Hoje existe apenas `scripts/smoke-test.js` (fluxo API ponta a ponta). Não há testes automatizados de UI/domínio, cobertura ou CI.

## Decisão

Adotar pirâmide pragmática:

1. **Vitest** para testes unitários do domínio (prioridade 1).
2. **React Testing Library + user-event** para componentes/páginas (prioridade 2 e 4).
3. **MSW** para isolar chamadas HTTP no cliente.
4. **Supertest** para testes de rotas Express (evolução do smoke test).
5. **Playwright** opcional para 1-2 jornadas E2E após estabilizar a base.

## Critérios

- 100% das transições da máquina de estados cobertas.
- Testes de abas por perfil (proibição de "Novo projeto" para discente).
- Login: erro, sucesso, persistência, aba inicial.
- Fluxo completo: interesse → em contato → confirmação → relatório → certificado.
- Regras negativas: ausência de ações de horas/bolsa/alteração acadêmica.

## Consequências

- Positivas: regressões detectadas cedo; documentação viva das regras; CI confiável.
- Negativas: adicionar dependências e tempo de execução no CI.
