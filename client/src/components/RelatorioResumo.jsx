// Exibe o texto do relatório final e, quando presente, os metadados do anexo.
export default function RelatorioResumo({ relatorio }) {
  return (
    <>
      <p>{relatorio.texto}</p>
      {relatorio.arquivo && (
        <p className="texto-suave">Anexo: {relatorio.arquivo.nome}</p>
      )}
    </>
  )
}
