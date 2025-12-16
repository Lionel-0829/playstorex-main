import { useEffect, useState, useContext } from 'react'
import api from '../BackEnd/api'
import { AuthContext } from '../../Context/AuthContext'
import './VerProducto.css'
import { useToast } from '../../Context/ToastContext'

function Comments({ productCodigo }) {
  const { usuarioActual } = useContext(AuthContext)
  const { addToast } = useToast()
  const [comentarios, setComentarios] = useState([])
  const [texto, setTexto] = useState('')

  useEffect(() => {
    if (!productCodigo) return
    api.get(`/ObtenerComentarios/${productCodigo}`).then(res => setComentarios(res.data || [])).catch(err => console.error(err))
  }, [productCodigo])

  const enviar = async () => {
    if (!usuarioActual) return addToast('Debes iniciar sesión para comentar', 'error')
    if (!texto.trim()) return
    try {
      await api.post('/AgregarComentario', { ProductoCodigo: productCodigo, UsuarioNombre: usuarioActual, Comentario: texto })
      setTexto('')
      const res = await api.get(`/ObtenerComentarios/${productCodigo}`)
      setComentarios(res.data || [])
    } catch (e) { console.error(e); addToast('Error al enviar comentario', 'error') }
  }

  const avatarFor = (name) => {
    if (!name) return ''
    const parts = name.split(' ')
    const initials = parts.slice(0,2).map(p => p[0]?.toUpperCase() || '').join('')
    return initials
  }

  return (
    <div className="comments-section">
      <h4>Comentarios</h4>
      {usuarioActual ? (
        <div className="comment-form">
          <textarea value={texto} onChange={e => setTexto(e.target.value)} placeholder="Escribe tu comentario..." />
          <button onClick={enviar}>Enviar</button>
        </div>
      ) : <p>Inicia sesión para dejar un comentario.</p>}

      <div className="comment-list">
        {comentarios.length ? comentarios.map(c => (
          <div key={c.ID} className="comment-item">
            <div style={{display:'flex',gap:10,alignItems:'center'}}>
              <div className="comment-avatar">{avatarFor(c.UsuarioNombre)}</div>
              <div>
                <div className="comment-meta"><strong>{c.UsuarioNombre}</strong> <span className="date">{c.Fecha}</span></div>
                <div className="comment-body">{c.Comentario}</div>
              </div>
            </div>
          </div>
        )) : <p>No hay comentarios</p>}
      </div>
    </div>
  )
}

export default Comments
