/* Ícone de feedback presente em todas as páginas.

   O envio tenta, em ordem: a tabela `feedback` do Supabase, o Google Forms da
   liga, um endpoint JSON qualquer, e por último o e-mail do usuário já
   preenchido. Se o Supabase falhar, cai no caminho seguinte.
   Em todos eles o texto fica guardado no aparelho, para nada se perder se o
   envio falhar. */

import { el } from "./liga.js";
import { supabaseConfigurado, inserir } from "./supabase.js";
import { FEEDBACK_GOOGLE_FORM, FEEDBACK_ENDPOINT, EMAIL_FEEDBACK, CHAVE_FEEDBACK } from "./config.js";

export const TIPOS = [
  ["sugestao", "Sugestão de melhoria"],
  ["solicitacao", "Solicitação à LAAUSP"],
  ["erro", "Erro no site ou nos dados"],
  ["duvida", "Dúvida sobre o regulamento ou a tabela"],
  ["reclamacao", "Reclamação"],
  ["outro", "Outro assunto"],
];

/** Guarda no aparelho e envia — usado pelo ícone de chat e pela página pública. */
export async function registrarEEnviar(registro) {
  guardar(registro);
  const caminho = await enviar(registro);
  if (caminho === "email") {
    const assunto = `[Site LAAUSP] ${rotuloDoTipo(registro.tipo)} — ${registro.pagina}`;
    location.href = `mailto:${EMAIL_FEEDBACK}?subject=${encodeURIComponent(assunto)}` +
      `&body=${encodeURIComponent(corpoDoEmail(registro))}`;
  }
  return caminho;
}

export function rotuloDoTipo(tipo) {
  return TIPOS.find(([valor]) => valor === tipo)?.[1] || tipo;
}

function guardar(registro) {
  try {
    const anteriores = JSON.parse(localStorage.getItem(CHAVE_FEEDBACK)) || [];
    anteriores.unshift(registro);
    localStorage.setItem(CHAVE_FEEDBACK, JSON.stringify(anteriores.slice(0, 50)));
  } catch {
    /* navegação privada: segue sem histórico local */
  }
}

function corpoDoEmail({ tipo, mensagem, contato, pagina, atletica, nome }) {
  return [
    `Tipo: ${rotuloDoTipo(tipo)}`,
    `Página: ${pagina}`,
    nome ? `Nome: ${nome}` : null,
    atletica ? `Atlética: ${atletica}` : null,
    contato ? `Contato: ${contato}` : "Contato: não informado",
    "",
    mensagem,
  ].filter((linha) => linha !== null).join("\n");
}

function formularioConfigurado() {
  const { url, campos } = FEEDBACK_GOOGLE_FORM;
  return Boolean(url) && Boolean(campos?.mensagem);
}

/* O Google Forms não aceita JSON nem responde com CORS: o envio é
   form-encoded para /formResponse, em no-cors. A resposta vem opaca, então não
   dá para conferir o status — sem exceção, tratamos como enviado. Só os campos
   mapeados em config.js viajam. */
async function enviarAoFormulario(registro) {
  const { url, campos } = FEEDBACK_GOOGLE_FORM;
  const corpo = new URLSearchParams();
  for (const [chave, entry] of Object.entries(campos)) {
    if (entry && registro[chave]) corpo.append(entry, registro[chave]);
  }
  await fetch(url, { method: "POST", mode: "no-cors", body: corpo });
  return "formulario";
}

/* Só as colunas da tabela viajam; `quando` e `status` o banco preenche. */
async function enviarAoSupabase({ tipo, mensagem, nome, atletica, contato, pagina }) {
  await inserir("feedback", {
    tipo, mensagem,
    nome: nome || null, atletica: atletica || null,
    contato: contato || null, pagina: pagina || null,
  });
  return "supabase";
}

