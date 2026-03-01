/**
 * Seed para datos dinámicos iniciales.
 * Las referencias (razas, clases, facciones, equipo) están en src/data/meridian.json
 * y se consumen desde src/lib/meridian.ts — ya no se insertan en la BD.
 */
async function seed() {
  console.log('Seed: no hay datos de referencia para insertar (usar meridian.json)')
}

seed().catch(console.error)
