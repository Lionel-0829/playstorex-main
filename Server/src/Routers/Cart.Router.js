const express = require('express')
const router = express.Router()
const Cart = require('../Controller/Cart.Controller')

router.post('/AgregarAlCarrito', Cart.AgregarAlCarrito)
router.get('/ObtenerCarrito/:usuario', Cart.ObtenerCarrito)
router.delete('/EliminarDelCarrito/:id', Cart.EliminarDelCarrito)
router.post('/Comprar/:usuario', Cart.Comprar)
router.post('/ComprarProducto', Cart.ComprarProducto)
router.post('/ActualizarCantidad', Cart.ActualizarCantidad)

module.exports = router
