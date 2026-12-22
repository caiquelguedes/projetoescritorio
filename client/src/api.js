// Borda HTTP do cliente. Toda chamada passa por `requisitar`, que anexa o
// Bearer quando há sessão, converte erros em Error(dados.erro) e normaliza o
// campo `status` para o enum canônico de client/src/constants.js.
// Contrato com a API real (UFJF): o backend deve devolver status em snake_case
// (disponivel | em_contato | em_andamento | aguardando_retorno | concluida);
// o mapa abaixo existe para tolerar os rótulos legados do mock em memória.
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
const NORMALIZA_STATUS = {
  'Disponível': 'disponivel',
  'disponivel': 'disponivel',
  'Em contato': 'em_contato',
  'em contato': 'em_contato',
  'Em andamento': 'em_andamento',
  'em andamento': 'em_andamento',
  'Aguardando retorno': 'aguardando_retorno',
  'aguardando retorno': 'aguardando_retorno',
  'Concluído': 'concluida',
  'concluída': 'concluida',
  'concluida': 'concluida',
}

const normalizarStatus = (valor) => NORMALIZA_STATUS[valor] ?? valor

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
  enviarRelatorio: (id, texto) =>
    requisitar(`/inscricoes/${id}/relatorio`, { metodo: 'POST', corpo: { texto } }),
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
  certificar: (id) => requisitar(`/caex/inscricoes/${id}/certificar`, { metodo: 'PATCH' }),
}
