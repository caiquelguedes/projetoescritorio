export const PERFIL_LABEL = {
  discente: 'Discente',
  docente: 'Docente',
  servidor: 'Servidor',
  caex: 'CAEX',
  administrador: 'Administrador',
}

// Vocabulário único de status de Projeto e de Inscrição (snake_case).
// Estado do Projeto: STATUS_PROJETO | Estado da Inscrição: STATUS_INSCRICAO.
// `negado` é produzido pela ação "Negar solicitação" do CAEX/administrador;
// `admitido` e `dispensado` são suportados na normalização, badges e filtros,
// mas ainda não são transições implementadas no mock.
export const STATUS = {
  DISPONIVEL: 'disponivel',
  EM_CONTATO: 'em_contato',
  EM_ANDAMENTO: 'em_andamento',
  AGUARDANDO_RETORNO: 'aguardando_retorno',
  ADMITIDO: 'admitido',
  NEGADO: 'negado',
  DISPENSADO: 'dispensado',
  CONCLUIDA: 'concluida',
  CONCLUIDO: 'concluido',
}

export const STATUS_PROJETO = [
  STATUS.DISPONIVEL,
  STATUS.EM_ANDAMENTO,
  STATUS.AGUARDANDO_RETORNO,
  STATUS.CONCLUIDO,
]

export const STATUS_INSCRICAO = [
  STATUS.EM_CONTATO,
  STATUS.EM_ANDAMENTO,
  STATUS.AGUARDANDO_RETORNO,
  STATUS.ADMITIDO,
  STATUS.NEGADO,
  STATUS.DISPENSADO,
  STATUS.CONCLUIDA,
]

export const STATUS_LABEL = {
  disponivel: 'Disponível',
  em_contato: 'Em contato',
  em_andamento: 'Em andamento',
  aguardando_retorno: 'Aguardando retorno',
  admitido: 'Admitido',
  negado: 'Negado',
  dispensado: 'Dispensado',
  concluida: 'Concluída',
  concluido: 'Concluído',
}

export const STATUS_COR = {
  disponivel: 'verde',
  em_contato: 'amarelo',
  em_andamento: 'azul',
  aguardando_retorno: 'laranja',
  admitido: 'verde',
  negado: 'vermelho',
  dispensado: 'cinza',
  concluida: 'verde',
  concluido: 'verde',
}

// Estados terminais sem certificado: encerram a inscrição sem etapas pendentes.
export const STATUS_INSCRICAO_ENCERRADOS = [STATUS.NEGADO, STATUS.DISPENSADO]

// Origens permitidas para a ação "Negar solicitação".
export const STATUS_NEGAVEIS = [
  STATUS.EM_CONTATO,
  STATUS.EM_ANDAMENTO,
  STATUS.AGUARDANDO_RETORNO,
]

export const PERFIL_CAMPOS = {
  discente: ['matricula'],
  docente: ['siape', 'departamento'],
  servidor: ['siape', 'setor'],
  caex: ['setor'],
  administrador: ['setor'],
}

export const PERFIL_CAMPO_LABEL = {
  matricula: 'Matrícula',
  siape: 'SIAPE',
  departamento: 'Departamento',
  setor: 'Setor',
}

export const isCoordenadorPotencial = (usuario) =>
  ['docente', 'servidor'].includes(usuario.perfil)
