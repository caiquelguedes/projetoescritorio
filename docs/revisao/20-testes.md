# 4.2 Testes de Software

## Diagnóstico

- **Situação atual:** existe apenas `scripts/smoke-test.js` (E2E de API em processo). Não há testes de componente, não há runner de teste no front, não há cobertura, não há CI.
- **Riscos não cobertos:** regressão na máquina de estados, vazamento de aba por perfil, quebra do fluxo de inscrição/relatório/certificado, acessibilidade básica, regras negativas.
- **Ponto positivo:** o smoke test atual já modela o fluxo real e serve como base para cenários de aceitação.

## Estratégia recomendada (pirâmide pragmática)

1. **Unitários puros (domínio)** — mais rápidos e estáveis. Prioridade máxima.
2. **Componentes/integração de UI** — React Testing Library + MSW para API.
3. **Contrato/API** — manter smoke test e evoluir para testes por rota com supertest (sem subir porta real).
4. **E2E leve (opcional)** — Playwright para 1-2 fluxos críticos após estabilizar base.

Ferramentas:
- **Vitest** (runner, compatível com Vite).
- **@testing-library/react + @testing-library/user-event + jest-dom**.
- **MSW** para mock de rede no cliente.
- **Supertest** para rotas Express (backend).

## Prioridade dos testes

| Prioridade | Alvo | Tipo | Justificativa |
|---:|---|---|---|
| 1 | Máquina de estados da inscrição/projeto | unit | regra de negócio central; evita transição ilegal |
| 2 | Abas/rotas por perfil | componente/roteamento | impede vazamento de função administrativa |
| 3 | Login (erro, sucesso, 401, persistência, aba inicial) | componente + API | porta de entrada e sessão |
| 4 | Fluxo de inscrição completo | integração UI/API | caminho de valor principal |
| 5 | Regras negativas | unit + componente + API | conformidade com o recorte do sistema |

## 4.2.1 Máquina de estados (exemplo)

```js
// client/src/domain/inscricaoState.test.js
import { describe, expect, it } from 'vitest';
import { podeTransicionar, transicionar, STATUS_INSCRICAO } from './inscricaoState';

describe('máquina de estados da inscrição', () => {
  it('permite em_contato -> em_andamento (CAEX libera contato)', () => {
    expect(podeTransicionar(STATUS_INSCRICAO.EM_CONTATO, STATUS_INSCRICAO.EM_ANDAMENTO)).toBe(true);
  });

  it('bloqueia em_contato -> concluida (não pode pular etapas)', () => {
    expect(podeTransicionar(STATUS_INSCRICAO.EM_CONTATO, STATUS_INSCRICAO.CONCLUIDA)).toBe(false);
  });

  it('permite relatorio_enviado -> concluida (emissão de certificado)', () => {
    expect(podeTransicionar('relatorio_enviado', STATUS_INSCRICAO.CONCLUIDA)).toBe(true);
  });

  it('não permite sair de concluida', () => {
    expect(podeTransicionar(STATUS_INSCRICAO.CONCLUIDA, STATUS_INSCRICAO.EM_ANDAMENTO)).toBe(false);
  });

  it('registra histórico ao transicionar', () => {
    const atual = { id: 'ins-1', status: STATUS_INSCRICAO.EM_CONTATO, historico: [] };
    const nova = transicionar(atual, STATUS_INSCRICAO.EM_ANDAMENTO, { em: '2026-05-18T10:00:00Z' });
    expect(nova.status).toBe(STATUS_INSCRICAO.EM_ANDAMENTO);
    expect(nova.historico).toEqual([
      { de: STATUS_INSCRICAO.EM_CONTATO, para: STATUS_INSCRICAO.EM_ANDAMENTO, em: '2026-05-18T10:00:00Z' },
    ]);
  });

  it('rejeita transição inválida com erro explícito', () => {
    const atual = { id: 'ins-1', status: STATUS_INSCRICAO.CONCLUIDA, historico: [] };
    expect(() => transicionar(atual, STATUS_INSCRICAO.EM_ANDAMENTO)).toThrow(/Transição inválida/);
  });
});
```

## 4.2.2 Abas por perfil

