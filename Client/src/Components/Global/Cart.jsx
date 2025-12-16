import { useEffect, useState, useContext } from 'react'
import api from '../BackEnd/api'
import { AuthContext } from '../../Context/AuthContext'
import './VerProducto.css'
import { useToast } from '../../Context/ToastContext'

function Cart() {
  const { usuarioActual } = useContext(AuthContext)
  const { addToast } = useToast()
  const [items, setItems] = useState([])

  const cargar = () => {
    if (!usuarioActual) return
    api.get(`/ObtenerCarrito/${usuarioActual}`).then(res => setItems(res.data || [])).catch(err => console.error(err))
  }

  useEffect(() => { cargar() }, [usuarioActual])

  const eliminar = (id) => {
    api.delete(`/EliminarDelCarrito/${id}`).then(()=> { cargar(); addToast('Eliminado del carrito','success') }).catch(e=>{console.error(e); addToast('Error al eliminar','error')})
  }

  const cambiarCantidad = (id, delta) => {
    api.post('/ActualizarCantidad', { ID: id, delta }).then(res => { cargar(); addToast(res.data.Mensaje || 'Cantidad actualizada','success') }).catch(e => { console.error(e); addToast(e.response?.data?.Error || 'Error al actualizar cantidad','error') })
  }

  const comprar = () => {
    if (!usuarioActual) return addToast('Inicia sesión', 'error')
    api.post(`/Comprar/${usuarioActual}`).then(res => { addToast(res.data.Mensaje || 'Compra realizada','success'); cargar() }).catch(e => { console.error(e); addToast(e.response?.data?.Error || 'Error al comprar','error') })
  }

  if (!usuarioActual) return <div className="cart-container"><p>Inicia sesión para ver tu carrito.</p></div>

  return (
    <div className="cart-container">
      <h2>Tu Carrito</h2>
      {items.length ? (
        <div>
          <div className="cart-list">
            {items.map(i => (
              <div key={i.ID} className="cart-item">
                {i.Imagen && <img src={i.Imagen} alt={i.Nombre} />}
                <div className="cart-item-info">
                  <strong>{i.Nombre}</strong>
                  <p style={{marginTop:6, color:'#6b6f82', fontWeight:700}}>Precio: <span style={{color:'#111'}}>${i.Precio}</span></p>
                  <div className="cart-qty">
                    <button className="qty-btn" onClick={() => cambiarCantidad(i.ID, -1)} disabled={i.Cantidad <= 1}>-</button>
                    <div className="qty-number">{i.Cantidad}</div>
                    <button className="qty-btn" onClick={() => cambiarCantidad(i.ID, 1)} disabled={i.Cantidad >= (i.Stock || 0)}>+</button>
                  </div>
                  <div style={{marginTop:10, display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <span style={{color:'#9aa0b2'}}>Stock: {i.Stock}</span>
                    <button className="btn-delete" onClick={() => eliminar(i.ID)}>Eliminar</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{marginTop:18, display:'flex', justifyContent:'flex-end'}}>
            <button className="btn-buy" onClick={comprar}>Comprar todo</button>
          </div>
        </div>
      ) : <p>Tu carrito está vacío</p>}
    </div>
  )
}

export default Cart
