import { createInterviewFollowUp } from '../../server/pocketmeAI.js'

export default async (request) => {
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405 })
  let payload
  try { payload = await request.json() } catch { return Response.json({ error: 'A JSON request body is required.' }, { status: 400 }) }
  const result = await createInterviewFollowUp(payload)
  return Response.json(result.body, { status: result.status })
}
