const BASE_URL = 'http://localhost:3000/api/v1'

export class ApiError extends Error {
  constructor(status, statusText, message) {
    super(message || `${status} ${statusText}`)
    this.name = 'ApiError'
    this.status = status
    this.statusText = statusText
  }
}

function mensagemDoCorpo({ message, details }) {
  if (details && typeof details === 'object') {
    const campos = Object.values(details).flat().join(', ')
    if (campos) return `${message}: ${campos}`
  }
  return message
}

async function requisicao(caminho, opcoes = {}) {
  const { signal, headers: headersDaChamada, ...resto } = opcoes
  const url = `${BASE_URL}${caminho}`
  const configuracoes = {
    ...resto,
    headers: { 'Content-Type': 'application/json', ...headersDaChamada },
    ...(signal ? { signal } : {}),
  }
  if (opcoes.body) {
    configuracoes.body = JSON.stringify(opcoes.body)
  }
  const resp = await fetch(url, configuracoes)
  if (!resp.ok) {
    const corpo = await resp.json().catch(() => ({}))
    throw new ApiError(resp.status, resp.statusText, mensagemDoCorpo(corpo ?? {}))
  }
  if (resp.status === 204) return null
  return await resp.json()
}

export async function apiGet(caminho, opcoes = {}) {
  return requisicao(caminho, { method: 'GET', ...opcoes })
}

export async function apiPost(caminho, body, opcoes = {}) {
  return requisicao(caminho, { method: 'POST', body, ...opcoes })
}

export async function apiPut(caminho, body, opcoes = {}) {
  return requisicao(caminho, { method: 'PUT', body, ...opcoes })
}

export async function apiDelete(caminho, opcoes = {}) {
  return requisicao(caminho, { method: 'DELETE', ...opcoes })
};