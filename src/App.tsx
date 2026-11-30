import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RotaProtegida from './components/RotaProtegida'
import Busca from './pages/Busca'
import PerfilProfissional from './pages/PerfilProfissional'
import MeuPerfil from './pages/MeuPerfil'
import Entrar from './pages/Entrar'
import Cadastrar from './pages/Cadastrar'
import EsqueciSenha from './pages/EsqueciSenha'
import RedefinirSenha from './pages/RedefinirSenha'
import Onboarding from './pages/Onboarding'
import Conversas from './pages/Conversas'
import Conversa from './pages/Conversa'
import Contratacoes from './pages/Contratacoes'
import Verificacao from './pages/Verificacao'
import EscopoVerificacao from './pages/EscopoVerificacao'
import Notificacoes from './pages/Notificacoes'
import DesinscreverEmail from './pages/DesinscreverEmail'
import Admin from './pages/Admin'
import NaoEncontrada from './pages/NaoEncontrada'
import Diagnostico from './pages/Diagnostico'
import Termos from './pages/Termos'
import Privacidade from './pages/Privacidade'
import MeusDados from './pages/MeusDados'

// As rotas espelham os módulos do spec, um arquivo por área. A divisão foi
// desenhada para que as quatro trilhas não disputem os mesmos arquivos:
// cada dev mexe nas páginas da sua epic e encosta aqui só para registrar rota.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Busca />} />

        {/* E01 — Dev A */}
        <Route path="entrar" element={<Entrar />} />
        <Route path="cadastrar" element={<Cadastrar />} />
        {/* T01.4 — sem RotaProtegida: quem chega aqui ainda não está
            logado no sentido normal. RedefinirSenha valida o link de
            recuperação sozinha (useRecuperacaoDeSenha). */}
        <Route path="esqueci-senha" element={<EsqueciSenha />} />
        <Route path="redefinir-senha" element={<RedefinirSenha />} />
        {/* T01.6 — protegida "de propósito": precisa de sessão para saber
            de quem é o perfil que está sendo completado. */}
        <Route
          path="onboarding"
          element={
            <RotaProtegida>
              <Onboarding />
            </RotaProtegida>
          }
        />

        {/* E02 — Dev B. Perfil público, sem login; "meu perfil" exige sessão (T01.3). */}
        <Route path="profissional/:id" element={<PerfilProfissional />} />
        <Route
          path="meu-perfil"
          element={
            <RotaProtegida>
              <MeuPerfil />
            </RotaProtegida>
          }
        />

        {/* E04 — Dev C. Conversa é sempre entre duas pessoas logadas (T01.3). */}
        <Route
          path="conversas"
          element={
            <RotaProtegida>
              <Conversas />
            </RotaProtegida>
          }
        />
        <Route
          path="conversas/:id"
          element={
            <RotaProtegida>
              <Conversa />
            </RotaProtegida>
          }
        />

        {/* E05 — Dev D (T01.3: exige sessão) */}
        <Route
          path="contratacoes"
          element={
            <RotaProtegida>
              <Contratacoes />
            </RotaProtegida>
          }
        />

        {/* E07 — Dev A (T01.3: exige sessão) */}
        <Route
          path="verificacao"
          element={
            <RotaProtegida>
              <Verificacao />
            </RotaProtegida>
          }
        />
        {/* T07.4 — pública de propósito: quem decide contratar precisa ler
            isto sem precisar logar. */}
        <Route path="verificacao/escopo" element={<EscopoVerificacao />} />

        {/* E08 — Dev C (T01.3: exige sessão) */}
        <Route
          path="notificacoes"
          element={
            <RotaProtegida>
              <Notificacoes />
            </RotaProtegida>
          }
        />
        {/* T08.4 — pública de propósito: link de descadastro no rodapé do
            e-mail não pode exigir sessão. */}
        <Route path="notificacoes/desinscrever" element={<DesinscreverEmail />} />

        {/* E09 — Dev D. T01.3 só garante sessão; restringir a admin de fato é da T09.1. */}
        <Route
          path="admin/*"
          element={
            <RotaProtegida>
              <Admin />
            </RotaProtegida>
          }
        />

        {/* E10 — T10.1. Termos e privacidade são públicos: precisam ser
            lidos ANTES do cadastro. "Meus dados" exige sessão (o pedido de
            exclusão é da própria conta). */}
        <Route path="termos" element={<Termos />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route
          path="meus-dados"
          element={
            <RotaProtegida>
              <MeusDados />
            </RotaProtegida>
          }
        />

        {/* E00 — ferramenta de desenvolvimento, fora do build de producao */}
        {import.meta.env.DEV && <Route path="diagnostico" element={<Diagnostico />} />}

        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
