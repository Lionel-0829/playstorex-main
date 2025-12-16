import { useState, useEffect, useContext } from 'react'
import api from '../BackEnd/api'
import { AuthContext } from '../../Context/AuthContext'
import { useToast } from '../../Context/ToastContext'
import Modal from '../Modal'
import './VerProducto.css'
import Footer from './Footer'
import Comments from './Comments'

function VerProducto() {
  const [productos, setProductos] = useState([])
  const [loading, setLoading] = useState(true)
  const { isAdmin, usuarioActual } = useContext(AuthContext)
  const { addToast } = useToast()
  const [mostrarModal, setMostrarModal] = useState(false)
  const [productoEditando, setProductoEditando] = useState(null)
  const [mostrarModalView, setMostrarModalView] = useState(false)
  const [productoSeleccionado, setProductoSeleccionado] = useState(null)
  const [datosEdicion, setDatosEdicion] = useState({ Nombre: '', Precio: '', Cantidad: '', Descripcion: '', Categoria: '', Imagen: '' })

  useEffect(() => {
    api.get('/ObtenerProductos').then(res => {
      setProductos(res.data || [])
      setLoading(false)
    }).catch(err => { console.error(err); setLoading(false) })
  }, [])

  const handleEditar = (p) => {
    setProductoEditando(p)
    setDatosEdicion({ Nombre: p.Nombre, Precio: p.Precio, Cantidad: p.Cantidad, Descripcion: p.Descripcion || '', Categoria: p.Categoria || '', Imagen: p.Imagen || '' })
    setMostrarModal(true)
  }

  const handleImagenChangeEdit = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const img = new Image()
        img.src = event.target.result
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          const maxWidth = 800
          const maxHeight = 600
          let width = img.width
          let height = img.height
          if (width > height) {
            if (width > maxWidth) { height *= maxWidth / width; width = maxWidth }
          } else {
            if (height > maxHeight) { width *= maxHeight / height; height = maxHeight }
          }
          canvas.width = width
          canvas.height = height
          ctx.drawImage(img, 0, 0, width, height)
          const compressedImage = canvas.toDataURL('image/jpeg', 0.75)
          setDatosEdicion(prev => ({ ...prev, Imagen: compressedImage }))
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleGuardarEdicion = async () => {
    try {
      await api.put(`/EditarProducto/${productoEditando.Codigo}`, datosEdicion)
      setProductos(productos.map(x => x.Codigo === productoEditando.Codigo ? { ...x, ...(datosEdicion.Imagen ? datosEdicion : { ...datosEdicion, Imagen: x.Imagen }) } : x))
      setMostrarModal(false)
      addToast('Producto actualizado', 'success')
    } catch (e) { console.error(e); alert('Error al guardar') }
  }

  if (loading) return <div className="contenedor"><p>Cargando productos...</p></div>

  return (
    <div className="contenedor">
      <h1>Catálogo de Productos</h1>
      <div className="productos">
        {productos.length ? productos.map(producto => (
          <div key={producto.Codigo} className="product-card" onClick={() => { setProductoSeleccionado(producto); setMostrarModalView(true) }}>
            <div style={{position:'relative'}}>
              {producto.Cantidad <= 0 && <div className="sold-overlay">Agotado</div>}
              {producto.Imagen && <img src={producto.Imagen} alt={producto.Nombre} className="product-image" />}
            </div>
              <div className="product-content">
              <h2>{producto.Nombre}</h2>
              <p className="price">${producto.Precio}</p>
              <p className="description">{producto.Descripcion}</p>
              <p className="category"><strong>Categoría:</strong> {producto.Categoria || 'N/A'}</p>
              <p className="quantity"><strong>Stock:</strong> {producto.Cantidad}</p>
              {!isAdmin && usuarioActual && (
                <div style={{marginTop:8}}>
                  <button className="btn-buy" onClick={async(e)=>{ e.stopPropagation(); try{ await api.post('/AgregarAlCarrito', { UsuarioNombre: usuarioActual, ProductoCodigo: producto.Codigo, Cantidad: 1 }); addToast('Agregado al carrito', 'success') }catch(e){ console.error(e); addToast('Error al agregar al carrito', 'error') } }}>Agregar al carrito</button>
                </div>
              )}
              {isAdmin && (
                <div className="admin-actions">
                  <button className="btn-edit" onClick={(e) => { e.stopPropagation(); handleEditar(producto) }}>Editar</button>
                  <button className="btn-delete" onClick={(e) => { e.stopPropagation(); if (confirm('Borrar?')) { api.delete(`/BorrarProducto/${producto.Codigo}`).then(()=> setProductos(productos.filter(p=>p.Codigo!==producto.Codigo))) } }}>Borrar</button>
                </div>
              )}
              {/* (Al tocar la carta se abre la modal con detalles y comentarios) */}
            </div>
          </div>
        )) : <p>No hay productos</p>}
      </div>
      
      {/* Modal de vista de producto (detalles, acciones y comentarios) */}
      <Modal isOpen={mostrarModalView} onClose={() => { setMostrarModalView(false); setProductoSeleccionado(null) }}>
        {productoSeleccionado ? (
          <div className="product-view-modal">
            {productoSeleccionado.Imagen && <img src={productoSeleccionado.Imagen} alt={productoSeleccionado.Nombre} />}
            <div className="product-view-info">
              <h2>{productoSeleccionado.Nombre}</h2>
              <p className="price">${productoSeleccionado.Precio}</p>
              <p>{productoSeleccionado.Descripcion}</p>
              <p><strong>Categoría:</strong> {productoSeleccionado.Categoria || 'N/A'}</p>
              <p><strong>Stock:</strong> {productoSeleccionado.Cantidad}</p>

            <div className="product-view-actions">
              {!isAdmin && usuarioActual && (
                <>
                  <button className="add" disabled={productoSeleccionado.Cantidad <= 0} onClick={async(e)=>{ e.stopPropagation(); try{ await api.post('/AgregarAlCarrito', { UsuarioNombre: usuarioActual, ProductoCodigo: productoSeleccionado.Codigo, Cantidad: 1 }); addToast('Agregado al carrito', 'success') }catch(err){ console.error(err); addToast('Error al agregar al carrito', 'error') } }}>{productoSeleccionado.Cantidad <= 0 ? 'Sin stock' : 'Agregar al carrito'}</button>
                  <button className="buy" disabled={productoSeleccionado.Cantidad <= 0} onClick={async(e)=>{ e.stopPropagation(); try{ const res = await api.post('/ComprarProducto', { UsuarioNombre: usuarioActual, ProductoCodigo: productoSeleccionado.Codigo, Cantidad: 1 }); addToast(res.data.Mensaje || 'Compra realizada', 'success'); setMostrarModalView(false); }catch(err){ console.error(err); addToast(err.response?.data?.Error || 'Error en compra', 'error') } }}>{productoSeleccionado.Cantidad <= 0 ? 'No disponible' : 'Comprar ahora'}</button>
                </>
              )}
            </div>
            {productoSeleccionado.Cantidad <= 0 && <div style={{color:'#c82333', fontWeight:700, marginTop:8}}>Producto agotado</div>}

            <hr />
            <Comments productCodigo={productoSeleccionado.Codigo} />
          </div>
          </div>
        ) : <p>Cargando...</p>}
      </Modal>
      <Modal isOpen={mostrarModal} onClose={() => setMostrarModal(false)}>
        <h2>Editar Producto</h2>
        <div style={{display:'flex', gap:12}}>
          <div style={{flex:'0 0 260px'}}>
            {datosEdicion.Imagen ? <img src={datosEdicion.Imagen} alt="preview" style={{width: '100%', borderRadius:8}} /> : <div style={{width:'100%',height:160,background:'#f4f4f4',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center'}}>Sin imagen</div>}
            <div style={{marginTop:8}}>
              <input type="file" accept="image/*" id="editImagen" style={{display:'none'}} onChange={handleImagenChangeEdit} />
              <label htmlFor="editImagen" style={{cursor:'pointer', color:'#433D8B'}}>Cambiar imagen</label>
            </div>
          </div>
          <div style={{flex:1}}>
            <label>Nombre</label>
            <input name="Nombre" value={datosEdicion.Nombre} onChange={e=>setDatosEdicion({...datosEdicion, [e.target.name]: e.target.value})} />
            <label>Precio</label>
            <input name="Precio" value={datosEdicion.Precio} onChange={e=>setDatosEdicion({...datosEdicion, [e.target.name]: e.target.value})} />
            <label>Cantidad</label>
            <input name="Cantidad" value={datosEdicion.Cantidad} onChange={e=>setDatosEdicion({...datosEdicion, [e.target.name]: e.target.value})} />
            <label>Descripción</label>
            <textarea name="Descripcion" value={datosEdicion.Descripcion} onChange={e=>setDatosEdicion({...datosEdicion, [e.target.name]: e.target.value})} />
            <div style={{display:'flex',gap:8,marginTop:8}}>
              <button className="btn-save" onClick={handleGuardarEdicion}>Guardar Cambios</button>
              <button className="btn-cancel" onClick={()=>setMostrarModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      </Modal>

      <Footer />
    </div>
  )
}

export default VerProducto
