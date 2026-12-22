# Revisão técnica — Escritório de Soluções Digitais (protótipo)

## Escopo e método

- **Artefatos revisados (código real do repositório):** `client/src/App.jsx`, `App.css`, `index.css`, `main.jsx`, `api.js`, `constants.js`, `components/{Login,Layout,Mural,MinhasInscricoes,MeusProjetos,PainelCAEX,Modal,Toast,StatusBadge}.jsx`, `client/index.html`, `client/package.json`, `client/vite.config.js` (presente), API Node/Express (`app.js`, `src/{constants,store,middlewares,validacao}.js`, `src/routes/*`), `scripts/smoke-test.js`, `README.md`, `package.json`.
- **Artefatos citados no prompt mas avaliados pelo código real:** os componentes filhos existem no repo (não são apenas suposição). Onde uma recomendação depender de backend/contrato não visível em detalhe, a suposição está marcada.
- **Recorte respeitado:** mural, cadastro/manutenção de projetos, integração prevista com SIGA (somente leitura), controle de estado, relatório/anexação textual de comprovação, comunicação/contato mediado por CAEX. Fora do recorte: pagamento de bolsa, lançamento de horas no histórico, alteração de dados acadêmicos.

## Suposições explícitas

1. **Autenticação real será via SIGA/SSO/CPF**; o login por credencial e os `usuariosDemo` são apenas demonstração.
2. **Persistência atual é em memória** (`src/store.js`) — ponto único de troca já identificado; recomendações assumem migração futura para BD institucional.
3. **E-mail/certificado são simulados** (`registrarEmail`, `criarCertificado`); em produção haverá integração institucional.
4. **`client/vite.config.js` contém proxy `/api`** (confirmado pela estrutura/README); não foi alterado.
5. **Não há design system institucional formal** além dos tokens em `index.css`; sugestões visuais mantêm a identidade atual (navy/dourado).
6. **Anexação de relatório** hoje é texto (`textarea`); suporte a arquivo exigirá contrato de upload no backend (fora do código atual) — sugerido como evolução dentro do recorte de "anexação de relatório".
7. **"Bate-papo entre usuários autorizados"** está no recorte do documento, mas não há implementação no código fornecido; recomendações tratam apenas da base arquitetural/segurança para não violar o escopo.

## Resumo executivo

| Prioridade | Ação | Eixo | Impacto | Risco | Esforço |
|---|---|---:|---|---|---|
| Alta | Canonizar máquina de estados do projeto/inscrição (resolver inconsistência das atas) e validar transições no domínio | 4.1 | Alto | Baixo | M |
| Alta | Mover autorização/regra de negócio para backend (UI não é fronteira) e remover exposição de `usuariosDemo` em produção | 4.1 | Alto | Baixo | M |
| Alta | Corrigir acessibilidade de abas, modal, toast e formulários (WCAG 2.2) | 4.3 | Alto | Baixo | M |
| Alta | Adicionar testes da máquina de estados e fluxos críticos (Vitest + RTL + MSW) | 4.2 | Alto | Baixo | M |
| Alta | Tratar sessão/token com estratégia segura (cookie HttpOnly ou mitigação) e tratar 401 global | 4.1 | Alto | Médio | M |
| Média | Substituir `versao/onChange` por estado de servidor (TanStack Query) + invalidação | 4.1 | Médio | Baixo | M |
| Média | Introduzir roteamento endereçável por perfil/aba (React Router) | 4.1 | Médio | Baixo | M |
| Média | Centralizar configuração de perfis/status (PERFIS/ABAS/LABELS/classes) e eliminar duplicações | 4.1/4.4 | Médio | Baixo | P |
| Média | CI (lint, format:check, test, build), Husky/lint-staged, commitlint, .nvmrc, Dependabot | 4.4 | Médio | Baixo | P |
| Média | Adotar TypeScript no domínio/API (ou PropTypes + JSDoc como passo intermediário) | 4.1 | Médio | Médio | G |
| Média | Error Boundary + tratamento de carregamento/erro padronizado | 4.1 | Médio | Baixo | P |
| Média | Testes de regras negativas (sem ações de horas/bolsa/dados acadêmicos) | 4.2 | Médio | Baixo | P |
| Baixa | Organizar CSS (tokens, camadas, módulos/escopo) e remover duplicações | 4.4 | Baixo | Baixo | M |
| Baixa | Melhorias de UX secundárias (skeletons, paginação, ordenação, filtros persistidos) | 4.3 | Baixo | Baixo | M |
| Baixa | Observabilidade/versionamento visível (`__APP_VERSION__`) e ADRs operacionais | 4.4 | Baixo | Baixo | P |

## Leitura de risco

- **Maior risco atual de produto:** inconsistência de estados (atas x código x UI) pode gerar decisão errada do CAEX/aluno.
- **Maior risco técnico:** regras críticas apenas na UI + token em `localStorage` + ausência de testes automatizados.
- **Maior risco de acessibilidade:** modal sem gestão de foco/ESC, abas sem semântica ARIA de tabs, toast sem política de `aria-live` por severidade, alvos pequenos.

## Princípios de evolução (não big-bang)

1. Congelar vocabulário de domínio e transições antes de refatorar UI.
2. Adicionar testes de caracterização antes de mover estado/roteamento.
3. Migrar por fatias verticais (auth/sessão, mural, inscrições, CAEX).
4. Manter compatibilidade com o backend existente enquanto o contrato evolui.
