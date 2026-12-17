/** Vercel Function for /api/progress (see server/handlers.ts). */
import { api } from '../server/api.js'

export default { fetch: (request: Request) => api.progress(request) }
