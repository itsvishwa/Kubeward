/** Vercel Function for /api/leaderboard (see server/handlers.ts). */
import { api } from '../server/api.js'

export default { fetch: (request: Request) => api.leaderboard(request) }
