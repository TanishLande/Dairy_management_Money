/**
 * Standard typed Server Action result as specified in AGENTS.md:
 * { ok: true, data } | { ok: false, error }
 */
export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string }

export function actionSuccess<T>(data: T): ActionResult<T> {
  return { ok: true, data }
}

export function actionError(error: string): ActionResult<never> {
  return { ok: false, error }
}
