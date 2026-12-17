export function problem(status: number, error: string) {
  return Response.json({ error }, { status })
}
