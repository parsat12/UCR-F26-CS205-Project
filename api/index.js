import { createApi } from '../server/api.js'

const api = createApi({
  secure: process.env.NODE_ENV === 'production',
  supabase: { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY },
  ...(process.env.APP_ORIGIN ? { origins: [process.env.APP_ORIGIN] } : {}),
})

export default function handler(req, res) {
  return api.handle(req, res)
}
