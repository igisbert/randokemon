const MAX = 251;
const API = "https://pokeapi.co/api/v2/pokemon/";
const SHINY_PROBABILITY = 10;
const NUM_POKEMON = 2;

const BANNED_MOVES = [
  // Ataques de dos turnos (carga)
  'fly', 'dig', 'solar-beam', 'dive', 'skull-bash', 'sky-attack',
  // Ataques de dos turnos (recarga)
  'hyper-beam', 'giga-impact', 'frenzy-plant', 'blast-burn', 'hydro-cannon', 'rock-wrecker',
  // Ataques de múltiples golpes (para simplificar)
  'double-slap', 'fury-attack', 'spike-cannon', 'barrage', 'fury-swipes',
  // Ataques de KO instantáneo
  'fissure', 'guillotine', 'horn-drill', 'sheer-cold',
  // Ataques de sacrificio
  'explosion', 'self-destruct',
];

/**
 * Busca los datos de un Pokémon aleatorio en la PokeAPI.
 * @returns {Promise<object>} - Una promesa que se resuelve con los datos crudos de la API.
 */
async function buscarPokemon() {
  let pokemonNumber;
  do {
    pokemonNumber = Math.floor(Math.random() * MAX + 1);
  } while (pokemonNumber === 132 || pokemonNumber === 202 || pokemonNumber === 235); // 132 es el ID de Ditto, 202 es el ID de Wobbuffet, 235 es el ID de Smeargle

  try {
    const res = await fetch(`${API}${pokemonNumber}`);
    return await res.json();
  } catch (error) {
    console.warn(error);
  }
}

/**
 * Obtiene los datos detallados de una lista de movimientos.
 * @param {object[]} lista - La lista de movimientos de la API.
 * @returns {Promise<object[]>} - Una promesa que se resuelve con una lista de objetos de movimiento limpios.
 */
async function generarMovimientos(lista) {
  // Obtener URLs para todos los movimientos
  const urls = lista.map(({ move }) => move.url);
  
  // Obtener detalles de todos los movimientos
  const datosPromises = urls.map(async (url) => {
      try {
        const res = await fetch(url);
        return res.json();
      } catch (error) {
        console.warn(`Error fetch movimientos: ${error}`);
        return null;
      }
  });

  const allMovesDetails = (await Promise.all(datosPromises)).filter(d => d !== null);

  // Filtrar solo los movimientos que tienen poder (hacen daño) y no están baneados
  const damagingMoves = allMovesDetails.filter(move => 
    move.power !== null && 
    move.power > 0 && 
    !BANNED_MOVES.includes(move.name.toLowerCase())
  );

  // Mezclar y seleccionar hasta 4 movimientos de daño
  const selectedMovesDetails = damagingMoves.sort(() => Math.random() - 0.5).slice(0, 4);

  // Mapear a un formato más limpio
  return selectedMovesDetails.map(({ names, power, accuracy, type, priority, pp, damage_class }) => ({
    nombre: names.find(name => name.language.name === 'es')?.name || names.find(name => name.language.name === 'en').name,
    poder: power,
    precision: accuracy,
    tipo: type.name,
    prioridad: priority,
    pp: pp,
    tipo_dano: damage_class.name,
  }));
}

/**
 * Determina aleatoriamente si un Pokémon es shiny.
 * @returns {boolean}
 */
function esShiny() {
  return Math.random() * 100 <= SHINY_PROBABILITY;
}

/**
 * Obtiene y estructura los datos para un número determinado de Pokémon.
 * @returns {Promise<object[]>} - Una promesa que se resuelve con una lista de objetos Pokémon listos para ser usados.
 */
export async function getPokemon() {
  let pokemon_list = [];

  for (let i = 0; i < NUM_POKEMON; i++) {
    const datos = await buscarPokemon();
    if (!datos) continue;

    const vidaExtra = Math.floor(Math.pow(Math.random(), 2) * 94);

    const pokemonData = {
      nombre: datos.name.charAt(0).toUpperCase() + datos.name.slice(1),
      sprite_front: datos.sprites.front_default,
      sprite_back: datos.sprites.back_default,
      sprite_back_shiny: datos.sprites.back_shiny,
      shiny: esShiny(),
      hp: datos.stats[0].base_stat * 2 + 110 + vidaExtra,
      ataque: datos.stats[1].base_stat,
      defensa: datos.stats[2].base_stat,
      ataque_especial: datos.stats[3].base_stat,
      defensa_especial: datos.stats[4].base_stat,
      velocidad: datos.stats[5].base_stat,
      moves: await generarMovimientos(datos.moves),
      tipos: datos.types.map(t => t.type.name),
    };
    pokemon_list.push(pokemonData);
  }
  return pokemon_list;
}
