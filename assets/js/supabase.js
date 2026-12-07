/* Acesso ao Supabase da liga.

   Duas camadas: `inserir` usa a API REST direto (o feedback anônimo não
   precisa de mais nada) e `cliente()` carrega o supabase-js de
   assets/vendor/ só nas páginas com login, para não pesar nas outras.

   A chave em config.js é a publicável: ela só identifica o projeto. O que cada
   visitante pode ler ou gravar é decidido pela RLS no banco, não por ela. */

import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICA } from "./config.js";

export function supabaseConfigurado() {
  return Boolean(SUPABASE_URL && SUPABASE_CHAVE_PUBLICA);
}

/** INSERT numa tabela. `return=minimal` porque o visitante anônimo pode
    gravar feedback mas não lê-lo de volta — pedir a linha daria 401. */
export async function inserir(tabela, linha) {
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_CHAVE_PUBLICA,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(linha),
  });
  if (!resposta.ok) {
    throw new Error(`Supabase recusou o envio (${resposta.status}): ${await resposta.text()}`);
  }
}

/* ---------- cliente com sessão ---------- */

let instancia = null;

async function carregarBiblioteca() {
  if (window.supabase?.createClient) return window.supabase;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "assets/vendor/supabase.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Não foi possível carregar o cliente do Supabase."));
    document.head.append(script);
  });
  return window.supabase;
}

export async function cliente() {
  if (instancia) return instancia;
  const { createClient } = await carregarBiblioteca();
  instancia = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    auth: { persistSession: true, detectSessionInUrl: true, flowType: "implicit" },
  });
  return instancia;
}

/** Endereço desta página sem âncora nem busca — é para onde o link do e-mail volta. */
function enderecoDeRetorno() {
  return location.origin + location.pathname;
}

/** Manda o link de acesso. Quem nunca entrou ganha conta na hora; o papel
    vem de `convites` (trigger criar_perfil) ou fica como atleta. */
export async function enviarLinkDeAcesso(email) {
  const sb = await cliente();
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: enderecoDeRetorno() },
  });
  if (error) throw error;
}

export async function sessaoAtual() {
  const sb = await cliente();
  const { data } = await sb.auth.getSession();
  return data.session;
}

export async function sair() {
  const sb = await cliente();
  await sb.auth.signOut();
}

export async function meuPapel() {
  const sb = await cliente();
  const { data, error } = await sb.rpc("papel_atual");
  if (error) throw error;
  return data;
}

/** Converte a linha do banco para o formato que o resto do site já usa
    (o mesmo de data/filiados.json). */
function paraAtleta(linha) {
  return {
    id: linha.id,
    temporada: linha.temporada,
    atletica: linha.atletica,
    nome: linha.nome,
    nusp: linha.nusp || "",
    codigoEcard: linha.codigo_ecard || "",
    email: linha.email || "",
    vinculo: linha.vinculo || "",
    naipe: linha.naipe || "",
    modalidades: linha.modalidades || [],
    situacao: linha.situacao,
  };
}

/** As filiações do atleta logado. A RLS só devolve as linhas com o e-mail
    dele; mais de uma linha é a mesma pessoa em mais de uma atlética ou em
    mais de uma temporada. Vem primeiro a temporada mais nova e, nela, a
    filiação regular. */
export async function minhasFiliacoes() {
  const sb = await cliente();
  const { data, error } = await sb.from("filiados").select("*")
    .order("temporada", { ascending: false });
  if (error) throw error;
  return data.map(paraAtleta).sort((a, b) =>
    b.temporada.localeCompare(a.temporada) ||
    Number(/^regular$/i.test(b.situacao)) - Number(/^regular$/i.test(a.situacao)));
}

/** Conferência da mesa no servidor — ver supabase/migrations/*_conferir_ecard.sql. */
export async function conferirECard({ codigo, nusp, formato, jogo, atleticas }) {
  const sb = await cliente();
  const { data, error } = await sb.rpc("conferir_ecard", {
    p_codigo: codigo || null,
    p_nusp: nusp || null,
    p_formato: formato || null,
    p_jogo: jogo || null,
    p_atleticas: atleticas?.length ? atleticas : null,
  });
  if (error) throw error;
  return data[0];
}
