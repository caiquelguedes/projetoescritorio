import { useEffect, useState } from 'react'
import { api } from '../api'
import { STATUS, STATUS_INSCRICAO_ENCERRADOS, STATUS_LABEL } from '../constants.js'
import Modal from './Modal.jsx'
import RelatorioResumo from './RelatorioResumo.jsx'
import StatusBadge from './StatusBadge.jsx'

function linhaDoTempo(inscricao) {
  if (STATUS_INSCRICAO_ENCERRADOS.includes(inscricao.status)) {
    return [
      { titulo: 'Interesse manifestado', feita: true },
      { titulo: `Encerrada: ${STATUS_LABEL[inscricao.status]}`, feita: true, encerramento: true },
    ]
  }

  const etapas = [
    { titulo: 'Interesse manifestado', feita: true },
    { titulo: 'Contato liberado pelo CAEX', feita: inscricao.contatoLiberado },
    {
      titulo: 'Projeto em andamento',
      feita: [
        STATUS.EM_ANDAMENTO,
        STATUS.AGUARDANDO_RETORNO,
        STATUS.ADMITIDO,
        STATUS.CONCLUIDA,
      ].includes(inscricao.status),
    },
    { titulo: 'Relatório enviado', feita: Boolean(inscricao.relatorio) },
    { titulo: 'Certificado emitido', feita: Boolean(inscricao.certificadoCodigo) },
  ]
  return etapas
}

