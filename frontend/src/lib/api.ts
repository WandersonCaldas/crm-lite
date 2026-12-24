export class ApiError extends Error {
  status: number
  /** Mensagens de validação por campo, vindas do ProblemDetails. */
  fields: Record<string, string[]>

  constructor(status: number, message: string, fields: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const fallbackMessage: Record<number, string> = {
  403: 'Você não tem permissão para fazer isso.',
  404: 'Registro não encontrado.',
  413: 'O conteúdo enviado é grande demais.',
  429: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
}

type Params = Record<string, string | number | boolean | null | undefined>

export function toQuery(params: Params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const file = body instanceof Blob
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(method !== 'GET' && { 'X-CRM': '1' }),
        ...(body !== undefined && { 'Content-Type': file ? body.type : 'application/json' }),
      },
      body: body === undefined || file ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor. Verifique a rede e tente de novo.')
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (response.ok) return data as T

  if (response.status === 401 && !path.startsWith('/auth/')) {
    window.dispatchEvent(new Event('crmlite:unauthorized'))
  }
  const fields: Record<string, string[]> = data?.errors ?? {}
  const message =
    data?.detail ??
    Object.values(fields)[0]?.[0] ??
    fallbackMessage[response.status] ??
    'Algo deu errado. Tente de novo em instantes.'
  throw new ApiError(response.status, message, fields)
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>('GET', path + toQuery(params)),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
}
