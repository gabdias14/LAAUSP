/* Identidade visual das atléticas e utilidades sobre o atleta.

   A base de filiados não é mais baixada pelo site: mora no Supabase, e cada
   página consulta só o que a RLS libera (ver assets/js/supabase.js). */

let cacheAtleticas = null;

const IDENTIDADE_PADRAO = { corPrimaria: "#7d1128", corSecundaria: "#f6f1ea", unidade: "" };

export async function carregarAtleticas() {
  if (cacheAtleticas) return cacheAtleticas;
  const resposta = await fetch("data/atleticas.json", { cache: "no-cache" });
  cacheAtleticas = resposta.ok ? (await resposta.json()).atleticas : [];
  return cacheAtleticas;
}

export function identidadeDa(sigla, atleticas) {
  return atleticas.find((a) => a.sigla === sigla) || { sigla, ...IDENTIDADE_PADRAO };
}

export function normalizar(texto) {
  return (texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Identificador estável do atleta — usado no QR e nas chaves locais. */
export function idDoAtleta(atleta) {
  return atleta.nusp || `${atleta.atletica}:${normalizar(atleta.nome).replace(/\s+/g, "-")}`;
}

export function estaRegular(atleta) {
  return /^REGULAR$/i.test(atleta.situacao || "");
}

export function iniciais(nome) {
  const partes = (nome || "").trim().split(/\s+/).filter((p) => p.length > 2);
  if (!partes.length) return "?";
  return (partes[0][0] + (partes.at(-1)?.[0] || "")).toUpperCase();
}
