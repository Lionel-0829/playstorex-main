import './Toasts.css'

function Toasts({ toasts, onClose }) {
  return (
    <div className="toasts-root">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type || 'info'}`}>
          <div className="toast-message">{t.message}</div>
          <button className="toast-close" onClick={() => onClose(t.id)}>✕</button>
        </div>
      ))}
    </div>
  )
}

export default Toasts
