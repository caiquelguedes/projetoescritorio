// Teste rápido de ponta a ponta. Requer a API rodando em http://localhost:3001.
const BASE = process.env.API_URL ?? 'http://localhost:3001/api'
const { STATUS_INSCRICAO } = require('../src/constants')

async function tentativaRequisicao(caminho, { metodo = 'GET', token, corpo } = {}) {
  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  return { status: resposta.status, dados: await resposta.json() }
}

async function requisitar(caminho, opcoes = {}) {
  const { status, dados } = await tentativaRequisicao(caminho, opcoes)
  if (status >= 400) throw new Error(`${opcoes.metodo ?? 'GET'} ${caminho}: ${dados.erro}`)
  return dados
}

const SENHA_DEMO = 'senha123'
const CPF_ANA = '111.444.777-35'
const CPF_JOAO = '123.456.789-09'
const CPF_CAEX = '32165498791'
const CPF_ADMIN = '654.321.987-46'
const CPF_CARLOS = '987.654.321-00'

async function login(cpf, senha = SENHA_DEMO) {
  const dados = await requisitar('/auth/login', { metodo: 'POST', corpo: { cpf, senha } })
  return dados.token
}

function tentativaLogin(corpo) {
  return tentativaRequisicao('/auth/login', { metodo: 'POST', corpo })
}

function conferir(condicao, mensagem) {
  if (!condicao) throw new Error(`Falha: ${mensagem}`)
  console.log(`ok - ${mensagem}`)
}

