import { health } from '../../server/pocketmeAI.js'

export default async () => Response.json(health())
