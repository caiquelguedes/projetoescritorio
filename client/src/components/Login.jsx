import { useState } from 'react'
import { PERFIL_LABEL } from '../constants.js'

const INICIAIS = {
  discente: 'D',
  docente: 'P',
  servidor: 'S',
  caex: 'C',
  administrador: 'A',
}

const SENHA_DEMO = 'senha123'

function mascararCpf(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 11)
  if (digitos.length <= 3) return digitos
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`
  if (digitos.length <= 9) return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`
}

function cpfValido(valor) {
  const digitos = valor.replace(/\D/g, '')
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false
  for (const tamanho of [9, 10]) {
    let soma = 0
    for (let indice = 0; indice < tamanho; indice += 1) {
      soma += Number(digitos[indice]) * (tamanho + 1 - indice)
    }
    const resto = (soma * 10) % 11
    if ((resto === 10 ? 0 : resto) !== Number(digitos[tamanho])) return false
  }
  return true
}

export default function Login({ usuarios, onLogin, erro, onLimparErro, conectando }) {
  const [cpf, setCpf] = useState('')
  const [senha, setSenha] = useState('')

  function enviar(evento) {
    evento.preventDefault()
    if (cpfValido(cpf) && senha) onLogin(cpf.replace(/\D/g, ''), senha)
  }

  function preencher(usuario) {
    setCpf(mascararCpf(usuario.cpf))
    setSenha(SENHA_DEMO)
    onLimparErro()
  }

  return (
    <div className="login">
      <section className="login__apresentacao">
        <div className="marca marca--grande">
          <div className="marca__selo" aria-hidden="true">
            E
          </div>
          <div>
            <strong className="marca__nome">Escritório de Soluções Digitais</strong>
            <span className="marca__legenda">Projetos de extensão e pesquisa</span>
          </div>
        </div>

        <h1>
          Conectando <em>talentos</em> a projetos da UFJF
        </h1>
        <p>
          O mural reúne oportunidades liberadas pelo CAEX. Discentes manifestam interesse,
          a coordenação é acionada e todo o caminho — do primeiro contato ao certificado —
          fica registrado aqui.
        </p>

        <ul className="login__passos">
          <li>
            <span>01</span> Explore o mural e veja os requisitos mínimos
          </li>
          <li>
            <span>02</span> Manifeste interesse: o CAEX é notificado
          </li>
          <li>
            <span>03</span> Receba o contato da coordenação e participe
          </li>
          <li>
            <span>04</span> Envie o relatório final e receba o certificado
          </li>
        </ul>
      </section>

      <section className="login__cartao">
        <h2>Acessar o sistema</h2>
        <p className="texto-suave">Use seu CPF e senha.</p>

        <form onSubmit={enviar}>
          <label htmlFor="cpf">CPF</label>
          <input
            id="cpf"
            value={cpf}
            onChange={(evento) => {
              setCpf(mascararCpf(evento.target.value))
              onLimparErro()
            }}
            placeholder="000.000.000-00"
            inputMode="numeric"
            maxLength={14}
            autoComplete="username"
            disabled={conectando}
          />
          {cpf.length === 14 && !cpfValido(cpf) && (
            <p className="alerta alerta--erro">CPF inválido: confira os dígitos verificadores.</p>
          )}
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(evento) => {
              setSenha(evento.target.value)
              onLimparErro()
            }}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={conectando}
          />
          {erro && <p className="alerta alerta--erro">{erro}</p>}
          <button
            className="botao botao--primario botao--largo"
            disabled={conectando || !cpfValido(cpf) || !senha}
          >
            {conectando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="login__separador">
          <span>ou preencha como (demonstração)</span>
        </div>
        <p className="texto-suave">Senha de demonstração: {SENHA_DEMO}.</p>

        <div className="perfis-rapidos">
          {usuarios.map((usuario) => (
            <button
              key={usuario.id}
              type="button"
              className="perfil-rapido"
              onClick={() => preencher(usuario)}
              disabled={conectando}
              aria-label={`Preencher CPF e senha de ${usuario.nome}`}
            >
              <span className={`avatar avatar--${usuario.perfil}`}>
                {INICIAIS[usuario.perfil] ?? '?'}
              </span>
              <span className="perfil-rapido__texto">
                <strong>{usuario.nome}</strong>
                <small>{PERFIL_LABEL[usuario.perfil] ?? usuario.perfil}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
