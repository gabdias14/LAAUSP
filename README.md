# LAAUSP — site da Liga das Atléticas da USP

MVP do site da LAAUSP: área pública com a **tabela dos Jogos da Liga** e o
**calendário** da temporada, e uma **área restrita aos representantes** com o
scanner de QR Code do e-Card USP.

Site estático (HTML + CSS + JS de módulo, sem build). Basta servir a pasta.

A identidade visual segue o material gráfico da liga (@dino.laausp): azul-marinho
`#142156`, laranja `#ef8a3c` e as faixas retrô em azul claro `#afdbf4` e azul
médio `#5c7dde` sobre off-white `#f2f2f2`. As cores ficam todas em variáveis CSS
no topo de `assets/css/style.css`, e a faixa de listras é a classe `.faixa-retro`.

```
python3 -m http.server 8000     # http://localhost:8000
```

## Páginas

| Página | O que faz |
| --- | --- |
| `index.html` | Resumo da temporada, próximos jogos e últimos resultados. |
| `jogos.html` | Tabela completa com filtros (modalidade, situação, atlética, busca) e classificação geral e por grupo. |
| `calendario.html` | Jogos agrupados por dia, com filtro de rodada/período e exportação `.ics`. |
| `regulamento.html` | Regulamento Oficial dos Jogos da Liga, em PDF, com leitor embutido e download. |
| `contato.html` | Feedback e solicitações: canal público para sugestões, solicitações, dúvidas e reclamações. |
| `atleta.html` | Área do atleta: carteirinha digital da LAAUSP e cartela de fidelidade da Pizzaria Europa. |
| `restrito.html` | Área da mesa: login pelo e-mail, leitura do QR do e-Card **e da carteirinha LAAUSP**, conferência no servidor e registro das leituras. |
| `sandbox.html` | Sandbox: todas as funções acima para testar sem senha, com os atletas fictícios de `data/filiados.exemplo.json` — carteirinha, conferência na mesa (com cenários prontos), vínculo do e-Card, fidelidade, mata-mata e feedback. Nada é enviado nem gravado no aparelho. |

## Dados dos jogos

