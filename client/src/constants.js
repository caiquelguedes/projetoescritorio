export const PERFIL_LABEL = {
  discente: 'Discente',
  docente: 'Docente',
  servidor: 'Servidor',
  caex: 'CAEX',
  administrador: 'Administrador',
}

export const STATUS = {
  DISPONIVEL: 'disponivel',
  EM_CONTATO: 'em_contato',
  EM_ANDAMENTO: 'em_andamento',
  AGUARDANDO_RETORNO: 'aguardando_retorno',
  CONCLUIDA: 'concluida',
}

export const STATUS_LABEL = {
  disponivel: 'Disponível',
  em_contato: 'Em contato',
  em_andamento: 'Em andamento',
  aguardando_retorno: 'Aguardando retorno',
  concluida: 'Concluída',
}

export const STATUS_COR = {
  disponivel: 'verde',
  em_contato: 'amarelo',
  em_andamento: 'azul',
  aguardando_retorno: 'laranja',
  concluida: 'verde',
}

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
