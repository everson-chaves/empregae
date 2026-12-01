import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { sair, useSessao } from '../lib/auth'
import LimiteDeErro from './LimiteDeErro'

// Casca comum a todas as páginas. Usa as classes do CSS legado (`topbar`,
// `brand`, `nav-actions`), que foi preservado integralmente — o visual do
// protótipo continua valendo, só a marcação passou para React.
//
// A troca "Entrar" ⇄ "Sair" é o único jeito de a T01.1 ser testável de ponta
// a ponta pela UI. Redirecionar rota protegida (quem não pode ver o quê) é
// da T01.3 — aqui é só exibição do estado de sessão.
export default function Layout() {
  const { sessao, carregando } = useSessao()
  const navegar = useNavigate()
  const local = useLocation()

  async function aoSair() {
    await sair()
    navegar('/')
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          <img
            className="brand-logo"
            src="/assets/logo-empregae.svg"
            alt="Empregaê"
            width={42}
            height={42}
          />
          <span>
            <strong className="brand-nome">empregaê</strong>
            <small>o classificado de serviços do bairro</small>
          </span>
        </Link>

        <nav className="nav-actions">
          <Link to="/conversas">Conversas</Link>
          <Link to="/meu-perfil">Meu perfil</Link>
          <Link to="/notificacoes">Notificações</Link>
          {!carregando &&
            (sessao ? (
              <button type="button" className="ghost-button" onClick={aoSair}>
                Sair
              </button>
            ) : (
              <Link to="/entrar">Entrar</Link>
            ))}
        </nav>
      </header>

      <main>
        {/* T10.3 — a chave pela rota faz o erro de uma página não "grudar":
            navegar para outra tela já remonta o limite limpo. */}
        <LimiteDeErro key={local.pathname}>
          <Outlet />
        </LimiteDeErro>
      </main>

      {/* T10.1 — termos, privacidade e o canal de exclusão ficam a um toque
          de qualquer tela, logado ou não. */}
      <footer className="rodape-legal">
        <Link to="/termos">Termos de uso</Link>
        <Link to="/privacidade">Privacidade</Link>
        <Link to="/meus-dados">Meus dados e exclusão de conta</Link>
      </footer>
    </>
  )
}
