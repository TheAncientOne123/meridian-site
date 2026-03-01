/**
 * Script para crear cuentas de usuario.
 * El DM ejecuta: npm run db:create-user
 * y sigue las instrucciones para agregar jugadores o su propia cuenta.
 */
import { createInterface } from 'readline'
import postgres from 'postgres'
import bcrypt from 'bcryptjs'
import { db } from './index'
import { users } from './schema'

const rl = createInterface({ input: process.stdin, output: process.stdout })

function ask(q: string): Promise<string> {
  return new Promise((resolve) => rl.question(q, resolve))
}

async function main() {
  console.log('\n--- Crear usuario Meridyan DM OS ---\n')
  const email = await ask('Email: ')
  const password = await ask('Contraseña: ')
  const name = await ask('Nombre (opcional, Enter para omitir): ')
  const roleInput = await ask('Rol (dm/jugador) [dm]: ')
  const role = (roleInput.toLowerCase() === 'jugador' ? 'player' : 'dm') as 'dm' | 'player'

  if (!email || !password) {
    console.error('Email y contraseña son obligatorios.')
    rl.close()
    process.exit(1)
  }

  const passwordHash = await bcrypt.hash(password, 10)
  await db.insert(users).values({
    email,
    passwordHash,
    role,
    name: name || null,
  })

  console.log(`\nUsuario creado: ${email} (${role})\n`)
  rl.close()
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  rl.close()
  process.exit(1)
})
