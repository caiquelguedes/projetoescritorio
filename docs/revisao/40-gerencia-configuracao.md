# 4.4 Gerência de Configuração e Manutenção do Software

## Diagnóstico

- **Versionamento Git presente** (`.git/`) com histórico pequeno e mensagens pouco padronizadas (ex.: "ajusta início de programa. Feito em ia.").
- **Scripts mínimos**: raiz tem `start/dev/test` (`package.json`); client tem `dev/build/lint/preview` (`client/package.json`). Falta orquestração única de qualidade.
- **Sem CI** (`.github/workflows` inexistente).
- **Sem hooks de pre-commit/lint-staged/commitlint**.
- **Sem `.nvmrc`/`engines`** (risco de drift de Node).
- **Sem `.env.example`** (há uso de `VITE_API_URL` e `PORT`).
- **`.gitignore` existe no client**, mas precisa cobrir artefatos raiz/dist/env locais de forma consistente.
- **README existe**, mas está desatualizado em relação ao produto (menciona "Pesquisa" no texto; branding inconsistente) e não documenta regras negativas/arquitetura/perfis completos.
- **Sem ADRs**.
- **Duplicação CSS**: `.badge--cinza` e `.badge--neutro` idênticos (`App.css` L367-374); `.avatar--docente` e `.avatar--servidor` idênticos (`App.css` L1205-1209).
- **Tokens duplicados conceitualmente**: cores hardcoded em vários pontos (`#fff`, `#b8c6da`, `#cfe0f6`) fora de tokens.
- **CSS monolítico** (~1215 linhas) sem camadas/módulos; difícil escalar.
- **Inconsistências funcionais pequenas**:
  - `Login.jsx` envia com credencial vazia bloqueada no botão mas não no Enter em alguns casos? (há `if (credencial.trim())` — ok).
  - `App.jsx` lê `localStorage` duas vezes (token em `api.js`, usuário em `App.jsx`).
  - fallback de aba: `abaInicial` cai para `mural`, mas perfil docente/servidor não tem `mural`; `Layout` recebe abas corretas porém conteúdo inicial pode ficar desalinhado (o estado inicial usa `usuarioSalvo()?.perfil`, mas se perfil não tem mural deveria cair para primeira aba do perfil — isso já ocorre via `abaInicial`; porém o render condicional mostra `Mural` apenas quando `aba==='mural'` e não há fallback visual). Verificar.
  - `Toast` timer no `App.jsx` (acoplado) e não pausável.
  - sem proteção de duplo clique em algumas ações além de `disabled` local (ok em geral), mas login poderia usar `aria-busy`.
- **Encoding/mojibake** visível em vários arquivos versionados — precisa normalizar para UTF-8.

## Recomendações

### M1. Scripts de qualidade e CI — ALTA

**Raiz `package.json` (proposta):**
```json
{
  "engines": { "node": ">=20.11.0" },
  "scripts": {
    "dev": "node --watch app.js",
    "start": "node app.js",
    "test": "node --test",
    "test:smoke": "node scripts/smoke-test.js",
    "test:client": "npm --prefix client run test",
    "lint": "npm --prefix client run lint",
    "format:check": "npm --prefix client run format:check",
    "build": "npm --prefix client run build",
    "ci": "npm run lint && npm run format:check && npm run test && npm run test:client && npm run build"
  }
}
```

**`.github/workflows/ci.yml`:**
```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'npm'
          cache-dependency-path: |
            package-lock.json
            client/package-lock.json
      - run: npm ci
      - run: npm --prefix client ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm run test
      - run: npm run test:client
      - run: npm run build
```

### M2. Husky + lint-staged + commitlint — MÉDIA

```bash
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional
npx husky init
```

```json
// package.json
{
  "lint-staged": {
    "client/src/**/*.{js,jsx,ts,tsx,css,md}": ["prettier --check", "eslint --max-warnings=0"],
    "*.{json,md,yml}": ["prettier --check"]
  }
}
```

```js
// commitlint.config.cjs
module.exports = { extends: ['@commitlint/config-conventional'] };
```

```sh
# .husky/pre-commit
npx lint-staged
```

```sh
# .husky/commit-msg
npx --no -- commitlint --edit "$1"
```

### M3. `.nvmrc`, `.editorconfig`, `.env.example`, `.gitignore` — MÉDIA

**`.nvmrc`**
```text
20.11.1
```