async function main() {
  const saude = await requisitar('/health')
  conferir(saude.ok === true, 'API responde')

  const pessoas = await requisitar('/auth/usuarios')
  const camposPorPerfil = {
    discente: ['matricula'],
    docente: ['siape', 'departamento'],
    servidor: ['siape', 'setor'],
    caex: ['setor'],
    administrador: ['setor'],
  }
  conferir(
    Object.entries(camposPorPerfil).every(([perfil, campos]) =>
      pessoas.some(
        (pessoa) =>
          pessoa.perfil === perfil &&
          campos.every((campo) => typeof pessoa[campo] === 'string' && pessoa[campo]) &&
          !('senha' in pessoa),
      ),
    ),
    'usuarios expoem campos especificos por perfil sem senha',
  )

  const ana = await login(CPF_ANA)
  const joao = await login(CPF_JOAO)
  const caex = await login(CPF_CAEX)
  const admin = await login(CPF_ADMIN)
  const carlos = await login(CPF_CARLOS)

  const loginSemSenha = await tentativaLogin({ cpf: CPF_ANA })
  conferir(loginSemSenha.status === 400, 'login sem senha é rejeitado')

  const loginSenhaErrada = await tentativaLogin({ cpf: CPF_ANA, senha: 'errada' })
  conferir(loginSenhaErrada.status === 401, 'senha errada é rejeitada')

  const loginCpfDesconhecido = await tentativaLogin({ cpf: '00000000000', senha: SENHA_DEMO })
  conferir(loginCpfDesconhecido.status === 401, 'CPF desconhecido é rejeitado')

  const loginResposta = await requisitar('/auth/login', {
    metodo: 'POST',
    corpo: { cpf: CPF_ANA, senha: SENHA_DEMO },
  })
  conferir(
    !JSON.stringify(loginResposta.usuario).includes('senha'),
    'resposta de login não expõe a senha',
  )

  const muralAntes = await requisitar('/projetos', { token: ana })
  conferir(muralAntes.length === 4, 'mural começa com 4 projetos')

  const inscricao = await requisitar('/projetos/prj-1/interesse', {
    metodo: 'POST',
    token: ana,
  })
  conferir(
    inscricao.status === STATUS_INSCRICAO.EM_CONTATO,
    'interesse gera status inicial de contato',
  )

  const muralDepois = await requisitar('/projetos', { token: ana })
  conferir(muralDepois.length === 3, 'projeto solicitado sai do mural')

  const solicitacoes = await requisitar('/caex/inscricoes', { token: caex })
  conferir(solicitacoes.length === 1, 'CAEX recebe a solicitação')

  const notificacoes = await requisitar('/caex/notificacoes', { token: caex })
  conferir(notificacoes.length >= 2, 'CAEX e coordenação são notificados')

  const emailsAntes = await requisitar('/caex/emails', { token: caex })
  conferir(emailsAntes.length === 2, 'e-mails de confirmação são registrados')

  const liberada = await requisitar(`/caex/inscricoes/${inscricao.id}/liberar-contato`, {
    metodo: 'PATCH',
    token: caex,
  })
  conferir(liberada.contatoLiberado === true, 'CAEX libera o contato da coordenação')
  conferir(
    liberada.contatoCoordenador?.email === 'carlos.rocha@ufjf.br',
    'contato do coordenador é liberado',
  )

  const demandas = await requisitar('/inscricoes', { token: carlos })
  conferir(demandas.length === 1, 'coordenação vê a demanda')

  const aguardando = await requisitar(`/inscricoes/${inscricao.id}/retorno`, {
    metodo: 'PATCH',
    token: carlos,
  })
  conferir(aguardando.status === 'aguardando retorno', 'coordenação marca retorno')

  const relatorio = await requisitar(`/inscricoes/${inscricao.id}/relatorio`, {
    metodo: 'POST',
    token: ana,
    corpo: {
      texto: 'Participei dos plantões de dúvidas e produzi material de estudo.',
      arquivo: { nome: 'relatorio-final.pdf', tamanho: 12345, tipo: 'application/pdf' },
    },
  })
  conferir(
    relatorio.relatorio.arquivo?.nome === 'relatorio-final.pdf',
    'discente envia relatório final com metadados de anexo',
  )

  const resultado = await requisitar(`/caex/inscricoes/${inscricao.id}/certificar`, {
    metodo: 'PATCH',
    token: caex,
  })
  conferir(
    resultado.inscricao.status === STATUS_INSCRICAO.CONCLUIDA &&
      Boolean(resultado.certificado.codigo),
    'CAEX emite certificado',
  )

  const verificado = await requisitar(
    `/inscricoes/certificados/${resultado.certificado.codigo}`,
  )
  conferir(verificado.discente.nome === 'Ana Beatriz Lima', 'certificado é verificável')

  const recusadaAna = await requisitar('/projetos/prj-2/interesse', {
    metodo: 'POST',
    token: ana,
  })
  const negadaAdmin = await requisitar(`/caex/inscricoes/${recusadaAna.id}/negar`, {
    metodo: 'PATCH',
    token: admin,
  })
  conferir(
    negadaAdmin.status === STATUS_INSCRICAO.NEGADO,
    'administrador nega solicitação em em_contato',
  )

  const filtroNegadas = await requisitar('/caex/inscricoes?status=negado', { token: caex })
  conferir(
    filtroNegadas.some((item) => item.id === recusadaAna.id),
    'solicitação negada aparece no filtro negado',
  )

  const relatorioNegada = await tentativaRequisicao(
    `/inscricoes/${recusadaAna.id}/relatorio`,
    {
      metodo: 'POST',
      token: ana,
      corpo: { texto: 'Relatório que não deveria ser aceito após a negativa.' },
    },
  )
  conferir(relatorioNegada.status === 409, 'relatório é bloqueado após negativa')

  const recusadaJoao = await requisitar('/projetos/prj-3/interesse', {
    metodo: 'POST',
    token: joao,
  })
  const negadaCaex = await requisitar(`/caex/inscricoes/${recusadaJoao.id}/negar`, {
    metodo: 'PATCH',
    token: caex,
  })
  conferir(
    negadaCaex.status === STATUS_INSCRICAO.NEGADO,
    'CAEX nega solicitação em em_contato',
  )
  const negarNovamente = await tentativaRequisicao(
    `/caex/inscricoes/${recusadaJoao.id}/negar`,
    { metodo: 'PATCH', token: admin },
  )
  conferir(negarNovamente.status === 409, 'negar inscrição já negada é rejeitado')
  const certificarNegada = await tentativaRequisicao(
    `/caex/inscricoes/${recusadaJoao.id}/certificar`,
    { metodo: 'PATCH', token: caex },
  )
  conferir(certificarNegada.status === 409, 'certificar inscrição negada é rejeitado')

  console.log('\nFluxo concluído com sucesso.')
}

main().catch((erro) => {
  console.error(erro)
  process.exitCode = 1
})
