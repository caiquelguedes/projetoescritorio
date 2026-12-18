# 5. Checklist final acionável

## Alta prioridade (fazer primeiro)

- [ ] **Domínio:** canonizar estados de Projeto vs Inscrição (ADR 0001) e resolver inconsistência "admitido/negado/dispensado" x "disponível/em andamento/aguardando retorno/concluído".
- [ ] **Domínio:** implementar módulo puro de transições (`podeTransicionar`/`transicionar`) com testes unitários.
- [ ] **Backend:** validar transições em `src/routes/caex.js` e `src/routes/inscricoes.js` usando o domínio (não checks soltos).
- [ ] **Segurança/auth:** gatear `GET /api/auth/usuarios` por ambiente (`NODE_ENV !== 'production'`) (`src/routes/auth.js`).
- [ ] **Segurança/auth:** tratar 401 global no cliente (limpar sessão + redirecionar para login) em `client/src/api.js`.
- [ ] **Segurança/auth:** planejar migração para cookie HttpOnly + CSRF (ADR 0002); enquanto isso, documentar risco do `localStorage`.
- [ ] **Acessibilidade:** refatorar abas para WAI-ARIA Tabs (`role=tablist/tab/tabpanel`, `aria-selected`, `aria-controls`, teclado) em `client/src/components/Layout.jsx` e `client/src/App.jsx`.
- [ ] **Acessibilidade:** refatorar modal para `<dialog>` nativo com ESC, foco inicial, retorno de foco e backdrop (`client/src/components/Modal.jsx`).
- [ ] **Acessibilidade:** toast com `role="alert"` para erros e `role="status"/polite` para sucesso; pausa timer em hover/foco (`client/src/components/Toast.jsx`, `client/src/App.jsx`).
- [ ] **Acessibilidade:** adicionar `:focus-visible` global e `prefers-reduced-motion` (`client/src/index.css` / `App.css`).
- [ ] **Acessibilidade:** garantir alvos mínimos 44x44px (`.botao--pequeno`, `.botao-icone`, `.aba`, `.perfil-rapido`).
- [ ] **Formulários:** erros por campo com `aria-invalid`/`aria-describedby`/`role="alert"` (`Login.jsx`, `PainelCAEX.jsx`).
- [ ] **Testes:** configurar Vitest + RTL + MSW no client; adicionar teste da máquina de estados.
- [ ] **Testes:** adicionar testes de renderização de abas por perfil e login.
- [ ] **Regras negativas:** adicionar teste/guarda que bloqueia campos/ações de horas, bolsa/pagamento e alteração de dados acadêmicos.

## Média prioridade

- [ ] **Estado de servidor:** adotar TanStack Query para projetos/inscrições/notificações/e-mails; remover `versao/onChange` global.
- [ ] **Roteamento:** adotar React Router com rotas por perfil e guarda de autorização.
- [ ] **Arquitetura:** extrair `AuthProvider`, `ToastProvider` e `AppRoutes` do `App.jsx`.
- [ ] **Contratos:** adicionar JSDoc/TS para DTOs e entidades de domínio.
- [ ] **Erro global:** adicionar Error Boundary em `client/src/main.jsx`.
- [ ] **CI:** criar workflow com `npm ci`, lint, format:check, test, build.
- [ ] **Hooks:** Husky + lint-staged + commitlint (Conventional Commits).
- [ ] **Config:** adicionar `.nvmrc`, `.editorconfig`, `.env.example` (raiz e client), ajustar `.gitignore`.
- [ ] **CSS:** unificar tokens, remover duplicações (`.badge--neutro/.badge--cinza`, `.avatar--docente/.avatar--servidor`), separar camadas.
- [ ] **Correções pontuais:** grid `minmax(min(320px,100%),1fr)`, AbortController nos efeitos, fallback de aba seguro, botão login com `aria-busy`.
- [ ] **Docs:** atualizar README com setup, arquitetura, perfis, limitações e regras negativas.

## Baixa prioridade

- [ ] **Versionamento visível:** expor `__APP_VERSION__` no rodapé via `define` do Vite.
- [ ] **Dependabot/Renovate:** atualização semanal de dependências raiz/client.
- [ ] **UX:** skeletons, paginação/ordenação no mural e painel CAEX, persistência de filtros.
- [ ] **Observabilidade:** log estruturado no backend e rastreabilidade de notificações/e-mails simulados.
- [ ] **Acessibilidade extra:** link "Pular para conteúdo", landmark labels mais descritivos, revisão de contraste com ferramenta automatizada.
- [ ] **Encoding:** normalizar arquivos para UTF-8 e eliminar mojibake.

## Definição de pronto (DoD) sugerida

- [ ] Critério de aceite do fluxo coberto por teste.
- [ ] Sem regressão no smoke test da API.
- [ ] Sem violação das regras negativas.
- [ ] Sem erro de lint/format/build.
- [ ] Acessibilidade do componente alterado verificada por teclado + leitor de tela smoke.
- [ ] ADR atualizada quando houver decisão de domínio/segurança.
