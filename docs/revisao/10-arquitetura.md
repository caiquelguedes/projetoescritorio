# 4.1 Arquitetura de Software

## Diagnóstico

### Pontos positivos
- **Separação cliente/servidor já existe** (`client/` + API Express) e o README documenta o fluxo.
- **Backend com camadas mínimas claras**: rotas (`src/routes/*`), middlewares de auth/autorização (`src/middlewares.js`), store isolado (`src/store.js`) — bom ponto de troca para BD real.
- **Constantes de domínio no backend** (`src/constants.js`) e checagens de perfil nas rotas.
- **Contrato HTTP centralizado no cliente** (`client/src/api.js`), evitando `fetch` espalhado.
- **Fluxo essencial implementado** (mural → interesse → contato → relatório → certificado) com smoke test de ponta a ponta (`scripts/smoke-test.js`).

### Débitos / riscos
- **Estado de servidor manual e frágil**: `App.jsx` usa `versao` + `onChange` para refetch global (`App.jsx` L53-64, 112-140). Isso causa recargas amplas, difícil cache, corrida e ausência de estados por recurso.
- **Roteamento inexistente**: aba é estado local (`useState`); não há URL endereçável, deep-link, refresh preservando contexto, nem histórico do navegador (`App.jsx` L41-51, 129-147).
- **`App.jsx` concentra orquestração demais** (sessão, bootstrap, toast, seleção de aba, mapeamento de telas). Hoje pequeno, mas já é o ponto de acoplamento.
- **Inconsistência de domínio (crítica)**:
  - Ata 1 cita "Disponível, em andamento, aguardando retorno, concluído" (projeto) e ata 2 cita "admitido, negado, dispensado".
  - Backend modela `STATUS_PROJETO` e `STATUS_INSCRICAO` separados (`src/constants.js`) — bom começo — mas o front mistura rótulos e estilos de projeto/inscrição (`StatusBadge.jsx`).
  - Não há módulo de transições válidas; rotas fazem checagens pontuais.
  - Regra "sistema não barra o aluno" está ok no fluxo de interesse, mas precisa estar explícita no domínio/testes.
- **Duplicação de configuração de perfil**: `ABAS` em `App.jsx`, `PERFIL_LABEL` em `client/src/constants.js`, classes `.avatar--*` e lógica implícita no backend. Fácil divergir.
- **Tipagem ausente**: JS puro no front/back; contratos de API e entidades sem validação estática.
- **Sessão insegura para produção**: token JWT-like próprio em `localStorage` (`api.js` L3-13) e sessão do usuário em `localStorage` (`App.jsx` L35-39, 83-99). Vulnerável a exfiltração por XSS; sem refresh/expiração tratada na UI.
- **`usuariosDemo` exposto sempre**: `GET /api/auth/usuarios` retorna credenciais demo sem gate por ambiente (`src/routes/auth.js` L7-9). `Login.jsx` depende disso.
- **Autorização no backend existe, mas há lacunas de UX/contrato**: 401/403 caem como erro genérico; cliente não limpa sessão em 401.
- **Efeitos sem cancelamento**: fetches em `useEffect` setam estado sem AbortController (`Mural.jsx`, `MinhasInscricoes.jsx`, `MeusProjetos.jsx`, `PainelCAEX.jsx`).
- **Duplicação de leitura de storage**: token lido no módulo `api.js` e usuário em `App.jsx` separadamente.
- **Chaves/encoding com mojibake** em textos/labels (ex.: `Login.jsx`, `Layout.jsx`) — indica problema de encoding no pipeline; afeta confiança e acessibilidade (leitores de tela).
- **Sem Error Boundary** (`main.jsx` só `StrictMode`).

## Recomendações (priorizadas)

### A1. Canonizar o domínio (máquina de estados) — ALTA
**Decisão proposta (a validar com stakeholders/atas):** separar **estado do projeto** (publicação) de **estado da candidatura/inscrição** (relação aluno-projeto). Isso resolve a inconsistência sem "espremer" conceitos diferentes.

| Entidade | Estados canônicos | Observação |
|---|---|---|
| Projeto | `rascunho` (opcional), `disponivel`, `em_andamento`, `aguardando_retorno`, `concluido`, `encerrado` | `encerrado` cobre negação/dispensa administrativa do projeto (ata 2) sem confundir com candidatura. |
| Inscrição | `em_contato`, `contato_liberado` (evento) / `em_andamento`, `aguardando_retorno`, `relatorio_enviado`, `concluida`, `recusada`, `dispensada` | `recusada`/`dispensada` atendem ata 2; `sistema não barra aluno` => recusa nunca é automática por requisito. |

