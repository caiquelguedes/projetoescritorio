// StatusBadge.jsx
import { STATUS_LABEL, STATUS_COR } from '../constants.js'

export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge--${STATUS_COR[status] ?? 'neutro'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}
