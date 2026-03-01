import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { authRoutes } from './routes/auth'
import { campaignRoutes } from './routes/campaigns'
import { referenceRoutes } from './routes/references'
import { characterRoutes } from './routes/characters'
import { rollRoutes } from './routes/rolls'
import { combatRoutes } from './routes/combat'
import { entityRoutes } from './routes/entities'
import { userRoutes } from './routes/users'

const app = new Hono().basePath('/api')

app.use('*', cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}))

app.route('/auth', authRoutes)
app.route('/campaigns', campaignRoutes)
app.route('/references', referenceRoutes)
app.route('/characters', characterRoutes)
app.route('/rolls', rollRoutes)
app.route('/combat', combatRoutes)
app.route('/entities', entityRoutes)
app.route('/users', userRoutes)

app.get('/', (c) => c.json({ name: 'Meridyan DM OS API', status: 'ok', endpoints: ['/auth/login', '/auth/me', '/campaigns', '/users', '/health'] }))
app.get('/health', (c) => c.json({ ok: true }))

export default app
