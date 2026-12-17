/** Vercel Function for /api/auth/login (see server/handlers.ts). */
import { api } from '../../server/api.js'

export default { fetch: (request: Request) => api.login(request) }
