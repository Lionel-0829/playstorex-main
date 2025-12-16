const db = require('../Database/db')

const AgregarComentario = (req, res) => {
    const { ProductoCodigo, UsuarioNombre, Comentario } = req.body
    if (!ProductoCodigo || !UsuarioNombre || !Comentario) return res.status(400).json({ Error: 'Datos incompletos' })
    db.run(`INSERT INTO Comentarios(ProductoCodigo, UsuarioNombre, Comentario) VALUES(?,?,?)`, [ProductoCodigo, UsuarioNombre, Comentario], function (err) {
        if (err) return res.status(500).json({ Error: 'No se pudo guardar comentario' })
        return res.json({ Mensaje: 'Comentario agregado', ID: this.lastID })
    })
}

const ObtenerComentarios = (req, res) => {
    const codigo = req.params.codigo
    if (!codigo) return res.status(400).json({ Error: 'Codigo de producto requerido' })
    db.all(`SELECT ID, ProductoCodigo, UsuarioNombre, Comentario, Fecha FROM Comentarios WHERE ProductoCodigo=? ORDER BY Fecha DESC`, [codigo], (err, rows) => {
        if (err) return res.status(500).json({ Error: 'Error en servidor' })
        return res.json(rows)
    })
}

module.exports = { AgregarComentario, ObtenerComentarios }
