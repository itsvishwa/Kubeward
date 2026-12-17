/** Vercel Function for /api/auth/register (see server/handlers.ts). */
import { api } from '../../server/api.js'

export default { fetch: (request: Request) => api.register(request) }
