const db = require('../Database/db')

const AgregarAlCarrito = (req, res) => {
    const { UsuarioNombre, ProductoCodigo, Cantidad } = req.body
    if (!UsuarioNombre || !ProductoCodigo) return res.status(400).json({ Error: 'Datos incompletos' })

    // Verificar stock disponible del producto
    const cantToAdd = Cantidad ? Number(Cantidad) : 1
    db.get(`SELECT Cantidad FROM Productos WHERE Codigo=?`, [ProductoCodigo], (pErr, prod) => {
        if (pErr) return res.status(500).json({ Error: 'Error al leer producto' })
        if (!prod) return res.status(404).json({ Error: 'Producto no encontrado' })
        const stock = prod.Cantidad

        // Ver si ya existe el item en carrito
        const q = `SELECT * FROM Carrito WHERE UsuarioNombre=? AND ProductoCodigo=?`
        db.get(q, [UsuarioNombre, ProductoCodigo], (err, row) => {
            if (err) return res.status(500).json({ Error: 'Error en servidor' })
            const current = row ? row.Cantidad : 0
            if (current + cantToAdd > stock) return res.status(400).json({ Error: 'Stock insuficiente' })

            if (row) {
                const nuevaCantidad = current + cantToAdd
                db.run(`UPDATE Carrito SET Cantidad=? WHERE ID=?`, [nuevaCantidad, row.ID], (e) => {
                    if (e) return res.status(500).json({ Error: 'No se pudo actualizar el carrito' })
                    return res.json({ Mensaje: 'Carrito actualizado' })
                })
            } else {
                db.run(`INSERT INTO Carrito(UsuarioNombre,ProductoCodigo,Cantidad) VALUES(?,?,?)`, [UsuarioNombre, ProductoCodigo, cantToAdd], function (e) {
                    if (e) return res.status(500).json({ Error: 'No se pudo agregar al carrito' })
                    return res.json({ Mensaje: 'Agregado al carrito', ID: this.lastID })
                })
            }
        })
    })
}

// Actualizar cantidad en carrito por delta (positivo o negativo). Si queda <=0, eliminar.
const ActualizarCantidad = (req, res) => {
    const { ID, delta } = req.body
    if (!ID || typeof delta === 'undefined') return res.status(400).json({ Error: 'ID y delta requeridos' })

    db.get(`SELECT * FROM Carrito WHERE ID=?`, [ID], (err, row) => {
        if (err) return res.status(500).json({ Error: 'Error en servidor' })
        if (!row) return res.status(404).json({ Error: 'Item no encontrado' })

        const newQty = row.Cantidad + Number(delta)
        if (newQty <= 0) {
            // eliminar
            db.run(`DELETE FROM Carrito WHERE ID=?`, [ID], function (dErr) {
                if (dErr) return res.status(500).json({ Error: 'No se pudo eliminar' })
                return res.json({ Mensaje: 'Item eliminado' })
            })
            return
        }

        // Verificar stock del producto
        db.get(`SELECT Cantidad FROM Productos WHERE Codigo=?`, [row.ProductoCodigo], (pErr, prod) => {
            if (pErr) return res.status(500).json({ Error: 'Error al leer producto' })
            if (!prod) return res.status(404).json({ Error: 'Producto no encontrado' })
            if (newQty > prod.Cantidad) return res.status(400).json({ Error: 'Stock insuficiente' })

            db.run(`UPDATE Carrito SET Cantidad=? WHERE ID=?`, [newQty, ID], function (uErr) {
                if (uErr) return res.status(500).json({ Error: 'No se pudo actualizar cantidad' })
                return res.json({ Mensaje: 'Cantidad actualizada', Cantidad: newQty })
            })
        })
    })
}

const ObtenerCarrito = (req, res) => {
    const usuario = req.params.usuario
    if (!usuario) return res.status(400).json({ Error: 'Usuario requerido' })
    const q = `SELECT c.ID, c.UsuarioNombre, c.ProductoCodigo, c.Cantidad, p.Nombre, p.Precio, p.Imagen, p.Cantidad AS Stock FROM Carrito c LEFT JOIN Productos p ON c.ProductoCodigo = p.Codigo WHERE c.UsuarioNombre=?`
    db.all(q, [usuario], (err, rows) => {
        if (err) return res.status(500).json({ Error: 'Error en servidor' })
        return res.json(rows)
    })
}

