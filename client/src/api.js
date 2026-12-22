import { STATUS } from './constants.js'

// Borda HTTP do cliente. Toda chamada passa por `requisitar`, que anexa o
// Bearer quando há sessão, converte erros em Error(dados.erro) e normaliza o
// campo `status` (de projetos e inscrições) para o enum canônico de
// client/src/constants.js.
// Contrato com a API real (UFJF): sistema à parte do SIGA, que consulta dados
// acadêmicos do BD da UFJF em modo somente leitura (identificação por CPF,
// vínculo, curso/departamento). O backend deve devolver status em snake_case
// dentro dos conjuntos STATUS_PROJETO / STATUS_INSCRICAO; o mapa abaixo tolera
// variações de acento, maiúsculas/minúsculas e espaços dos rótulos do mock.
// Não existem operações de escrita acadêmica, lançamento de horas no histórico
// ou transações bancárias/folha de bolsa: o único artefato emitido é o
// certificado (GET /inscricoes/certificados/:codigo).
const BASE = import.meta.env.VITE_API_URL ?? '/api'

let token = localStorage.getItem('esd:token')

export function definirToken(novoToken) {
  token = novoToken
  if (novoToken) localStorage.setItem('esd:token', novoToken)
  else localStorage.removeItem('esd:token')
}

export function obterToken() {
  return token
}

// Rótulos legados do mock → códigos canônicos. Não altera regras de transição.
// Aceita acentos, caixa mista, espaços e hífens; `Concluído` (projeto) e
// `concluída` (inscrição) permanecem distintos para refletir os dois domínios.
const NORMALIZA_STATUS = {
  disponivel: STATUS.DISPONIVEL,
  em_contato: STATUS.EM_CONTATO,
  em_andamento: STATUS.EM_ANDAMENTO,
  aguardando_retorno: STATUS.AGUARDANDO_RETORNO,
  admitido: STATUS.ADMITIDO,
  negado: STATUS.NEGADO,
  dispensado: STATUS.DISPENSADO,
  concluida: STATUS.CONCLUIDA,
  concluido: STATUS.CONCLUIDO,
}

const chaveStatus = (valor) =>
  valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')

const normalizarStatus = (valor) => NORMALIZA_STATUS[chaveStatus(valor)] ?? valor

// Percorre objetos e listas recursivamente, normalizando apenas chaves `status`.
function normalizarPayload(dados) {
  if (Array.isArray(dados)) return dados.map(normalizarPayload)
  if (!dados || typeof dados !== 'object') return dados

  const resultado = {}
  for (const [chave, valor] of Object.entries(dados)) {
    if (chave === 'status' && typeof valor === 'string') {
      resultado[chave] = normalizarStatus(valor)
    } else {
      resultado[chave] = normalizarPayload(valor)
    }
  }
  return resultado
}

async function requisitar(caminho, { metodo = 'GET', corpo, autenticado = true } = {}) {
  const cabecalhos = { 'Content-Type': 'application/json' }
  if (autenticado && token) cabecalhos.Authorization = `Bearer ${token}`

  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers: cabecalhos,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })

  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) throw new Error(dados.erro ?? `Falha na requisição (${resposta.status}).`)
  return normalizarPayload(dados)
}

export const api = {
  health: () => requisitar('/health', { autenticado: false }),
  usuariosDemo: () => requisitar('/auth/usuarios', { autenticado: false }),
  login: (cpf, senha) =>
    requisitar('/auth/login', { metodo: 'POST', corpo: { cpf, senha }, autenticado: false }),

  projetos: () => requisitar('/projetos'),
  meusProjetos: () => requisitar('/projetos/meus'),
  criarProjeto: (dados) => requisitar('/projetos', { metodo: 'POST', corpo: dados }),
  manifestarInteresse: (id) => requisitar(`/projetos/${id}/interesse`, { metodo: 'POST' }),

  minhasInscricoes: () => requisitar('/inscricoes/minhas'),
  inscricoes: () => requisitar('/inscricoes'),
  enviarRelatorio: (id, texto, arquivo) =>
    requisitar(`/inscricoes/${id}/relatorio`, { metodo: 'POST', corpo: { texto, arquivo } }),
  marcarRetorno: (id) => requisitar(`/inscricoes/${id}/retorno`, { metodo: 'PATCH' }),
  verificarCertificado: (codigo) =>
    requisitar(`/inscricoes/certificados/${codigo}`, { autenticado: false }),

  inscricoesCAEX: () => requisitar('/caex/inscricoes'),
  projetosCAEX: () => requisitar('/caex/projetos'),
  notificacoes: () => requisitar('/caex/notificacoes'),
  marcarLida: (id) => requisitar(`/caex/notificacoes/${id}/lida`, { metodo: 'PATCH' }),
  emails: () => requisitar('/caex/emails'),
  liberarContato: (id) =>
    requisitar(`/caex/inscricoes/${id}/liberar-contato`, { metodo: 'PATCH' }),
  negarInscricao: (id) => requisitar(`/caex/inscricoes/${id}/negar`, { metodo: 'PATCH' }),
  certificar: (id) => requisitar(`/caex/inscricoes/${id}/certificar`, { metodo: 'PATCH' }),
}
