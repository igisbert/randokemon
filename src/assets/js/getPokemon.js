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

const BATCH_SIZE = 8;
const speciesCache = new Map();
const moveCache = new Map();

function pokemonAleatorio() {
  let pokemonNumber;
  do {
    pokemonNumber = Math.floor(Math.random() * MAX + 1);
  } while (pokemonNumber === 132 || pokemonNumber === 202 || pokemonNumber === 235); // 132 es el ID de Ditto, 202 es el ID de Wobbuffet, 235 es el ID de Smeargle
  return pokemonNumber;
}

async function fetchJson(url, cache) {
  if (cache.has(url)) return cache.get(url);
  const promise = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Error ${res.status} al cargar ${url}`);
    return res.json();
  });
  cache.set(url, promise);
  try {
    return await promise;
  } catch (error) {
    cache.delete(url);
    throw error;
  }
}

/**
 * Busca los datos de un Pokémon en la PokeAPI (con caché por especie).
 * @param {number} pokemonNumber - El ID del Pokémon.
 * @returns {Promise<object>} - Una promesa que se resuelve con los datos crudos de la API.
 */
async function buscarPokemon(pokemonNumber) {
  return fetchJson(`${API}${pokemonNumber}`, speciesCache);
}

function mezclar(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Obtiene los datos detallados de una lista de movimientos.
 * @param {object[]} lista - La lista de movimientos de la API.
 * @returns {Promise<object[]>} - Una promesa que se resuelve con una lista de objetos de movimiento limpios.
 */
async function generarMovimientos(lista) {
  // Filtrar los baneados por nombre y barajar ANTES de descargar nada.
  // Así solo se piden los detalles de unos pocos movimientos por tanda.
  const candidatos = mezclar(
    lista
      .map(({ move }) => move)
      .filter((move) => !BANNED_MOVES.includes(move.name.toLowerCase()))
  );

  const seleccionados = [];

  for (let i = 0; i < candidatos.length && seleccionados.length < 4; i += BATCH_SIZE) {
    const tanda = candidatos.slice(i, i + BATCH_SIZE);
    const detalles = await Promise.all(
      tanda.map(async (move) => {
        try {
          return await fetchJson(move.url, moveCache);
        } catch (error) {
          console.warn(`Error fetch movimiento: ${error}`);
          return null;
        }
      })
    );

    for (const detalle of detalles) {
      if (seleccionados.length >= 4) break;
      // Solo movimientos que hacen daño
      if (!detalle || !(detalle.power > 0)) continue;
      const { names, power, accuracy, type, priority, pp, damage_class, meta } = detalle;
      seleccionados.push({
        nombre:
          names?.find((name) => name.language.name === 'es')?.name ||
          names?.find((name) => name.language.name === 'en')?.name ||
          'Movimiento',
        poder: power,
        precision: accuracy,
        tipo: type.name,
        prioridad: priority,
        pp: pp,
        tipo_dano: damage_class.name,
        drenaje: meta?.drain ?? 0,
      });
    }
  }

  return seleccionados;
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
  // Dos especies distintas al azar, buscadas en paralelo.
  const ids = new Set();
  while (ids.size < NUM_POKEMON) ids.add(pokemonAleatorio());

  const pokemon_list = await Promise.all(
    [...ids].map(async (id) => {
      const datos = await buscarPokemon(id);
      const vidaExtra = Math.floor(Math.pow(Math.random(), 2) * 94);

      return {
        nombre: datos.name.charAt(0).toUpperCase() + datos.name.slice(1),
        sprite_front: datos.sprites.front_default,
        sprite_back: datos.sprites.back_default,
        sprite_back_shiny: datos.sprites.back_shiny,
        shiny: esShiny(),
        llanto: datos.cries?.latest || datos.cries?.legacy || null,
        hp: datos.stats[0].base_stat * 2 + 110 + vidaExtra,
        ataque: datos.stats[1].base_stat,
        defensa: datos.stats[2].base_stat,
        ataque_especial: datos.stats[3].base_stat,
        defensa_especial: datos.stats[4].base_stat,
        velocidad: datos.stats[5].base_stat,
        moves: await generarMovimientos(datos.moves),
        tipos: datos.types.map((t) => t.type.name),
      };
    })
  );

  if (pokemon_list.length < NUM_POKEMON) {
    throw new Error('No se han podido cargar los Pokémon');
  }
  return pokemon_list;
}
