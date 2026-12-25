export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })
}

/** The error shape Boat uses, so the app reads our refusals the way it reads Boat's. */
export function errorResponse(status: number, code: string, message: string): Response {
  return jsonResponse({ code, message, error: message }, status)
}

export function readRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? { ...value } : {}
}

export function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key]
  return typeof value === 'string' ? value.trim() : ''
}

export async function readJsonBody(message: Request | Response): Promise<Record<string, unknown>> {
  return readRecord(await message.json().catch(() => null))
}
