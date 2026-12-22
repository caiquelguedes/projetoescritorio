const BASE = import.meta.env.VITE_API_URL ?? '/api'

let token = localStorage.getItem('edauro:token')

export function definirToken(novoToken) {
  token = novoToken
  if (novoToken) localStorage.setItem('edauro:token', novoToken)
  else localStorage.removeItem('edauro:token')
}

export function obterToken() {
  return token
}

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
