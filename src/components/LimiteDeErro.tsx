import { Component, type ErrorInfo, type ReactNode } from 'react'
import { registrarErro } from '../lib/observabilidade'

// T10.3 — Error boundary da aplicação inteira.
//
// Sem isto, um erro de render em qualquer página desmonta a árvore toda e a
// pessoa fica com a tela branca — sem saber o que fazer e sem que ninguém da
// equipe fique sabendo. Com isto, ela vê uma mensagem com saída, e o erro
// vai para o log central (/admin/erros).
type Props = { children: ReactNode }
type Estado = { falhou: boolean }

export default class LimiteDeErro extends Component<Props, Estado> {
  state: Estado = { falhou: false }

  static getDerivedStateFromError(): Estado {
    return { falhou: true }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    registrarErro('render', erro, info.componentStack ?? undefined)
  }

  render() {
    if (!this.state.falhou) return this.props.children

    return (
      <div className="auth-page">
        <div className="signup-form" role="alert">
          <h1>Algo deu errado nesta tela</h1>
          <p className="auth-subtitulo">
            A equipe do Empregaê já foi avisada automaticamente. Tente recarregar — se continuar, volte para a
            página inicial.
          </p>
          <button type="button" onClick={() => window.location.reload()}>
            Recarregar
          </button>
          <a className="ghost-button button-like" href="/">
            Ir para o início
          </a>
        </div>
      </div>
    )
  }
}
