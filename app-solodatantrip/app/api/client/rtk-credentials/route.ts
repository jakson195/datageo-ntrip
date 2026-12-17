import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Usuário e senha NTRIP são definidos na criação da licença na RTKdata e não
 * podem ser trocados pela API. Antes esta rota mudava só o banco do site, o que
 * fazia o cliente ver credenciais que o caster não reconhece; por isso foi
 * desativada.
 */
export async function PATCH() {
  return NextResponse.json(
    {
      success: false,
      error: "A troca de usuário/senha RTK não está disponível. Fale com o suporte.",
    },
    { status: 410 },
  );
}