async function enviar(registro) {
  if (supabaseConfigurado()) {
    try {
      return await enviarAoSupabase(registro);
    } catch (erro) {
      console.warn(erro);
    }
  }
  if (formularioConfigurado()) return enviarAoFormulario(registro);
  if (!FEEDBACK_ENDPOINT) return "email";
  const resposta = await fetch(FEEDBACK_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registro),
  });
  if (!resposta.ok) throw new Error(`Falha no envio (${resposta.status})`);
  return "endpoint";
}

export function montarFeedback() {
  if (document.querySelector(".feedback-abrir")) return;

  const botao = el("button", {
    class: "feedback-abrir",
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "feedback-painel",
    title: "Enviar feedback sobre o site",
  }, "💬", el("span", { text: "Feedback" }));

  const tipo = el("select", { id: "feedback-tipo" },
    ...TIPOS.map(([valor, rotulo]) => el("option", { value: valor, text: rotulo })));
  const mensagem = el("textarea", {
    id: "feedback-mensagem",
    placeholder: "O que dá para melhorar? Se for um erro, conte o que você estava fazendo.",
    required: "required",
  });
  const contato = el("input", {
    type: "text", id: "feedback-contato",
    placeholder: "Seu e-mail ou @ (opcional)",
  });
  const aviso = el("p", { class: "feedback-aviso", hidden: "hidden" });
  const enviarBotao = el("button", { type: "submit", text: "Enviar" });

  const link = el("p", { style: "margin:0;font-size:12.5px;color:var(--tinta-fraca)" },
    "Precisa de mais espaço? ",
    el("a", { href: "contato.html", text: "abra a página de feedback e solicitações" }), ".");

  const formulario = el("form", { class: "feedback-painel__corpo" },
    el("label", { class: "campo", for: "feedback-tipo", text: "Assunto" }), tipo,
    el("label", { class: "campo", for: "feedback-mensagem", text: "Mensagem" }), mensagem,
    el("label", { class: "campo", for: "feedback-contato", text: "Contato" }), contato,
    enviarBotao, aviso, link);

  const painel = el("div", {
    class: "feedback-painel", id: "feedback-painel", hidden: "hidden",
    role: "dialog", "aria-label": "Enviar feedback",
  },
    el("div", { class: "feedback-painel__topo" },
      el("strong", { text: "Fale com a LAAUSP" }),
      el("button", { class: "feedback-painel__fechar", type: "button", "aria-label": "Fechar", text: "×" })),
    formulario);

  const alternar = (abrir) => {
    painel.hidden = !abrir;
    botao.setAttribute("aria-expanded", String(abrir));
    if (abrir) mensagem.focus();
  };

  botao.addEventListener("click", () => alternar(painel.hidden));
  painel.querySelector(".feedback-painel__fechar").addEventListener("click", () => alternar(false));
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !painel.hidden) alternar(false);
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const texto = mensagem.value.trim();
    if (!texto) return;

    const registro = {
      tipo: tipo.value,
      mensagem: texto,
      contato: contato.value.trim(),
      pagina: location.pathname.split("/").pop() || "index.html",
      quando: new Date().toISOString(),
    };
    aviso.hidden = false;
    aviso.className = "feedback-aviso";
    aviso.textContent = "Enviando…";
    enviarBotao.disabled = true;

    try {
      const caminho = await registrarEEnviar(registro);
      aviso.className = "feedback-aviso feedback-aviso--ok";
      aviso.textContent = caminho === "email"
        ? "Abrimos seu e-mail com a mensagem pronta — é só enviar. Obrigado!"
        : "Recebemos seu recado. Obrigado por ajudar a melhorar o site!";
      mensagem.value = "";
      contato.value = "";
    } catch (erro) {
      aviso.className = "feedback-aviso feedback-aviso--erro";
      aviso.textContent = `${erro.message} Seu texto ficou salvo neste aparelho — ` +
        `você pode escrever direto para ${EMAIL_FEEDBACK}.`;
    } finally {
      enviarBotao.disabled = false;
    }
  });

  document.body.append(botao, painel);
}
