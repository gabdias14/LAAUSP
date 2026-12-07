/* Configuração do site.

   A área restrita e a área do atleta entram pelo Supabase (link no e-mail e
   papel no banco). A senha da pizzaria abaixo ainda é do piloto: o site é
   público, então ela só esconde o botão — a fidelidade sai do localStorage
   quando os carimbos forem para o banco (item 8 do ROADMAP).
     printf 'nova-senha' | sha256sum
*/

// Senha do caixa da Pizzaria Europa para carimbar. O valor em claro não fica no repositório.
export const HASH_SENHA_PIZZARIA =
  "244629b330883e18459a719ba2575e6b072d4c2311acd92a9ef995bb968b0c62";

/* Projeto Supabase da liga. A chave publicável pode ficar no repositório
   público: ela não dá acesso a nada que a RLS do banco não libere. Nunca
   coloque aqui a chave secreta (service_role / sb_secret_...). */
export const SUPABASE_URL = "https://ebmfbvxwjctffbicvbgl.supabase.co";
export const SUPABASE_CHAVE_PUBLICA = "sb_publishable_NvWw2RwCGjvKfkkBPUY_dQ_X5xJQ7Sr";

/* Para onde vai o feedback enviado pelo ícone de chat e pela página de contato.

   O site tenta, nesta ordem: o Supabase, o Google Forms, depois FEEDBACK_ENDPOINT, e por
   último abre o e-mail do usuário já preenchido. O caminho do e-mail perde
   quem não apertar "enviar" no aplicativo, então vale configurar o formulário.

   Como preencher FEEDBACK_GOOGLE_FORM: veja "Receber o feedback num Google
   Forms" no README — em resumo, a url é a do formulário trocando /viewform por
   /formResponse, e cada entry.N sai do HTML do formulário publicado. */
export const FEEDBACK_GOOGLE_FORM = {
  url: "",
  campos: {
    tipo: "",
    mensagem: "",
    nome: "",
    atletica: "",
    contato: "",
    pagina: "",
    quando: "",
  },
};

// Alternativa ao Google Forms: qualquer URL que aceite POST em JSON.
export const FEEDBACK_ENDPOINT = "";
export const EMAIL_FEEDBACK = "laausp@gmail.com";


export const CHAVE_REGISTROS = "laausp:registros-scanner";
export const CHAVE_FEEDBACK = "laausp:feedback";
