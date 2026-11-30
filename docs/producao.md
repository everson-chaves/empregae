# Ambiente de produção e observabilidade

Referente às tasks **T10.2 — Ambiente de produção** (#73) e **T10.3 — Observabilidade** (#74) da epic **E10**. Complementa `docs/deploy.md` (T00.8), que cobre CI e a integração com a Vercel.

---

## T10.2 — Ambiente de produção

### Checklist de contratação (label `custo`)

Valores confirmados em `docs/superpowers/specs/2026-08-21-empregae-mvp1-plano-execucao.md`, seção 3. **Conferir o câmbio do dia antes de pagar.**

| Item | Custo | Quem decide/paga | Status |
|---|---|---|---|
| Domínio `.com.br` (registro.br) | ~R$ 40/ano | Grupo | ☐ |
| Supabase Pro no projeto de produção | US$ 25/mês (≈ R$ 129) | Grupo | ☐ |
| Vercel Hobby | grátis | — | ☐ conta criada |
| Resend (e-mail) | grátis até 3.000/mês | — | ☐ domínio verificado |

> Enquanto o Pro não é contratado, o **monitor** (abaixo) chama o banco a cada 30 minutos, o que impede a pausa por inatividade do plano Free, e o **backup** diário deste repositório é o único backup existente.

### Domínio

1. Registrar no [registro.br](https://registro.br) (CPF ou CNPJ de um integrante).
2. Vercel → Project → **Settings → Domains** → adicionar `empregae.com.br` e `www.empregae.com.br`; copiar os registros DNS que a Vercel mostrar para o painel do registro.br.
3. Supabase → **Authentication → URL Configuration**: `Site URL = https://<domínio>` e adicionar `https://<domínio>/**` em *Redirect URLs* (sem isso o link de recuperação de senha, T01.4, volta para localhost).
4. Resend → **Domains** → verificar o domínio (registros SPF/DKIM) e trocar o remetente da Edge Function de notificações.

### Variáveis de produção

**Vercel → Settings → Environment Variables → Production**

| Variável | Valor |
|---|---|
| `VITE_SUPABASE_URL` | Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Project Settings → API → anon public |
| `VITE_VAPID_PUBLIC_KEY` | chave pública VAPID (T08.2) |
| `VITE_CONTATO_PRIVACIDADE` | e-mail do encarregado (T10.1) |
| `VITE_VERSAO_APP` | opcional — aparece no log de erros; ex.: `piloto-1` |

**Supabase → Edge Functions → Secrets**: `RESEND_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (ver `docs/notificacoes-deploy.md`).

**GitHub → Settings → Secrets and variables → Actions**

| Tipo | Nome | Usado por |
|---|---|---|
| Variable | `SITE_URL` | monitor |
| Variable | `SUPABASE_URL` | monitor |
| Variable | `LIMITE_ERROS_HORA` (opcional, padrão 20) | monitor |
| Secret | `SUPABASE_ANON_KEY` | monitor |
| Secret | `SUPABASE_DB_URL` | backup — connection string do *pooler, modo sessão*, com a senha |
| Secret | `BACKUP_PASSPHRASE` | backup — senha longa; guardar também no cofre do grupo |

**Nunca** em variável `VITE_*`: service_role key, senha do banco, chaves de provedor.

### Aplicar o banco em produção

```bash
npx supabase link --project-ref <ref-de-producao>
npx supabase db push          # aplica as migrations pendentes
```

Depois, uma vez: inserir o(s) admin(s) em `public.admins` pelo SQL Editor e agendar o cron da Edge Function (`docs/notificacoes-deploy.md`). **Não rodar o seed em produção** — ele recusa sozinho se encontrar usuário real, mas não é para tentar.

### Backup

- **Supabase Pro:** backup diário automático, 7 dias, restauração pelo painel (Database → Backups).
- **Workflow `backup.yml`:** todo dia às 02:41 (Brasília), `pg_dump` dos schemas `public`, `auth` e `storage`, cifrado com GPG (AES-256), guardado 14 dias como artefato. Cifrado porque o repositório é público.
- **Arquivos** (fotos de perfil e documentos de verificação, no Storage) não entram no dump; no Pro estão cobertos pela infraestrutura do Supabase.

#### Restaurar um backup

```bash
gh run download <run-id> -n backup-banco-<run-id>         # Actions → Backup do banco
gpg --decrypt empregae-AAAAMMDD-HHMM.dump.gpg > backup.dump   # pede a BACKUP_PASSPHRASE
pg_restore --no-owner --no-privileges --clean --if-exists -d "<connection string do destino>" backup.dump
```

Testar a restauração **uma vez** num projeto de teste antes do piloto — backup que nunca foi restaurado é hipótese.

---

## T10.3 — Observabilidade

### Log de erro centralizado

| Origem | O que captura |
|---|---|
| `render` | Erro de renderização em qualquer página (`LimiteDeErro`, error boundary). A pessoa vê uma tela de "algo deu errado" com botão de recarregar, em vez de tela branca |
| `janela` | Exceção que escapou de todo `try/catch` |
| `promessa` | Promessa rejeitada sem tratamento |
| `supabase` | Erro do banco que **não** tem tradução conhecida em `erros.ts` (os conhecidos — permissão, duplicado — são fluxo normal e não poluem o log) |

- Tudo vai para `public.erros_app` pela RPC `registrar_erro()`, que corta tamanhos e descarta acima de 300 erros/minuto. O navegador manda no máximo 20 erros por sessão e não repete o mesmo erro.
- Em desenvolvimento (`npm run dev`) nada é enviado — o console basta.
- Sem dado pessoal: mensagem técnica, rota (sem query string), stack, versão e navegador.
- Leitura: **/admin/erros**. Retenção: 90 dias (job `limpar-erros-app` do pg_cron).

### Monitor de disponibilidade e alerta de falha

Workflow `monitor.yml`, a cada 30 minutos:

1. o site responde HTTP 200;
2. a RPC `saude()` responde (prova API + banco de pé);
3. erros do app na última hora ≤ `LIMITE_ERROS_HORA`;
4. nenhuma notificação parada há mais de 30 min (cron da Edge Function quebrado).

Se algo falhar: o job fica vermelho (o GitHub manda **e-mail** para quem acompanha o repositório — cada integrante deve ativar *Watch → All Activity* ou ao menos *Actions* nas notificações) e abre uma issue com a label **`incidente`**. Falhas seguidas comentam na mesma issue; quando tudo volta ao normal, a issue fecha sozinha.

> ⚠️ Workflows agendados (`schedule`) só rodam a partir da branch padrão (`main`). O monitor e o backup passam a funcionar quando o `develop` for promovido para `main` no go-live (PR `develop → main`). Antes disso dá para rodar na mão: **Actions → Monitor de disponibilidade → Run workflow**.

### Teste rápido depois do deploy

```bash
curl -s -X POST "$SUPABASE_URL/rest/v1/rpc/saude" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON" -H 'Content-Type: application/json' -d '{}'
# {"ok": true, "agora": "...", "erros_ultima_hora": 0, "notificacoes_presas": 0}
```
