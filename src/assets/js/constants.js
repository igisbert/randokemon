export const COMBATE_MOVE = {
  nombre: 'Combate',
  poder: 50, // Poder base de Combate
  tipo: 'normal', // Tipo normal
  pp: 1, // Se usa una vez por turno, no se agota
  tipo_dano: 'physical', // Combate es físico
  prioridad: 0,
};

export const TIPO_ATAQUE_MAP = {
  'normal': 'normal',
  'fire': 'fuego',
  'water': 'agua',
  'electric': 'electrico',
  'grass': 'planta',
  'ice': 'hielo',
  'fighting': 'lucha',
  'poison': 'veneno',
  'ground': 'tierra',
  'flying': 'volador',
  'psychic': 'psiquico',
  'bug': 'bicho',
  'rock': 'roca',
  'ghost': 'fantasma',
  'dragon': 'dragon',
  'dark': 'siniestro',
  'steel': 'acero',
  'fairy': 'hada'
};