> **Suposição:** a ata 2 ("admitido/negado/dispensado") refere-se à candidatura/inscrição; a ata 1 descreve o andamento do projeto. Registrar em ADR.

**Exemplo (módulo puro, testável) — `client/src/domain/inscricaoState.js` (ou compartilhado):**
```js
export const STATUS_INSCRICAO = Object.freeze({
  EM_CONTATO: 'em_contato',
  EM_ANDAMENTO: 'em_andamento',
  AGUARDANDO_RETORNO: 'aguardando_retorno',
  RELATORIO_ENVIADO: 'relatorio_enviado',
  CONCLUIDA: 'concluida',
  RECUSADA: 'recusada',
  DISPENSADA: 'dispensada',
});

const TRANSICOES = {
  em_contato: ['em_andamento', 'recusada', 'dispensada'],
  em_andamento: ['aguardando_retorno', 'relatorio_enviado', 'dispensada'],
  aguardando_retorno: ['em_andamento', 'relatorio_enviado', 'dispensada'],
  relatorio_enviado: ['concluida', 'aguardando_retorno'],
  concluida: [],
  recusada: [],
  dispensada: [],
};

export function podeTransicionar(de, para) {
  return (TRANSICOES[de] ?? []).includes(para);
}

export function transicionar(inscricao, para, metadados = {}) {
  if (!podeTransicionar(inscricao.status, para)) {
    throw new Error(`Transição inválida: ${inscricao.status} -> ${para}`);
  }
  return {
    ...inscricao,
    ...metadados,
    status: para,
    historico: [
      ...(inscricao.historico ?? []),
      { de: inscricao.status, para, em: metadados.em ?? new Date().toISOString() },
    ],
  };
}
```

**Aplicação no backend (antes/depois):**
```js
// ANTES (src/routes/caex.js) — checagem pontual
if (inscricao.status !== STATUS_INSCRICAO.EM_CONTATO) {
  return res.status(409).json({ erro: 'Esta inscrição já saiu da etapa inicial.' });
}
const atualizada = store.atualizarInscricao(inscricao.id, {
  contatoLiberado: true,
  status: STATUS_INSCRICAO.EM_ANDAMENTO,
  ...
});

// DEPOIS — domínio decide
const resultado = dominioInscricao.liberarContato(inscricao, {
  atorId: req.usuario.id,
  em: new Date().toISOString(),
});
if (!resultado.ok) return res.status(409).json({ erro: resultado.erro });
const atualizada = store.salvarInscricao(resultado.valor);
```

### A2. Centralizar configuração de perfis — ALTA
Criar um módulo único de autorização de navegação/capacidades.

```js
// client/src/domain/perfis.js
export const PERFIS = Object.freeze({
  DISCENTE: 'discente',
  DOCENTE: 'docente',
  SERVIDOR: 'servidor',
  CAEX: 'caex',
  ADMINISTRADOR: 'administrador',
});

export const PERFIL_CONFIG = {
  [PERFIS.DISCENTE]: {
    label: 'Discente',
    avatar: 'D',
    abas: [
      { id: 'mural', label: 'Mural de projetos' },
      { id: 'inscricoes', label: 'Minhas inscrições' },
    ],
  },
  [PERFIS.DOCENTE]: {
    label: 'Docente', avatar: 'P',
    abas: [{ id: 'meus-projetos', label: 'Meus projetos' }],
  },
  [PERFIS.SERVIDOR]: {
    label: 'Servidor', avatar: 'S',
    abas: [{ id: 'meus-projetos', label: 'Meus projetos' }],
  },
  [PERFIS.CAEX]: { label: 'CAEX', avatar: 'C', abas: ABAS_GESTAO },
  [PERFIS.ADMINISTRADOR]: { label: 'Administrador', avatar: 'A', abas: ABAS_GESTAO },
};

export const podeVerAba = (perfil, abaId) =>
  (PERFIL_CONFIG[perfil]?.abas ?? []).some((a) => a.id === abaId);
```
Uso: `App.jsx`, `Login.jsx`, `Layout.jsx` e guards de rota consomem a mesma fonte. Elimina `ABAS`, `PERFIL_LABEL`, `INICIAIS` dispersos.

### A3. Roteamento endereçável — MÉDIA
```jsx
// antes: estado local
const [aba, setAba] = useState(() => abaInicial(usuarioSalvo()?.perfil))

// depois: rota por perfil/área
// /login
// /mural
// /minhas-inscricoes
// /meus-projetos
// /caex/solicitacoes|notificacoes|novo-projeto|auditoria
```
```jsx
// App.jsx (esboço)
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

function RotaProtegida({ usuario, perfis, children }) {
  if (!usuario) return <Navigate to="/login" replace />;
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to={homeDoPerfil(usuario.perfil)} replace />;
  return children;
}
```
Benefícios: refresh preserva tela, links compartilháveis (internos), back/forward, métricas por rota, code-splitting por página.

