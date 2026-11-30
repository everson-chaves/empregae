# Checklist de release do piloto

Referente à task **T10.4** da epic **E10 — Go-live do piloto** (#75).

Rodar **antes do merge `develop → main`** que coloca o piloto no ar, e de novo antes de cada release relevante. Os itens automáticos rodam no CI em todo PR; os manuais ficam registrados na tabela do fim, com data e nome.

---

## 1. Automático (CI — `.github/workflows/ci.yml`)

| Check | Comando local | O que garante |
|---|---|---|
| Lint, tipos, build | `npm run lint && npm run build` | Código compila e segue as regras |
| **Varredura de dado fixo** | `npm run release:varredura` | Nenhum UUID, e-mail, telefone, URL local, token, chave ou senha do seed esquecido em `src/` |
| Migrations do zero + seed 2× | `npm run db:reset` (2×) | Banco sobe do nada, seed é repetível |
| Nenhuma tabela sem RLS | (step do CI) | Tabela nova não nasce aberta para a anon key |
| **Auditoria de RLS ponta a ponta** | `docker exec -i supabase_db_empregae psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/rls_ponta_a_ponta.sql` | 38 regras: anon, cliente, profissional, intrusos e admin — telefone, localização, mensagens, contratações, log de erros e o fluxo completo de exclusão de conta |
| Tipos em dia | `npm run db:types` + `git diff` | `database.types.ts` descreve o banco real |

> ⚠️ **Lição do primeiro deploy (30/11/2026):** o Supabase local dá permissão automática em toda tabela nova; o hospedado **não**. Por isso o CI passava e o perfil público quebrava em produção (*permission denied for table categories*). A migration `20261130150000_grants_explicitos_data_api.sql` corrige e alinha os dois ambientes. Mesmo assim, **todo release precisa de um teste de fumaça no ambiente hospedado** (seção 4) — o CI não substitui isso.

A auditoria de RLS imita exatamente o PostgREST (`set local role` + `request.jwt.claims`) e roda em transação com `ROLLBACK`. Para cobrir uma regra nova, acrescente um `pg_temp.esperar(...)` ou `pg_temp.recusado(...)` no bloco da pessoa certa.

## 2. Teste de carga leve

```bash
SITE_URL=https://<domínio> SUPABASE_URL=https://<ref>.supabase.co SUPABASE_ANON_KEY=<anon> \
LAT=-20.4686 LON=-54.6639 USUARIOS=30 SEGUNDOS=60 npm run release:carga
```

30 pessoas simultâneas abrindo o site e buscando, por 1 minuto — acima do pico esperado do piloto (30 profissionais + clientes da praça). **Passa se:** erro ≤ 1% e p95 ≤ 2 s em cada chamada. Rodar contra produção fora do horário de uso, só com a anon key. Anotar o resultado na tabela abaixo.

## 3. Manual — celular real

Em pelo menos **um Android de entrada** (o público do app) e um iPhone, pelo domínio de produção, em 4G (não Wi-Fi):

- [ ] Instalar o PWA ("Adicionar à tela inicial") e abrir pelo ícone
- [ ] Cadastro por telefone → onboarding (ler termos pelo link, aceitar) → profissional
- [ ] Ver o aviso de autonomia no onboarding ao escolher "Profissional"
- [ ] Completar o anúncio com foto tirada na hora, ativar
- [ ] Em outro aparelho, como cliente: buscar no bairro, abrir o perfil, iniciar conversa
- [ ] Trocar mensagens — chegam em tempo real nos dois lados
- [ ] Propor, aceitar e concluir contratação; avaliar
- [ ] Receber push de mensagem nova com o app fechado
- [ ] Recuperar senha pelo link do e-mail (abre no domínio certo, não em localhost)
- [ ] Rodapé: Termos, Privacidade e Meus dados abrem; pedir e cancelar exclusão
- [ ] Nada sai da tela na horizontal; botões alcançáveis com o polegar
- [ ] Modo avião no meio do uso → mensagem de conexão em português, sem tela branca

## 4. Manual — produção configurada

- [ ] Todas as variáveis da tabela de `docs/producao.md` definidas (Vercel, Supabase, GitHub)
- [ ] `saude()` responde `ok: true` no domínio de produção
- [ ] *Run workflow* manual do **Monitor** passa verde
- [ ] *Run workflow* manual do **Backup** gera o artefato; **restauração testada uma vez** num projeto de teste
- [ ] Admin(s) cadastrados em `public.admins`; `/admin` abre para eles e redireciona os demais
- [ ] Seed **não** foi rodado em produção (`select count(*) from auth.users where email like '%@empregae.local'` = 0)
- [ ] Cron da Edge Function de notificações agendado (`select jobname from cron.job`)
- [ ] Um erro forçado aparece em `/admin/erros`
- [ ] **Teste de fumaça sem login no domínio:** busca devolve profissionais, perfil público abre, `/termos` abre

## Registro

| Data | Quem | Item | Resultado |
|---|---|---|---|
| 30/11/2026 | CI (local) | Auditoria de RLS ponta a ponta | 34/34 regras ok |
| 30/11/2026 | Claude (navegador) | Fumaça em produção | **Falhou**: perfil público sem grant → corrigido na migration 20261130150000 (PR #97) |
| 30/11/2026 | Claude (navegador) | Onboarding em produção | **Falhou**: `.select()` vazio em tabela com coluna protegida → corrigido em 5 lugares (PR #98) |
| 30/11/2026 | Claude (navegador) | Iniciar conversa em produção | **Falhou**: INSERT…RETURNING barrado pela policy de leitura → corrigido em `chat.ts`; auditoria com 38 regras |
| 30/11/2026 | CI (local) | Varredura de dado fixo | 0 achados em `src/` |
| 30/11/2026 | CI (local) | Migrations do zero + seed + tipos | ok, tipos idênticos aos gerados |
| | | Carga leve em produção | |
| | | Celular real — Android | |
| | | Celular real — iPhone | |
| | | Produção configurada | |
