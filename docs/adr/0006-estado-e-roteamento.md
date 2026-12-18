# ADR 0006 — Estado de servidor e roteamento no cliente

- Status: Proposta
- Data: 2026-05-18
- Eixos: Arquitetura de Software; Testes

## Contexto

`App.jsx` usa `versao`/`onChange` para disparar refetch em todas as telas, e aba em estado local. Isso gera acoplamento entre componentes, refetch redundante e impossibilidade de deep-link.

## Decisão

1. Adotar **TanStack Query** para dados de servidor:
   - `['projetos','mural']`, `['inscricoes','minhas']`, `['inscricoes','coordenador']`, `['caex','solicitacoes']`, `['caex','notificacoes']`, `['caex','emails']`.
   - mutations invalidam chaves relacionadas.
2. Adotar **React Router** para navegação:
   - `/login`, `/mural`, `/minhas-inscricoes`, `/meus-projetos`, `/caex/*`.
   - `RotaProtegida` usa `PERFIL_CONFIG` (ADR 0005) e sessão.
3. Extrair `AuthProvider`, `ToastProvider` e `AppRoutes` para reduzir `App.jsx`.

## Consequências

- Positivas: cache, loading/error por recurso, URL compartilhável, back/forward, code-splitting.
- Negativas: novas dependências e migração incremental dos componentes.
- Mitigação: migrar por fatia vertical; manter prop `onChange` adaptada durante transição.