export default function MinhasInscricoes({ versao, onChange, avisar }) {
  const [inscricoes, setInscricoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [textos, setTextos] = useState({})
  const [arquivos, setArquivos] = useState({})
  const [enviando, setEnviando] = useState(null)
  const [certificado, setCertificado] = useState(null)

  useEffect(() => {
    let ativo = true
    api.minhasInscricoes()
      .then((dados) => {
        if (ativo) {
          setInscricoes(dados)
          setErro('')
        }
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [versao])

  async function enviarRelatorio(inscricao) {
    const texto = (textos[inscricao.id] ?? '').trim()
    if (texto.length < 20) {
      avisar('Escreva ao menos 20 caracteres no relatório.', 'erro')
      return
    }
    setEnviando(inscricao.id)
    try {
      await api.enviarRelatorio(inscricao.id, texto, arquivos[inscricao.id])
      avisar('Relatório enviado! O CAEX foi notificado para emitir o certificado.')
      setTextos((anterior) => ({ ...anterior, [inscricao.id]: '' }))
      setArquivos((anterior) => ({ ...anterior, [inscricao.id]: undefined }))
      onChange()
    } catch (falha) {
      avisar(falha.message, 'erro')
    } finally {
      setEnviando(null)
    }
  }

  async function verCertificado(codigo) {
    try {
      setCertificado(await api.verificarCertificado(codigo))
    } catch (falha) {
      avisar(falha.message, 'erro')
    }
  }

  return (
    <section>
      <div className="cabecalho-secao">
        <div>
          <p className="olho">Acompanhamento</p>
          <h1>Minhas inscrições</h1>
          <p className="texto-suave">
            Acompanhe cada etapa, envie seu relatório final e consulte seu certificado.
          </p>
        </div>
      </div>

      {erro && <p className="alerta alerta--erro">{erro}</p>}

      {carregando ? (
        <p className="estado-vazio">Carregando inscrições...</p>
      ) : inscricoes.length === 0 ? (
        <div className="estado-vazio">
          <strong>Você ainda não manifestou interesse.</strong>
          <span>Vá ao mural e escolha um projeto para começar.</span>
        </div>
      ) : (
        <div className="lista-inscricoes">
          {inscricoes.map((inscricao) => (
            <article className="cartao-inscricao" key={inscricao.id}>
              <div className="cartao-inscricao__topo">
                <div>
                  <p className="olho">{inscricao.projeto?.modalidade}</p>
                  <h3>{inscricao.projeto?.titulo}</h3>
                </div>
                <StatusBadge status={inscricao.status} />
              </div>

              <ol
                className={`timeline ${
                  STATUS_INSCRICAO_ENCERRADOS.includes(inscricao.status)
                    ? 'timeline--encerrada'
                    : ''
                }`}
              >
                {linhaDoTempo(inscricao).map((etapa) => (
                  <li
                    key={etapa.titulo}
                    className={`${etapa.feita ? 'timeline__feita' : ''} ${
                      etapa.encerramento ? 'timeline__encerramento' : ''
                    }`}
                  >
                    <span className="timeline__marca" aria-hidden="true">
                      {etapa.feita ? (etapa.encerramento ? '×' : '✓') : ''}
                    </span>
                    {etapa.titulo}
                  </li>
                ))}
              </ol>

              {inscricao.status === STATUS.NEGADO && (
                <p className="alerta alerta--erro">
                  Sua solicitação foi negada pelo CAEX. A inscrição foi encerrada: não há etapas
                  pendentes nem envio de relatório.
                </p>
              )}
              {inscricao.status === STATUS.DISPENSADO && (
                <p className="alerta alerta--info">
                  Situação da inscrição: {STATUS_LABEL.dispensado}. Não há etapas pendentes.
                </p>
              )}

              {inscricao.contatoCoordenador &&
                !STATUS_INSCRICAO_ENCERRADOS.includes(inscricao.status) && (
                  <div className="caixa-destaque">
                    <strong>Contato da coordenação liberado</strong>
                    <span>{inscricao.contatoCoordenador.nome}</span>
                    <a href={`mailto:${inscricao.contatoCoordenador.email}`}>
                      {inscricao.contatoCoordenador.email}
                    </a>
                  </div>
                )}

              {!STATUS_INSCRICAO_ENCERRADOS.includes(inscricao.status) &&
                (inscricao.status === STATUS.CONCLUIDA && inscricao.certificadoCodigo ? (
                <div className="caixa-certificado">
                  <div>
                    <strong>Certificado emitido</strong>
                    <span>Código: {inscricao.certificadoCodigo}</span>
                  </div>
                  <button
                    type="button"
                    className="botao botao--secundario"
                    onClick={() => verCertificado(inscricao.certificadoCodigo)}
                  >
                    Ver certificado
                  </button>
                </div>
              ) : !inscricao.relatorio && inscricao.contatoLiberado ? (
                <div className="form-relatorio">
                  <label htmlFor={`relatorio-${inscricao.id}`}>Relatório final</label>
                  <p className="texto-suave">
                    Descreva as atividades realizadas e os resultados obtidos no projeto.
                  </p>
                  <textarea
                    id={`relatorio-${inscricao.id}`}
                    rows={5}
                    value={textos[inscricao.id] ?? ''}
                    onChange={(evento) =>
                      setTextos((anterior) => ({
                        ...anterior,
                        [inscricao.id]: evento.target.value,
                      }))
                    }
                    placeholder="Ex.: Participei das atividades de..."
                  />
                  <label htmlFor={`anexo-${inscricao.id}`}>Anexar arquivo (opcional)</label>
                  <input
                    id={`anexo-${inscricao.id}`}
                    type="file"
                    onChange={(evento) => {
                      const arquivo = evento.target.files?.[0]
                      setArquivos((anterior) => ({
                        ...anterior,
                        [inscricao.id]: arquivo
                          ? { nome: arquivo.name, tamanho: arquivo.size, tipo: arquivo.type }
                          : undefined,
                      }))
                      evento.target.value = ''
                    }}
                  />
                  {arquivos[inscricao.id] && (
                    <small className="texto-suave">
                      Anexo selecionado: {arquivos[inscricao.id].nome}
                    </small>
                  )}
                  <small className="texto-suave">
                    No protótipo apenas os metadados do arquivo são registrados.
                  </small>
                  <button
                    type="button"
                    className="botao botao--primario"
                    onClick={() => enviarRelatorio(inscricao)}
                    disabled={enviando === inscricao.id}
                  >
                    {enviando === inscricao.id ? 'Enviando...' : 'Enviar relatório'}
                  </button>
                </div>
              ) : inscricao.relatorio ? (
                <div className="caixa-destaque">
                  <strong>Relatório enviado</strong>
                  <RelatorioResumo relatorio={inscricao.relatorio} />
                </div>
              ) : (
                <p className="texto-suave">
                  Aguardando o CAEX liberar o contato da coordenação.
                </p>
              ))}
            </article>
          ))}
        </div>
      )}

      {certificado && (
        <Modal
          titulo="Certificado — Escritório de Soluções Digitais para apoio a Projetos de Extensão"
          onFechar={() => setCertificado(null)}
        >
          <div className="certificado">
            <p className="olho">Certificamos que</p>
            <h3>{certificado.discente?.nome}</h3>
            <p>
              participou do projeto <strong>{certificado.projeto?.titulo}</strong> (
              {certificado.projeto?.area}), tendo cumprido as atividades e entregado o
              relatório final.
            </p>
            <div className="certificado__codigo">
              Código de verificação: <strong>{certificado.codigo}</strong>
              <br />
              Emitido em {new Date(certificado.emitidoEm).toLocaleDateString('pt-BR')}
            </div>
            <p className="texto-suave">
              Este é o único artefato emitido pelo sistema: não há lançamento de horas no
              histórico acadêmico nem de bolsa.
            </p>
          </div>
        </Modal>
      )}
    </section>
  )
}