### A4. Estado de servidor com TanStack Query — MÉDIA
Substitui `versao/onChange/refetch manual`.

```jsx
// antes (Mural.jsx)
useEffect(() => {
  let ativo = true
  api.projetos().then((dados) => { if (ativo) { setProjetos(dados); setErro('') } })...
  return () => { ativo = false }
}, [versao])

// depois
const { data: projetos = [], isLoading, error } = useQuery({
  queryKey: ['projetos', 'mural'],
  queryFn: api.projetos,
});

const interesse = useMutation({
  mutationFn: (id) => api.manifestarInteresse(id),
  onSuccess: () => {
    qc.invalidateQueries({ queryKey: ['projetos'] });
    qc.invalidateQueries({ queryKey: ['inscricoes'] });
    avisar('Interesse registrado! O CAEX foi notificado e acionou a coordenação.');
  },
});
```
Ganho: cache, dedupe, loading/error por query, invalidação precisa, retry configurável.

### A5. Sessão/autenticação segura — ALTA
- **Preferível (produção):** cookie `HttpOnly; Secure; SameSite=Lax` com CSRF token; frontend não lê token.
- **Intermediário (mantendo bearer):** manter token em memória + refresh por cookie HttpOnly; se precisar persistir, documentar risco de XSS e reforçar CSP.
- Tratar `401` globalmente (interceptor) limpando sessão e redirecionando para login.
- Não expor `usuariosDemo` fora de `NODE_ENV=development`.

```js
// api.js — tratamento de 401 (incremental)
if (resposta.status === 401) {
  definirToken(null);
  localStorage.removeItem('edauro:usuario');
  window.dispatchEvent(new CustomEvent('auth:expirada'));
  throw new Error('Sessão expirada. Entre novamente.');
}
```
```js
// src/routes/auth.js — gate demo
router.get('/usuarios', (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.json([]);
  return res.json(store.listarUsuarios());
});
```

### A6. Contratos e tipagem — MÉDIA
- Passo 1 (baixo risco): JSDoc + `// @ts-check` nos módulos de domínio e `api.js`.
- Passo 2: TypeScript no client (`tsconfig`, `vite` já suporta) e tipos compartilhados para DTOs.
- Validar payloads no backend com schema (Zod/Valibot) na borda HTTP.

```ts
export type Perfil = 'discente' | 'docente' | 'servidor' | 'caex' | 'administrador';
export type StatusInscricao =
  | 'em_contato' | 'em_andamento' | 'aguardando_retorno'
  | 'relatorio_enviado' | 'concluida' | 'recusada' | 'dispensada';

export interface InscricaoDTO {
  id: string;
  projetoId: string;
  discenteId: string;
  status: StatusInscricao;
  contatoLiberado: boolean;
  relatorio?: { texto: string; enviadoEm: string } | null;
  certificadoCodigo?: string | null;
}
```

### A7. Error Boundary e estados de UI previsíveis — MÉDIA
```jsx
// main.jsx
<ErrorBoundary fallback={<TelaErroGlobal />}>
  <App />
</ErrorBoundary>
```
- Padronizar `Carregando / Vazio / Erro / Sucesso` por lista.
- Evitar `alert` implícito; usar toast/inline com semântica.

### A8. Separação de responsabilidades do App — MÉDIA
Extrair:
- `AuthProvider` (sessão, login/logout, 401).
- `AppRoutes` (roteamento).
- `ToastProvider`.
- `Layout` permanece presentacional.

Isso remove lógica de storage/toast/bootstrap do `App.jsx`.

### A9. Backend: regras negativas como invariantes — ALTA
Mesmo sem endpoints hoje, tornar explícito no domínio e nos testes:
- nenhum DTO/handler aceita `horas`, `lancamentoHoras`, `transacaoBolsa`, `dadosAcademicos`.
- rotas de aluno/coordenação não alteram cadastro acadêmico (somente leitura de dados já integrados).

```js
// src/validacao.js (guarda)
const CAMPOS_PROIBIDOS = ['horas', 'historicoHoras', 'bolsa', 'pagamento', 'dadosAcademicos'];
export function rejeitarCamposProibidos(body) {
  const encontrado = CAMPOS_PROIBIDOS.find((c) => Object.hasOwn(body ?? {}, c));
  if (encontrado) return `Campo não permitido neste módulo: ${encontrado}`;
}
```
