// Utilidades comunes de las Pages Functions.

export interface Env {
  /** Workers AI (binding "AI" en wrangler.toml). */
  AI: Ai;
  /** Clave compartida que la app manda en X-App-Token. */
  APP_TOKEN: string;
  /** Opcional: para cambiar el modelo de Workers AI sin tocar código. */
  AI_MODEL?: string;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export function error(message: string, status: number): Response {
  return json({ error: message }, status);
}

/** Devuelve una respuesta de error si la petición no trae la clave correcta. */
export function checkToken(request: Request, env: Env): Response | null {
  if (!env.APP_TOKEN) return error('El servidor no tiene APP_TOKEN configurado.', 500);
  return request.headers.get('X-App-Token') === env.APP_TOKEN ? null : error('No autorizado', 401);
}
