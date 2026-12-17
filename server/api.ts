/**
 * The API wired to MongoDB, shared by every Vercel Function in api/ and by
 * the Vite dev server. One instance per server process.
 */
import { createApi } from './handlers.js'
import { MongoStore } from './mongoStore.js'

export const api = createApi(new MongoStore())
