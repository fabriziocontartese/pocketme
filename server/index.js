import 'dotenv/config'
import express from 'express'
import { createCompanionReply, createInterviewFollowUp, health } from './pocketmeAI.js'

const app = express()
const port = process.env.PORT || 3001
app.use(express.json({ limit: '64kb' }))

app.get('/api/health', (_request, response) => response.json(health()))

app.post('/api/interview/follow-up', async (request, response) => {
  const result = await createInterviewFollowUp(request.body)
  response.status(result.status).json(result.body)
})

app.post('/api/chat', async (request, response) => {
  const result = await createCompanionReply(request.body)
  response.status(result.status).json(result.body)
})

app.listen(port, () => console.log(`PocketMe API listening on http://localhost:${port}`))