const EliminarDelCarrito = (req, res) => {
    const id = req.params.id
    if (!id) return res.status(400).json({ Error: 'ID requerido' })
    db.run(`DELETE FROM Carrito WHERE ID=?`, [id], function (err) {
        if (err) return res.status(500).json({ Error: 'Error al eliminar' })
        return res.json({ Mensaje: 'Eliminado' })
    })
}

// Comprar: valida que usuario no sea admin y que haya stock, descuenta stock y limpia carrito del usuario
const Comprar = (req, res) => {
    const usuario = req.params.usuario
    if (!usuario) return res.status(400).json({ Error: 'Usuario requerido' })

    // Verificar que usuario no sea admin
    db.get(`SELECT is_admin FROM Usuarios WHERE Nombre=?`, [usuario], (e, user) => {
        if (e) return res.status(500).json({ Error: 'Error en servidor' })
        if (!user) return res.status(404).json({ Error: 'Usuario no encontrado' })
        if (user.is_admin === 1) return res.status(403).json({ Error: 'Admins no pueden comprar' })

        // Obtener items del carrito
        db.all(`SELECT * FROM Carrito WHERE UsuarioNombre=?`, [usuario], (err, items) => {
            if (err) return res.status(500).json({ Error: 'Error al leer carrito' })
            if (!items || !items.length) return res.status(400).json({ Error: 'Carrito vacío' })

            // Revisar stock y aplicar
            const errores = []
            const acciones = []
            items.forEach(item => {
                acciones.push(new Promise((resolve, reject) => {
                    db.get(`SELECT Cantidad FROM Productos WHERE Codigo=?`, [item.ProductoCodigo], (e2, prod) => {
                        if (e2) return reject('Error al leer producto')
                        if (!prod) return reject('Producto no encontrado')
                        if (prod.Cantidad < item.Cantidad) return reject(`Stock insuficiente para ${item.ProductoCodigo}`)
                        // descontar
                        db.run(`UPDATE Productos SET Cantidad = Cantidad - ? WHERE Codigo=?`, [item.Cantidad, item.ProductoCodigo], (uErr) => {
                            if (uErr) return reject('Error al descontar stock')
                            resolve()
                        })
                    })
                }))
            })

            Promise.allSettled(acciones).then(results => {
                const rejects = results.filter(r => r.status === 'rejected')
                if (rejects.length) return res.status(400).json({ Error: 'Error en compra', detalles: rejects.map(r => r.reason) })
                // Si todo OK, limpiar carrito
                db.run(`DELETE FROM Carrito WHERE UsuarioNombre=?`, [usuario], (delErr) => {
                    if (delErr) return res.status(500).json({ Error: 'Compra realizada pero no se pudo limpiar carrito' })
                    return res.json({ Mensaje: 'Compra realizada correctamente' })
                })
            })
        })
    })
}

// (exports moved to end of file)
// Compra rápida de un solo producto (no requiere estar en carrito)
const ComprarProducto = (req, res) => {
    const { UsuarioNombre, ProductoCodigo, Cantidad } = req.body
    if (!UsuarioNombre || !ProductoCodigo) return res.status(400).json({ Error: 'Datos incompletos' })
    const cantidad = Cantidad ? Number(Cantidad) : 1

    db.get(`SELECT is_admin FROM Usuarios WHERE Nombre=?`, [UsuarioNombre], (e, user) => {
        if (e) return res.status(500).json({ Error: 'Error en servidor' })
        if (!user) return res.status(404).json({ Error: 'Usuario no encontrado' })
        if (user.is_admin === 1) return res.status(403).json({ Error: 'Admins no pueden comprar' })

        db.get(`SELECT Cantidad FROM Productos WHERE Codigo=?`, [ProductoCodigo], (err, prod) => {
            if (err) return res.status(500).json({ Error: 'Error al leer producto' })
            if (!prod) return res.status(404).json({ Error: 'Producto no encontrado' })
            if (prod.Cantidad < cantidad) return res.status(400).json({ Error: 'Stock insuficiente' })

            db.run(`UPDATE Productos SET Cantidad = Cantidad - ? WHERE Codigo=?`, [cantidad, ProductoCodigo], (uErr) => {
                if (uErr) return res.status(500).json({ Error: 'Error al descontar stock' })
                return res.json({ Mensaje: 'Compra realizada correctamente' })
            })
        })
    })
}

// Exports
module.exports = { AgregarAlCarrito, ObtenerCarrito, EliminarDelCarrito, Comprar, ComprarProducto, ActualizarCantidad }
