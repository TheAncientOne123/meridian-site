const API = '/api'

export async function fetchApi(
  path: string,
  opts: RequestInit & { token?: string | null } = {}
): Promise<Response> {
  const { token, ...init } = opts
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }
  if (token != null) (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
  return fetch(`${API}${path}`, { ...init, headers })
}

export async function json<T>(path: string, opts?: RequestInit & { token?: string | null; body?: string }): Promise<T> {
  let res: Response
  try {
    res = await fetchApi(path, opts as RequestInit & { token?: string })
  } catch (e) {
    throw new Error('No se puede conectar al servidor. Asegúrate de ejecutar npm run dev:api')
  }
  const text = await res.text()
  if (!res.ok) {
    const err = text ? JSON.parse(text) : { error: res.statusText }
    throw new Error((err as { error?: string }).error ?? 'Request failed')
  }
  return (text ? JSON.parse(text) : {}) as T
}
