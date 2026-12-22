import { useCallback, useEffect } from 'react'

export default function Modal({ titulo, onFechar, children, rodape, bloqueado = false }) {
  const tentarFechar = useCallback(() => {
    if (!bloqueado) onFechar()
  }, [bloqueado, onFechar])

  useEffect(() => {
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
    }
  }, [])

  useEffect(() => {
    function aoTeclar(evento) {
      if (evento.key === 'Escape') tentarFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [tentarFechar])

  return (
    <div
      className="modal-overlay"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) tentarFechar()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal__topo">
          <h2>{titulo}</h2>
          <button
            type="button"
            className="botao-icone"
            onClick={tentarFechar}
            disabled={bloqueado}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>
        <div className="modal__corpo">{children}</div>
        {rodape && <div className="modal__rodape">{rodape}</div>}
      </div>
    </div>
  )
}
