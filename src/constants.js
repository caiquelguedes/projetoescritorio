const PERFIL = {
  DISCENTE: 'discente',
  DOCENTE: 'docente',
  SERVIDOR: 'servidor',
  CAEX: 'caex',
  ADMINISTRADOR: 'administrador',
}

const STATUS_PROJETO = {
  DISPONIVEL: 'Disponível',
  EM_ANDAMENTO: 'Em andamento',
  AGUARDANDO_RETORNO: 'Aguardando retorno',
  CONCLUIDO: 'Concluído',
}

const STATUS_INSCRICAO = {
  EM_CONTATO: 'em contato',
  EM_ANDAMENTO: 'em andamento',
  AGUARDANDO_RETORNO: 'aguardando retorno',
  NEGADO: 'negado',
  CONCLUIDA: 'concluída',
}

// Estados terminais sem certificado: encerram a inscrição sem etapas pendentes.
const STATUS_INSCRICAO_ENCERRADOS = [STATUS_INSCRICAO.NEGADO]

// Origens permitidas para a ação de negar uma solicitação.
const STATUS_NEGAVEIS = [
  STATUS_INSCRICAO.EM_CONTATO,
  STATUS_INSCRICAO.EM_ANDAMENTO,
  STATUS_INSCRICAO.AGUARDANDO_RETORNO,
]

const PERFIS_GESTORES = [PERFIL.CAEX, PERFIL.ADMINISTRADOR]
const PERFIS_COORDENADORES = [PERFIL.DOCENTE, PERFIL.SERVIDOR]

module.exports = {
  PERFIL,
  STATUS_PROJETO,
  STATUS_INSCRICAO,
  STATUS_INSCRICAO_ENCERRADOS,
  STATUS_NEGAVEIS,
  PERFIS_GESTORES,
  PERFIS_COORDENADORES,
}
