# Trabalho de campo — construir a oferta

Referente à task **T10.5** da epic **E10 — Go-live do piloto** (#76).

> Este é o item que o plano marcou como **risco alto**: 4 devs, 0 dedicados. Código não resolve — precisa de dono e de agenda. Este documento é o kit para que qualquer integrante consiga executar sem reinventar nada.

**Meta da task:** praça escolhida · 15 entrevistas · **30 profissionais ativos no mesmo raio de 5 km** · cadastro assistido.

---

## 1. Escolher a praça

O seed de desenvolvimento já usa a região do **Jardim Panamá, Campo Grande – MS** (coordenadas em torno de -20.468, -54.664). Ela é a candidata natural; confirme ou troque com os critérios abaixo e registre a decisão aqui.

| Critério | Por quê |
|---|---|
| Um integrante mora ou circula ali toda semana | Cadastro assistido é presencial e se repete |
| Comércio de bairro ativo (mercadinho, materiais de construção, salão) | É onde os profissionais estão e onde o cartaz é visto |
| Raio de 5 km com bairros residenciais densos | A busca precisa devolver resultado — tela vazia mata o piloto (T03.5) |
| Grupos de WhatsApp de bairro/condomínio acessíveis | Canal de demanda depois que a oferta existir |

**Decisão:** praça = __________________ · ponto central (lat, lon) = __________ · decidido em __/__/____ por __________

## 2. Quinze entrevistas (antes de recrutar)

Objetivo: validar dor, preço de impulsionamento e o atrito do cadastro — e virar número para a banca. 15 a 20 minutos cada, presencial ou por áudio. **Não vender o app na entrevista.**

Roteiro (profissional):

1. Que serviço você faz? Há quanto tempo?
2. Como os clientes te encontram hoje? (indicação, grupo de WhatsApp, placa, OLX, Instagram…)
3. Quantos clientes novos você consegue num mês bom? E num mês ruim?
4. O que te faz perder um serviço? (não atendeu a tempo, preço, cliente sumiu, distância…)
5. Você já usou algum app para conseguir serviço? O que achou?
6. Você teria receio de colocar seu telefone num app? E o endereço?
7. Pagaria para aparecer primeiro na busca do bairro? Quanto seria justo por uma semana? (anote o valor antes de mencionar R$ 7)
8. Você usa e-mail? Lembra sua senha? (mede o atrito do login — decisão 1.2 do plano)
9. Topa ser um dos primeiros do piloto? (se sim → cadastro assistido)

Registrar cada entrevista em `docs/campo/entrevistas.csv` (uma linha por pessoa, sem nome completo nem telefone — use um código como `E01`).

## 3. Recrutar 30 profissionais no raio de 5 km

- Priorizar **variedade de categorias** (diarista, eletricista, encanador, pedreiro, manicure, montador…) — uma busca por qualquer serviço comum precisa achar alguém.
- Fontes: indicação dos entrevistados, comércio local (materiais de construção conhecem todo pedreiro), grupos de bairro, cartaz com QR code no mercadinho.
- Acompanhar em `docs/campo/recrutamento.csv` (código, categoria, bairro, status: `contatado → cadastrado → ativo`). Dado pessoal **não** vai para o repositório — que é público. Contato fica no celular de quem recrutou.
- Conferir no painel: **/admin/metricas** mostra profissionais na praça e a densidade média no raio de 5 km.

## 4. Cadastro assistido (10–15 min por pessoa)

Feito **no celular da própria pessoa**, nunca no seu — a conta é dela, e ela precisa saber entrar sozinha depois.

1. Abrir o site do piloto no navegador dela e **adicionar à tela inicial**.
2. *Cadastrar* com o **telefone** (é o login que ela lembra) e uma senha que ela mesma digita — você não vê nem anota.
3. No onboarding: ler junto o **aviso de autonomia** (ela define preço e agenda, o Empregaê não é empregador) e o consentimento; ela mesma marca a caixa.
4. Montar o anúncio: foto na hora, descrição com as palavras dela, preço médio, bairro e raio.
5. Ativar notificações (para não perder mensagem).
6. Fazer ela **sair e entrar de novo** sozinha. Se não conseguir, a métrica de atrito acabou de aparecer — anote.
7. Contar sobre o selo de verificação (opcional) e onde pedir.

Anotar em `recrutamento.csv`: tempo do cadastro, se precisou de ajuda no login, se ativou push. **Taxa de abandono no cadastro assistido** é o número que defende (ou derruba) a decisão de login sem SMS.

## 5. Números para a banca

| Métrica | Fonte | Meta |
|---|---|---|
| Entrevistas feitas | `entrevistas.csv` | 15 |
| Profissionais ativos no raio | /admin/metricas ("profissionais na praça", "densidade média 5 km") | 30 |
| Categorias distintas cobertas | SQL Editor: `select count(distinct wc.category_id) from worker_categories wc join worker_profiles w on w.id = wc.worker_profile_id where w.ativo` | ≥ 10 |
| Abandono no cadastro assistido | `recrutamento.csv` | medir |
| Disposição a pagar impulsionamento (mediana) | `entrevistas.csv` | comparar com R$ 7/semana |

Os modelos de planilha estão em `docs/campo/`.