```jsx
// client/src/App.test.jsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('./api', () => ({
  api: { usuariosDemo: vi.fn().mockResolvedValue([]) },
  definirToken: vi.fn(),
}));

function seedUsuario(perfil) {
  localStorage.setItem('edauro:usuario', JSON.stringify({ id: 'u1', nome: 'Ana', perfil }));
}

describe('navegação por perfil', () => {
  it('discente vê Mural e Minhas inscrições e não vê Novo projeto', async () => {
    seedUsuario('discente');
    render(<App />);
    expect(await screen.findByRole('tab', { name: /mural de projetos/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /minhas inscrições/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /novo projeto/i })).not.toBeInTheDocument();
  });

  it('caex vê as 4 abas de gestão', async () => {
    seedUsuario('caex');
    render(<App />);
    expect(await screen.findByRole('tab', { name: /solicitações/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /notificações/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /novo projeto/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /e-mails enviados/i })).toBeInTheDocument();
  });
});
```

## 4.2.3 Login

Casos mínimos:
- credencial vazia não dispara submit.
- submit com falha mostra mensagem (`role="alert"`).
- sucesso persiste token/usuário e leva para aba inicial do perfil.
- 401 em requisição autenticada limpa sessão e volta ao login.
- lista de usuários demo não aparece quando API retorna vazio (produção).

```jsx
it('mostra erro acessível quando login falha', async () => {
  server.use(http.post('/api/auth/login', () => HttpResponse.json({ erro: 'Credencial inválida.' }, { status: 401 })));
  render(<App />);
  await user.type(screen.getByLabelText(/matrícula/i), '000');
  await user.click(screen.getByRole('button', { name: /entrar/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/credencial inválida/i);
});
```

## 4.2.4 Fluxo de inscrição completo (integração)

Cenário (MSW):
1. discente abre mural e vê projeto.
2. clica "Tenho interesse" → confirma.
3. UI mostra toast de sucesso e remove projeto do mural / atualiza inscrições.
4. em "Minhas inscrições", status aparece como "em contato".
5. após atualização para contato liberado, exibe contato da coordenação.
6. discente envia relatório (>= 20 chars) → status/feedback.
7. após certificação, exibe código e botão "Ver certificado".

```jsx
it('não deixa enviar relatório curto', async () => {
  render(<MinhasInscricoes ... />);
  await user.type(await screen.findByLabelText(/relatório final/i), 'curto');
  await user.click(screen.getByRole('button', { name: /enviar relatório/i }));
  expect(avisar).toHaveBeenCalledWith(expect.stringMatching(/20 caracteres/i), 'erro');
});
```

## 4.2.5 Regras negativas (obrigatório)

```js
describe('regras negativas do recorte', () => {
  it('não expõe ação de lançar horas no histórico', async () => {
    seedUsuario('caex');
    render(<App />);
    expect(screen.queryByRole('button', { name: /lançar horas|cadastrar horas|histórico acadêmico/i })).toBeNull();
  });

  it('não expõe ação de transação de bolsa/pagamento', async () => {
    seedUsuario('administrador');
    render(<App />);
    expect(screen.queryByText(/bolsa|pagamento|transferência bancária/i)).toBeNull();
  });

  it('backend rejeita campos proibidos em payload', async () => {
    const res = await request(app).post('/api/projetos').send({ titulo: 'x', horas: 10 });
    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(/não permitido/i);
  });
});
```

> **Nota:** os testes negativos de UI são "guarda-corpo" contra regressão; a garantia real é de domínio/backend + revisão.

## Setup sugerido

### Dependências (client)
```bash
npm i -D vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event msw
```

### Scripts (client/package.json)
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "typecheck": "tsc --noEmit"
  }
}
```

### Scripts (raiz / monorepo simples)
```json
{
  "scripts": {
    "dev": "node --watch app.js",
    "start": "node app.js",
    "test": "node scripts/smoke-test.js",
    "test:api": "vitest run --config vitest.api.config.mjs",
    "test:client": "npm --prefix client run test",
    "test:all": "npm run test:api && npm run test:client",
    "lint": "npm --prefix client run lint",
    "format:check": "npm --prefix client run format:check",
    "typecheck": "npm --prefix client run typecheck",
    "build": "npm --prefix client run build",
    "ci": "npm run lint && npm run format:check && npm run test:all && npm run build"
  }
}
```

### Configuração Vitest (client)
```js
// client/vitest.config.js
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
    coverage: { reporter: ['text', 'html'], include: ['src/**/*.{js,jsx,ts,tsx}'] },
  },
});
```

```js
// client/src/test/setup.js
import '@testing-library/jest-dom/vitest';
```

## Critérios de aceite mínimos

- Domínio: 100% de cobertura nas transições de estado.
- UI: casos críticos por perfil passando.
- Regressão: smoke test de API mantido no CI.
- Nenhum teste introduz fluxo de horas/bolsa/alteração acadêmica.
