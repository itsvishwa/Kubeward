/** Vercel Function for /api/auth/logout (see server/handlers.ts). */
import { api } from '../../server/api.js'

export default { fetch: (request: Request) => api.logout(request) }
