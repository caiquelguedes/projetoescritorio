// Contrato: `toast` é `{ mensagem: string, tipo: 'sucesso' | 'erro' } | null`,
// controlado por App via avisar(); `onFechar()` limpa o aviso (auto-fecha em 5s).
export default function Toast({ toast, onFechar }) {
  if (!toast) return null

  return (
    <div
      className={`toast toast--${toast.tipo}`}
      role="status"
      aria-live="polite"
    >
      <span>{toast.mensagem}</span>
      <button type="button" className="botao-icone" onClick={onFechar} aria-label="Fechar aviso">
        ×
      </button>
    </div>
  )
}
