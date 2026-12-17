/** Vercel Function for /api/auth/me (see server/handlers.ts). */
import { api } from '../../server/api.js'

export default { fetch: (request: Request) => api.me(request) }
