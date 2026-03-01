/**
 * Mapeo de talentId → modificadores explícitos extraídos de las descripciones.
 * Usado por computeStatBreakdown para el desglose en tooltips.
 */
export type ModifierKey =
  | 'FUE'
  | 'DES'
  | 'CON'
  | 'INT'
  | 'SAB'
  | 'CAR'
  | 'DEF'
  | 'ATQ'
  | 'mana'
  | 'alerta'
  | 'comunicacion'
  | 'manipulacion'
  | 'subterfugio'
  | 'supervivencia'
  | 'erudicion'
  | 'instinto'

export type TalentModifiers = Partial<Record<ModifierKey, number>>

export const TALENT_MODIFIERS: Record<string, TalentModifiers> = {
  // Raza Enano
  'diplomacia-dorada': { CAR: 1 },
  'sentido-subterraneo': { instinto: 1, alerta: 1 },
  // estirpe-legendaria: elección FUE o DEF - omitir
  // maestria-forja: no mods numéricos

  // Raza Elfo
  'ojos-halcon': { alerta: 1 },
  'sabiduria-ancestral': { SAB: 1, manipulacion: 1 },
  // pies-zorro, escape-serpiente: situacionales

  // Raza Humano
  'espiritu-inquebrantable': { FUE: 1, CON: 1, DEF: 1, DES: 1 },
  'lider-nato': { comunicacion: 2, CAR: 2, INT: 1 },
  'todo-terreno': { supervivencia: 2, instinto: 1 },
  'genio-cuna': { INT: 2, SAB: 1 },

  // Raza Salamandras
  'adaptacion-anfibia': { FUE: 1, DES: 1, CON: 1, INT: 1, SAB: 1, CAR: 1 },
  'sanacion-acuatica': { SAB: 1, INT: 1 },
  // regeneracion-vivida, maestro-camuflaje: situacionales

  // Raza Ranamanos
  'agilidad-anfibia': { DES: 1 },
  'superviviente-pantano': { supervivencia: 2, alerta: 1, instinto: 1 },
  // maestro-oficios: +1 todos mods de clase (complejo)
  // gloton-voraz: no mods

  // Raza Aeriano
  'aura-autoridad': { CAR: 1, comunicacion: 1, manipulacion: 1 },
  'dominacion-aerea': { ATQ: 1, FUE: 1, DES: 1 },
  // ingeniero-celestial, control-aereo: situacionales

  // Clase Guerrero
  'maestria-armas': { ATQ: 1 },
  'escudo-protector': { DEF: 1, CON: 1 },
  'furia-batalla': { FUE: 1, DES: 1 },

  // Clase Ladrón
  'maestro-sigilo': { subterfugio: 2 },
  // guantes-blancos, parkour: situacionales

  // Clase Bardo
  'encanto-melodico': { manipulacion: 2, CAR: 2 },
  'mente-aguda': { instinto: 1, INT: 1 },
  // historias-inspiradoras: situacional

  // Clase Hechicero
  'sabiduria-magica': { alerta: 1, instinto: 1 },
  'reserva-esencia': { mana: 5 },
  // concentracion: duplica INT y MAN en combate

  // Clase Cazarrecompensas
  'rastreador-incansable': { CON: 1, DES: 1, supervivencia: 2 },
  'negociador-contratos': { CAR: 2, comunicacion: 1 },
  // superviviente-letal: situacional
}

export function getTalentModifiers(talentId: string): TalentModifiers | undefined {
  return TALENT_MODIFIERS[talentId]
}
