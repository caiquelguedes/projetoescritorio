# ADR 0007 — Padronização de CSS e acessibilidade visual

- Status: Proposta
- Data: 2026-05-18
- Eixos: IHC/Acessibilidade; Gerência de Configuração

## Contexto

`client/src/App.css` concentra ~1000+ linhas de layout, componentes, páginas e responsividade. Há duplicações (`badge--cinza`/`badge--neutro`, `avatar--docente`/`avatar--servidor`), tokens hardcoded e breakpoints sem nome.

## Decisão

- Separar CSS em `tokens.css`, `base.css`, `layout.css`, `components.css` e páginas (ou CSS Modules por componente).
- Tokens para cores, radius, sombra, espaçamento e breakpoints documentados.
- `:focus-visible` com contraste alto e `prefers-reduced-motion`.
- Alvos de toque mínimos 44x44px.
- Modal via `<dialog>` nativo; rodapé sticky e corpo rolável.
- Grid: `minmax(min(320px, 100%), 1fr)`.
- Filtros/pilulas também precisam de estado de foco visível e alvo mínimo.

## Consequências

- Positivas: manutenção mais barata, consistência visual, melhor WCAG.
- Negativas: quebra visual pontual se classes forem renomeadas sem testes visuais.
- Mitigação: migrar por camada, mantendo aliases das classes antigas por uma versão.
