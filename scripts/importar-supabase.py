"""Carrega atléticas e filiados no Supabase da liga.

Uso (na sua máquina, nunca no CI):

    set SUPABASE_SECRET_KEY=sb_secret_...        (PowerShell: $env:SUPABASE_SECRET_KEY="...")
    python scripts/importar-supabase.py data/filiados.json
    python scripts/importar-supabase.py data/filiados.json --substituir

A chave secreta fica em Supabase > Project Settings > API Keys. Ela ignora a
RLS, então só existe na variável de ambiente: não vai para arquivo nem commit.

Sem --substituir, o script só carrega uma temporada que ainda está vazia no
banco. Com --substituir, apaga a temporada e recarrega, preservando o
código de e-Card que a mesa já tinha vinculado (casado por número USP ou
e-mail). Leituras antigas perdem o vínculo com a linha apagada, mas o código
lido continua registrado nelas.
"""

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

URL = "https://ebmfbvxwjctffbicvbgl.supabase.co/rest/v1"
LOTE = 500


def chamar(metodo, caminho, chave, corpo=None, prefer=None):
    cabecalhos = {"apikey": chave, "Authorization": f"Bearer {chave}",
                  "Content-Type": "application/json"}
    if prefer:
        cabecalhos["Prefer"] = prefer
    dados = json.dumps(corpo).encode() if corpo is not None else None
    pedido = urllib.request.Request(f"{URL}/{caminho}", data=dados, headers=cabecalhos, method=metodo)
    try:
        with urllib.request.urlopen(pedido, timeout=60) as resposta:
            texto = resposta.read().decode()
            return json.loads(texto) if texto else None
    except urllib.error.HTTPError as erro:
        sys.exit(f"{metodo} {caminho} falhou ({erro.code}): {erro.read().decode()}")


def carregar_atleticas(chave, raiz):
    dados = json.loads((raiz / "data" / "atleticas.json").read_text(encoding="utf-8"))
    apelidos_por_sigla = {}
    for apelido, sigla in dados.get("apelidos", {}).items():
        apelidos_por_sigla.setdefault(sigla, []).append(apelido)
    linhas = [{
        "sigla": a["sigla"],
        "unidade": a.get("unidade", ""),
        "cor_primaria": a.get("corPrimaria") or "#7d1128",
        "cor_secundaria": a.get("corSecundaria") or "#f6f1ea",
        "apelidos": apelidos_por_sigla.get(a["sigla"], []),
    } for a in dados["atleticas"]]
    chamar("POST", "atleticas?on_conflict=sigla", chave, linhas,
           "resolution=merge-duplicates,return=minimal")
    print(f"{len(linhas)} atléticas atualizadas.")
    siglas = {a["sigla"] for a in dados["atleticas"]}
    return siglas, dados.get("apelidos", {})


def so_digitos(valor):
    return "".join(c for c in str(valor or "") if c.isdigit()) or None


def main():
    argumentos = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    argumentos.add_argument("arquivo", type=Path)
    argumentos.add_argument("--substituir", action="store_true")
    opcoes = argumentos.parse_args()

    chave = os.environ.get("SUPABASE_SECRET_KEY")
    if not chave:
        sys.exit("Defina SUPABASE_SECRET_KEY com a chave secreta do projeto.")

    raiz = Path(__file__).resolve().parent.parent
    siglas, apelidos = carregar_atleticas(chave, raiz)

    base = json.loads(opcoes.arquivo.read_text(encoding="utf-8"))
    temporada = str(base["temporada"])
    filtro = f"temporada=eq.{urllib.parse.quote(temporada)}"

    existentes = chamar("GET", f"filiados?{filtro}&select=nusp,email,codigo_ecard", chave)
    if existentes and not opcoes.substituir:
        sys.exit(f"A temporada {temporada} já tem {len(existentes)} filiados no banco. "
                 "Use --substituir para recarregar.")
    ecard_antigo = {}
    for linha in existentes or []:
        if linha["codigo_ecard"]:
            for chave_pessoa in (linha["nusp"], (linha["email"] or "").lower()):
                if chave_pessoa:
                    ecard_antigo[chave_pessoa] = linha["codigo_ecard"]

    linhas, sem_atletica = [], set()
    for atleta in base["atletas"]:
        sigla = apelidos.get(atleta["atletica"], atleta["atletica"])
        if sigla not in siglas:
            sem_atletica.add(atleta["atletica"])
            continue
        nusp = so_digitos(atleta.get("nusp"))
        email = (atleta.get("email") or "").strip().lower() or None
        linhas.append({
            "temporada": temporada,
            "atletica": sigla,
            "nome": atleta["nome"].strip(),
            "nusp": nusp,
            "email": email,
            "codigo_ecard": so_digitos(atleta.get("codigoEcard"))
                            or ecard_antigo.get(nusp) or ecard_antigo.get(email),
            "vinculo": atleta.get("vinculo"),
            "naipe": atleta.get("naipe"),
            "modalidades": atleta.get("modalidades") or [],
            "situacao": (atleta.get("situacao") or "PENDENTE").upper(),
            "pagamento": atleta.get("pagamento"),
        })

    if sem_atletica:
        sys.exit("Atléticas sem cadastro em data/atleticas.json: " + ", ".join(sorted(sem_atletica)))

    if existentes:
        chamar("DELETE", f"filiados?{filtro}", chave, prefer="return=minimal")
        print(f"{len(existentes)} filiados antigos da temporada {temporada} apagados.")

    for inicio in range(0, len(linhas), LOTE):
        chamar("POST", "filiados", chave, linhas[inicio:inicio + LOTE], "return=minimal")
    com_nusp = sum(1 for l in linhas if l["nusp"])
    print(f"{len(linhas)} filiados carregados na temporada {temporada} ({com_nusp} com número USP).")


if __name__ == "__main__":
    main()
