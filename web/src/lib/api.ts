export class GalatApi extends Error {
  readonly status: number
  readonly galat: string
  readonly fields: Record<string, string>

  constructor(status: number, galat: string, fields: Record<string, string> = {}) {
    super(galat)
    this.name = "GalatApi"
    this.status = status
    this.galat = galat
    this.fields = fields
  }
}

export const perluMulai = (galat: GalatApi) => galat.status === 0

const TAK_TERJANGKAU = "Server lokal tidak dapat dijangkau."

export function galatDariBody(status: number, body: unknown): GalatApi {
  const isi =
    typeof body === "object" && body !== null
      ? (body as { galat?: unknown; fields?: unknown })
      : {}
  const galat =
    typeof isi.galat === "string" && isi.galat !== ""
      ? isi.galat
      : `Server lokal tidak menjawab dengan benar (galat ${status}).`
  const fields =
    typeof isi.fields === "object" && isi.fields !== null
      ? Object.fromEntries(
          Object.entries(isi.fields).filter(
            (entri): entri is [string, string] => typeof entri[1] === "string",
          ),
        )
      : {}
  return new GalatApi(status, galat, fields)
}

async function minta<T>(path: string, init: RequestInit): Promise<T> {
  let jawaban: Response
  try {
    jawaban = await fetch(path, init)
  } catch {
    throw new GalatApi(0, TAK_TERJANGKAU)
  }
  let body: unknown = null
  try {
    body = await jawaban.json()
  } catch {
    body = null
  }
  if (!jawaban.ok) throw galatDariBody(jawaban.status, body)
  if (body === null) {
    throw new GalatApi(0, "Jawaban server lokal tidak dapat dibaca.")
  }
  return body as T
}

export const get = <T>(path: string) =>
  minta<T>(path, { cache: "no-store" })

export const send = <T>(
  method: "POST" | "PUT",
  path: string,
  body: unknown = {},
) =>
  minta<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
