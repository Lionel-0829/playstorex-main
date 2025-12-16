const express = require('express')
const router = express.Router()
const Comment = require('../Controller/Comment.Controller')

router.post('/AgregarComentario', Comment.AgregarComentario)
router.get('/ObtenerComentarios/:codigo', Comment.ObtenerComentarios)

module.exports = router