**`.editorconfig`**
```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

**`.env.example` (raiz)**
```env
PORT=3001
NODE_ENV=development
```

**`client/.env.example`**
```env
VITE_API_URL=/api
```

**`.gitignore` (raiz, complementar):**
```gitignore
node_modules/
dist/
client/dist/
.env
.env.local
*.log
coverage/
.DS_Store
```

### M4. README técnico — MÉDIA

Estrutura mínima:
1. Visão do produto e recorte.
2. **Regras negativas** (não lança horas, não faz transação de bolsa, não altera dados acadêmicos).
3. Perfis e fluxos.
4. Arquitetura (client/server/store).
5. Setup local (Node, npm ci, comandos).
6. Variáveis de ambiente.
7. Scripts.
8. Testes.
9. Limitações conhecidas (dados em memória, auth demo, e-mail simulado).
10. Referências (documento/anexos).

### M5. ADRs — MÉDIA

Criar `docs/adr/`:
- `0001-maquina-de-estados-projeto-inscricao.md` — canoniza estados e transições.
- `0002-estrategia-de-sessao.md` — cookie HttpOnly vs token em storage; decisão e mitigação.
- `0003-integracao-siga-somente-leitura.md` — fronteira com dados acadêmicos.
- `0004-estrategia-de-testes.md` — Vitest/RTL/MSW/smoke.

Modelo curto:
```md
# ADR 0001 — Máquina de estados de projeto e inscrição
- Status: Aceita
- Data: 2026-05-18
## Contexto
As atas mencionam estados diferentes...
## Decisão
Separar Projeto e Inscrição...
## Consequências
- Positivas: ...
- Negativas: migração de dados/rotas...
```

### M6. Versionamento visível — BAIXA

```js
// client/vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
});
```

```jsx
<footer className="rodape">
  Escritório de Soluções Digitais · protótipo integrado aos dados institucionais (SIGA/UFJF) · v{__APP_VERSION__}
</footer>
```

### M7. Organização do CSS — MÉDIA

**Problemas concretos:**
- Monólito `App.css` (layout + componentes + páginas + responsivo).
- Tokens fora de `:root` (`#fff`, `#b8c6da`, etc.).
- Duplicações: `.badge--neutro` = `.badge--cinza`; `.avatar--servidor` = `.avatar--docente`.
- Breakpoints mágicos (`860px`, `560px`) sem documentação.

**Proposta incremental:**
```text
client/src/styles/
  tokens.css        /* :root, cores, espaçamento, radius, sombras */
  base.css          /* reset/elementos */
  layout.css        /* shell, header, abas, footer */
  components.css    /* botão, badge, modal, toast, avatar, form */
  pages/
    login.css
    mural.css
    inscricoes.css
    caex.css
```
Ou CSS Modules por componente (`Login.module.css`) se o time quiser escopo local.

**Correção de duplicação (antes/depois):**
```css
/* antes */
.badge--cinza { background: #eef1f5; color: #556174; }
.badge--neutro { background: #eef1f5; color: #556174; }

/* depois */
.badge--cinza,
.badge--neutro { background: var(--cinza-100); color: var(--cinza-700); }
```

```css
/* antes */
.avatar--docente { background: #0b4f6c; color: #fff; }
.avatar--servidor { background: #0b4f6c; color: #fff; }

/* depois */
.avatar--docente,
.avatar--servidor { background: var(--avatar-docente); color: #fff; }
/* ou unificar classe semântica .avatar--coordenacao */
```

### M8. Correções pontuais — ALTA/MÉDIA

**Grid seguro:**
```css
/* antes */
.grade-projetos { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
/* depois */
.grade-projetos { grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); }
```

**Leitura de storage única:**
```js
// api.js
const TOKEN_KEY = 'esd:token';
export function obterToken() { return localStorage.getItem(TOKEN_KEY); }
// remover cache em variável de módulo ou sincronizar explicitamente.
```

**Fallback de aba por perfil:**
```js
function abaInicial(perfil) {
  const abas = PERFIL_CONFIG[perfil]?.abas ?? PERFIL_CONFIG.discente.abas;
  return abas[0].id; // nunca cai em aba inexistente
}
```

**AbortController:**
```js
useEffect(() => {
  const ctrl = new AbortController();
  setCarregando(true);
  api.projetos({ signal: ctrl.signal })
    .then(setProjetos)
    .catch((e) => { if (e.name !== 'AbortError') setErro(e.message); })
    .finally(() => { if (!ctrl.signal.aborted) setCarregando(false); });
  return () => ctrl.abort();
}, [versao]);
```

**Proteção contra duplo clique no login:**
```jsx
<button className="botao botao--primario botao--largo" disabled={conectando || !credencial.trim()} aria-busy={conectando}>
  {conectando ? 'Entrando...' : 'Entrar'}
</button>
```

**Timer do toast no componente Toast:**
Mover `setTimeout` para `Toast`/hook `useToast`, com pausa em hover/foco (ver H3).

### M9. Dependabot — BAIXA

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule: { interval: weekly }
  - package-ecosystem: npm
    directory: "/client"
    schedule: { interval: weekly }
```

### M10. Qualidade de código/encoding — ALTA

- Normalizar todos os arquivos fonte para **UTF-8** (sem BOM inconsistente) e corrigir mojibake.
- Adicionar `prettier` e `format:check` no CI.
- Revisar ESLint para regras de hooks/a11y (`eslint-plugin-jsx-a11y`).

```bash
npm --prefix client i -D prettier eslint-plugin-jsx-a11y
```