`data/liga.json` é gerado a partir da planilha pública
[\[PÚBLICA\] TABELA GERAL - JOGOS DA LIGA](https://docs.google.com/spreadsheets/d/1xVSMcugSbGGE2-QiPbOJJF1oLZkGpt--MnFXKczq3vU/edit).
Estão incluídas 11 modalidades (basquete, futsal, handebol, vôlei, futebol de
campo e tênis de campo), com local, data, horário, código do jogo, placar,
rodada e as tabelas de classificação.

Para atualizar depois de mexer na planilha:

1. Exporte a planilha em markdown (Arquivo → Baixar, ou o export do conector do
   Google Drive) e salve em `scripts/export-planilha.md`.
2. Rode o parser:

```bash
python3 scripts/parse-sheet.py scripts/export-planilha.md > data/liga.json
```

O parser localiza os blocos `Local | Data | Hora | Código` de cada aba de
modalidade e as tabelas de classificação, e cruza os códigos dos jogos com as
abas de calendário para preencher rodada e dia da semana.

## Área restrita e o QR do e-Card

O QR Code do e-Card USP carrega **apenas o código numérico do cartão**
(10 dígitos) — ele **não é** o número USP. Por isso a conferência funciona assim:

1. O operador entra com o e-mail cadastrado pela diretoria como **mesa**
   (link de acesso no e-mail, sem senha).
2. Lê o QR (câmera ao vivo ou foto do e-Card enviada pelo atleta).
3. O site manda só o código lido e as atléticas do jogo escolhido para a função
   `conferir_ecard` no Supabase, que responde **Liberado para jogar**,
   **Impedido: filiação irregular**, **Não é de nenhuma das equipes deste jogo**
   ou **Não encontrado na filiação** — com nome, atlética e situação, e nada mais
   da base.
4. Quando o código é novo, aparece a caixa **Vincular e-Card a um atleta**: o
   operador informa o número USP e o código fica gravado na filiação, no banco.
   Da próxima vez o e-Card sozinho basta, em qualquer aparelho.

Cada conferência fica na tabela `leituras` com o jogo, o resultado e quem
conferiu. A lista na tela é só o histórico daquele aparelho e pode ser
exportada em CSV.

### Leitor de QR

Usa a API nativa `BarcodeDetector` quando disponível e cai para o
[jsQR](https://github.com/cozmo/jsQR) (`assets/vendor/jsQR.js`, MIT) nos demais
navegadores, incluindo Safari/iOS. **A câmera só abre em HTTPS** (ou em
`localhost`) — publique o site antes de usar no jogo.

### Quem entra na área restrita

O papel de cada pessoa mora na tabela `perfis`. Para cadastrar alguém como mesa
ou diretoria, a diretoria insere o e-mail em `convites` (pelo painel do
Supabase, por enquanto); vale tanto antes quanto depois do primeiro login.

## Regulamento

`documentos/regulamento-jogos-da-liga-2026.pdf` é o export do documento
"Regulamento Oficial - Jogos da Liga 2026" da LAAUSP. Para atualizar, exporte o
Google Doc em PDF e substitua o arquivo com o mesmo nome.

## Feedback dos usuários

Toda página tem um ícone de chat no canto inferior direito: assunto, mensagem e
contato opcional. A página `contato.html` pede também nome e atlética. O envio
tenta quatro caminhos em ordem, configurados em `assets/js/config.js`:

0. **Supabase** (padrão) → o recado vai para a tabela `feedback`, com status
   `novo`, e só a diretoria lê. Se o envio falhar, segue para os próximos;
1. **`FEEDBACK_GOOGLE_FORM`** preenchido → o recado vai para um Google Forms e
   cai na planilha de respostas;
2. **`FEEDBACK_ENDPOINT`** preenchido → `POST` em JSON para qualquer URL;
3. **nenhum dos anteriores** → o site abre o e-mail do usuário já
   preenchido para `EMAIL_FEEDBACK`.

O terceiro caminho **perde mensagens em silêncio**: quem não apertar "enviar" no
aplicativo de e-mail, ou não tiver um configurado no celular, não chega à liga.
Por isso vale configurar o formulário.

Nos três casos a mensagem fica guardada no `localStorage` do aparelho, para não
se perder se o envio falhar.

### Receber o feedback num Google Forms

1. Crie um formulário no Google Forms com **um campo de resposta curta ou
   parágrafo para cada informação** que quiser receber: assunto, mensagem,
   nome, atlética, contato, página e data. Deixe todos como não obrigatórios —
   o site só manda o que a pessoa preencheu.
2. Abra o formulário publicado (**Enviar → link**) e veja o código-fonte da
   página. Cada campo aparece como `entry.123456789`. Anote qual `entry`
   corresponde a qual pergunta.
3. Em `assets/js/config.js`, preencha:

```js
export const FEEDBACK_GOOGLE_FORM = {
  url: "https://docs.google.com/forms/d/e/SEU_ID/formResponse",
  campos: {
    tipo: "entry.111111111",
    mensagem: "entry.222222222",
    nome: "entry.333333333",
    atletica: "entry.444444444",
    contato: "entry.555555555",
    pagina: "entry.666666666",
    quando: "entry.777777777",
  },
};
```

A `url` é a do formulário trocando `/viewform` por `/formResponse`. Campos
deixados em branco no `campos` simplesmente não são enviados.

O envio é `form-encoded` em `mode: "no-cors"`, porque o Google Forms não aceita
JSON nem responde com CORS. Isso tem uma consequência: **a resposta vem opaca e
o site não consegue saber se o Google aceitou** — sem erro de rede, a mensagem é
tratada como enviada. Vale conferir a planilha de respostas depois do primeiro
teste.

## Quem pode jogar cada partida

A regra é a do regulamento, não a da ficha de filiação:

> **Artigo 7** — jogam os alunos da IES devidamente matriculados.
> **Artigo 8, § 1º** — a verificação do representante antes da súmula "tem um
> caráter meramente de conferência de filiação".

Ou seja: **pode jogar quem é filiado regular de uma das atléticas que formam a
equipe** (uma equipe reúne até três atléticas, pelo Artigo 6, § 2º). Qualquer
atleta filiado pode jogar qualquer modalidade — a modalidade e o naipe
declarados na ficha são intenção de competir, não restrição.

Na área do representante, escolher o jogo faz esse cruzamento na hora, sobre a
própria filiação: o resultado passa de "está filiada?" para "pode entrar na
súmula **desta** partida?". Quem é de outra atlética aparece como **Não é de
nenhuma das equipes deste jogo**; quem está irregular continua impedido.

`scripts/cruzar-elenco.py` faz o mesmo cruzamento fora do site, para a
organização conferir a cobertura antes da rodada ou exportar a lista de uma
partida:

```bash
python3 scripts/cruzar-elenco.py HM --resumo        # regulares por equipe
python3 scripts/cruzar-elenco.py HM --jogo HM-14    # quem pode jogar a partida
```

A coluna `DECLARARAM` do resumo mostra quantos declararam aquela modalidade na
ficha — informação útil para a atlética montar o time, sem valor de restrição.

## Área do atleta

O atleta digita o **e-mail da ficha de filiação** e recebe um link de acesso.
Ao voltar pelo link, o site busca no Supabase a filiação com esse e-mail — a RLS
só devolve a linha da própria pessoa. A área tem duas abas:

### Carteirinha digital

Carteirinha com a estética macro da LAAUSP (azul-marinho, faixa retrô, selo da
liga e a temporada em laranja) e a identidade micro da atlética (faixa e cores próprias, sigla e
unidade). Traz nome, número USP, vínculo, modalidades, selo de **atleta
regular/irregular**, validade e um **QR Code** no formato:

```
LAAUSP|<temporada>|<número USP ou atlética:nome>
```

Esse QR é lido pelo mesmo scanner da área restrita: o representante aponta a
câmera para a carteirinha do atleta e o site confere a situação da filiação na
hora, sem depender do e-Card da USP. O botão **Salvar / imprimir** gera uma
versão só da carteirinha para PDF.

### Cores das atléticas

As cores de cada atlética são as **oficiais, lidas do próprio planilhão**: em
cada aba `<SIGLA>`, o título da linha 1 é pintado com a cor primária no
preenchimento e a secundária na fonte. `scripts/parse-cores-atleticas.py`
extrai as duas e gera `data/atleticas.json`:

```bash
# baixe o planilhão como .xlsx (Arquivo → Fazer download → Microsoft Excel)
python3 scripts/parse-cores-atleticas.py planilhao.xlsx > data/atleticas.json
```

Essas cores aparecem em todo o site: no selo ao lado de cada equipe na tabela e
no calendário (equipes combinadas, como `FARMA+ODONTO+VET`, viram uma faixa com
a cor de cada atlética) e na faixa e no monograma da carteirinha.

Quando a cor secundária não tem contraste suficiente sobre a primária — o branco
sobre o azul claro da EDUCA, por exemplo — o texto cai para preto ou branco e a
cor da atlética fica na borda, para a carteirinha continuar legível. A regra
está em `textoSobre()`, em `assets/js/cores.js`.

### Levar a carteirinha no celular

Dois caminhos, na aba da carteirinha:

1. **Salvar como imagem** — a carteirinha é desenhada num `canvas` e baixada em
   PNG (`assets/js/cartao-imagem.js`). Funciona em qualquer celular, sem depender
   de nada da liga. Onde o navegador permite, o botão **Compartilhar** manda a
   mesma imagem pelo menu nativo.
2. **Instalar na tela de início** — `manifest.webmanifest` e `sw.js` fazem o
   site abrir como aplicativo e **funcionar sem sinal**, que é a situação real
   do ginásio. As páginas e os dados ficam em cache; a filiação é revalidada
   quando há rede.

Também dá para **imprimir** a carteirinha: o `@media print` do `style.css` tira
a navegação e os cartões de apoio, solta o QR do posicionamento absoluto e força
a impressão do fundo, para o cartão sair inteiro em uma página.

Apple Wallet e Google Wallet foram removidos: os dois exigem assinatura com
certificado da liga (Apple Developer Program, US$ 99/ano, e Google Wallet
Console), que não existe. Os botões nunca funcionavam. O gerador de passes está
no histórico do git, em `scripts/gerar-wallet.py`, se a liga tirar as
credenciais um dia.

### Fidelidade Pizzaria Europa

Cartela de 8 casas: **7 pizzas carimbadas e a 8ª é grátis**. O carimbo é dado
pelo caixa da pizzaria, que digita a senha (hash em
`assets/js/config.js`) no aparelho do atleta; há botão de desfazer o último
carimbo e de resgatar a pizza grátis, que zera a cartela e guarda o histórico.

Os carimbos ficam no `localStorage` do aparelho do atleta — trocar de celular
ou limpar o navegador zera a cartela. É o suficiente para validar o programa com
a pizzaria; para valer de verdade, os carimbos precisam de backend.

## Base de filiados

`scripts/parse-filiados.py` converte os exports das planilhas de filiação em
`data/filiados.json`. Ele entende os dois formatos: o **planilhão**
(`<SIGLA> ATLETAS REGULARES`) e as **respostas do formulário de filiação** de
cada atlética, e junta os dois pelo número USP ou pelo nome — o planilhão dá a
situação (REGULAR/IRREGULAR) e o formulário dá número USP, e-mail, naipe e
modalidades.

```bash
python3 scripts/parse-filiados.py planilhao.md filiacao-each.md > data/filiados.json
```

O **CPF do formulário é descartado de propósito** pelo parser: a carteirinha não
precisa dele.

> **Dados pessoais.** `data/filiados.json` tem nome, e-mail e número USP de
> ~3.400 atletas, então está no `.gitignore` e não vai para o repositório nem
> para o site. Ele vai para o banco:

```bash
# PowerShell: $env:SUPABASE_SECRET_KEY="sb_secret_..."
python scripts/importar-supabase.py data/filiados.json               # temporada nova
python scripts/importar-supabase.py data/filiados.json --substituir  # recarregar
```

A chave secreta (Supabase → Project Settings → API Keys) ignora a RLS: use só
na variável de ambiente, nunca em arquivo. Ao recarregar, os códigos de e-Card
que a mesa já tinha vinculado são preservados.

## Backend (Supabase)

Projeto `laausp` (sa-east-1). O esquema está versionado em
`supabase/migrations/`: tabelas, papéis (`diretoria`, `mesa`, `atleta`) e as
regras de RLS que decidem o que cada um lê. A chave publicável em
`assets/js/config.js` é pública por natureza; a proteção dos dados está na RLS.

Configuração que fica no painel do Supabase, fora do repositório:

- **Authentication → URL Configuration:** Site URL e Redirect URLs com o
  endereço publicado (`https://gabdias14.github.io/LAAUSP/**`).
- **Authentication → SMTP:** o servidor de e-mail padrão do Supabase só entrega
  para quem é membro do projeto e tem limite baixo por hora. Para atletas
  receberem o link, configure um SMTP próprio (Resend, Brevo, ou o Gmail da
  liga com senha de app).

## Publicação

`.github/workflows/pages.yml` publica a pasta inteira no GitHub Pages a cada
push na `main` (basta habilitar Pages → Source: GitHub Actions no repositório).

## Próximos passos do plano

Fora do MVP, mas previstos:

- **Reservas de quadra** — a partir da planilha `[CONTROLE 2026] RESERVAS QUADRAS`:
  solicitação pelas atléticas até o antepenúltimo dia do mês, montagem
  automática da tabela do mês e aviso por e-mail para DMs, DGEs e presidências.
- Envio de súmulas pelos representantes depois do jogo.
- Desconto CICO na carteirinha.
- Painel da gestão, com permissão para alterar todo o resto.
- Backend com login de verdade (atleta, representante, gestão), que é o que
  destrava publicar a base de filiados com segurança.
