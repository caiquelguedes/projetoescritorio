const express = require('express')

const store = require('../store')
const { autenticar } = require('../middlewares')
const { textoObrigatorio } = require('../validacao')

const router = express.Router()

// Endpoint de demonstração: liste os perfis para testar a interface.
router.get('/usuarios', (req, res) => {
  res.json(store.listarUsuarios())
})

router.post('/login', (req, res) => {
  const cpf = textoObrigatorio(req.body?.cpf, 'CPF').replace(/\D/g, '')
  const senha = textoObrigatorio(req.body?.senha, 'senha')

  if (cpf.length !== 11) {
    return res.status(400).json({ erro: 'O CPF deve conter 11 dígitos.' })
  }

  const usuario = store.verificarCredenciais(cpf, senha)

  if (!usuario) {
    return res.status(401).json({ erro: 'CPF ou senha inválidos.' })
  }

  return res.json({ token: usuario.id, usuario })
})

router.get('/eu', autenticar, (req, res) => {
  res.json(req.usuario)
})

module.exports = router
