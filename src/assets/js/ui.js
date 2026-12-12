import { getJugador, getEnemigo, setIsBattleOver } from './state.js';
import { TIPO_ATAQUE_MAP } from './constants.js';

// --- DOM Elements ---
const pokemon_enemigo_nombre = document.getElementById('pokemon_enemigo_nombre');
const pokemon_jugador_nombre = document.getElementById('pokemon_jugador_nombre');
export const pokemon_enemigo_sprite = document.getElementById('pokemon_enemigo_sprite');
export const pokemon_jugador_sprite = document.getElementById('pokemon_jugador_sprite');
const vida_jugador_texto = document.getElementById('vida_jugador');
const vida_jugador_maxima = document.getElementById('vida_jugador_maxima');
const barra_vida_jugador = document.querySelector('.stats_jugador .vida');
const barra_vida_enemigo = document.querySelector('.stats_enemigo .vida');
const special_attack_player = document.getElementById('special_attack_player');
const special_attack_enemy = document.getElementById('special_attack_enemy');
const texto_pantalla = document.getElementById('texto-pantalla');
const huir = document.getElementById('huir');
const luchar = document.getElementById('luchar');
const controles = document.querySelector('.controles');

// --- UI Control ---

let typingTimeout;

/**
 * Anima el texto en la pantalla letra por letra.
 * @param {string} text - El texto a animar.
 * @param {number} delay - El retraso entre cada letra en milisegundos.
 * @returns {Promise<void>} - Una promesa que se resuelve cuando la animación termina.
 */
export function animarTexto(text, delay = 50) {
  return new Promise(resolve => {
    texto_pantalla.innerText = '';
    let i = 0;
    if (typingTimeout) clearTimeout(typingTimeout);

    function type() {
      if (i < text.length) {
        texto_pantalla.innerText += text.charAt(i);
        i++;
        typingTimeout = setTimeout(type, delay);
      } else {
        resolve();
      }
    }
    type();
  });
}

/**
 * Habilita o deshabilita los botones de control (Luchar, Huir).
 * @param {boolean} enabled - `true` para habilitar, `false` para deshabilitar.
 */
export function toggleControls(enabled) {
  luchar.disabled = !enabled;
  huir.disabled = !enabled;
  controles.style.pointerEvents = enabled ? 'auto' : 'none';
  controles.style.opacity = enabled ? '1' : '0.75';
}

/**
 * Reproduce un efecto de sonido.
 * @param {string} soundFile - La ruta al archivo de audio.
 */
export function playSoundEffect(soundFile) {
  const audio = new Audio(soundFile);
  audio.volume = 0.2; // Volumen más bajo para no solapar la música
  audio.play();
}

/**
 * Reproduce la animación de ataque especial.
 * @param {string} tipoAtaque - El tipo del ataque (ej. 'fuego', 'agua').
 * @param {string} attackerRole - 'player' o 'enemy' para posicionar la animación.
 */
export function reproducirAnimacionAtaque(tipoAtaque, attackerRole) {
  const specialAttackDiv = attackerRole === 'player' ? special_attack_player : special_attack_enemy;
  const imgArriba = specialAttackDiv.querySelector('.special_attack_arriba');
  const imgAbajo = specialAttackDiv.querySelector('.special_attack_abajo');

  const svgPath = `/ataque_especial/${TIPO_ATAQUE_MAP[tipoAtaque]}.svg`;
  imgArriba.src = svgPath;
  imgAbajo.src = svgPath;

  specialAttackDiv.classList.remove('hidden');
  specialAttackDiv.classList.add(attackerRole === 'player' ? 'special_attack_player_animation' : 'special_attack_enemy_animation');

  // La animación dura 1 segundo (0.25s * 4 repeticiones)
  setTimeout(() => {
    specialAttackDiv.classList.remove(attackerRole === 'player' ? 'special_attack_player_animation' : 'special_attack_enemy_animation');
    specialAttackDiv.classList.add('hidden');
  }, 1000); // 1 segundo para asegurar que termine
}

/**
 * Muestra un mensaje en la pantalla sobre la efectividad de un ataque.
 * @param {number} efectividad - El multiplicador de efectividad del ataque.
 */
export async function mostrarMensajeEfectividad(efectividad) {
  if (efectividad > 1) {
    await animarTexto("¡Es súper efectivo!");
    await new Promise(resolve => setTimeout(resolve, 1000));
  } else if (efectividad < 1 && efectividad > 0) {
    await animarTexto("No es muy efectivo...");
    await new Promise(resolve => setTimeout(resolve, 1000));
  } else if (efectividad === 0) {
    await animarTexto("No tiene efecto...");
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

/**
 * Actualiza los elementos de la UI que cambian durante la batalla (vida, texto).
 */
export function actualizarUI() {
  const jugador = getJugador();
  const enemigo = getEnemigo();
  if (!jugador || !enemigo) return;

  // Actualizar texto de vida
  vida_jugador_texto.textContent = jugador.hp;

  // Actualizar barras de vida
  const porcentajeVidaJugador = (jugador.hp / jugador.maxHp) * 100;
  barra_vida_jugador.style.width = `${porcentajeVidaJugador}%`;

  const porcentajeVidaEnemigo = (enemigo.hp / enemigo.maxHp) * 100;
  barra_vida_enemigo.style.width = `${porcentajeVidaEnemigo}%`;

  // Cambiar color de la barra de vida según el porcentaje
  [barra_vida_jugador, barra_vida_enemigo].forEach((barra, index) => {
    const pokemon = index === 0 ? jugador : enemigo;
    const porcentaje = (pokemon.hp / pokemon.maxHp) * 100;
    if (porcentaje < 20) {
      barra.style.backgroundColor = 'var(--vida-rojo)';
    } else if (porcentaje < 50) {
      barra.style.backgroundColor = 'var(--vida-naranja)';
    } else {
      barra.style.backgroundColor = 'var(--vida-verde)';
    }
  });
}

/**
 * Configura la UI al inicio de una nueva batalla.
 */
export async function setupUIForBattle() {
  const jugador = getJugador();
  const enemigo = getEnemigo();
  if (!jugador || !enemigo) return;

  // 1. Ocultar sprites con la clase 'sprite-hidden' y limpiar animaciones
  pokemon_jugador_sprite.classList.add('sprite-hidden');
  pokemon_enemigo_sprite.classList.add('sprite-hidden');
  pokemon_jugador_sprite.classList.remove('slide-down-scale-out', 'slide-in-left', 'slide-in-right');
  pokemon_enemigo_sprite.classList.remove('slide-down-scale-out', 'slide-in-left', 'slide-in-right');
  
  // Actualizar nombres y vida
  pokemon_enemigo_nombre.textContent = enemigo.nombre;
  pokemon_jugador_nombre.textContent = jugador.nombre;
  vida_jugador_texto.textContent = jugador.hp;
  vida_jugador_maxima.textContent = jugador.maxHp;
  
  // Resetear barras de vida
  barra_vida_jugador.style.width = '100%';
  barra_vida_enemigo.style.width = '100%';
  barra_vida_jugador.style.backgroundColor = 'var(--vida-verde)';
  barra_vida_enemigo.style.backgroundColor = 'var(--vida-verde)';

  await animarTexto(`${jugador.nombre} VS ${enemigo.nombre}`);

  // 2. Esperar a que las imágenes se carguen
  const cargaJugador = new Promise(resolve => {
    pokemon_jugador_sprite.onload = () => resolve();
    pokemon_jugador_sprite.onerror = () => resolve(); // No bloquear en caso de error
    pokemon_jugador_sprite.src = jugador.shiny ? jugador.sprites.back_shiny : jugador.sprites.back;
  });
  const cargaEnemigo = new Promise(resolve => {
    pokemon_enemigo_sprite.onload = () => resolve();
    pokemon_enemigo_sprite.onerror = () => resolve(); // No bloquear en caso de error
    pokemon_enemigo_sprite.src = enemigo.sprites.front;
  });

  await Promise.all([cargaJugador, cargaEnemigo]);

  // 3. Quitar la clase para mostrar los sprites y luego animarlos
  pokemon_jugador_sprite.classList.remove('sprite-hidden');
  pokemon_enemigo_sprite.classList.remove('sprite-hidden');
  
  // 4. Función para limpiar las clases de animación cuando terminen
  const onAnimationEnd = (event) => {
    event.target.classList.remove('slide-in-left', 'slide-in-right');
    event.target.removeEventListener('animationend', onAnimationEnd);
  };

  // 5. Añadir listeners para la limpieza
  pokemon_jugador_sprite.addEventListener('animationend', onAnimationEnd);
  pokemon_enemigo_sprite.addEventListener('animationend', onAnimationEnd);

  // 6. Aplicar animación de entrada
  pokemon_jugador_sprite.classList.add('slide-in-left');
  pokemon_enemigo_sprite.classList.add('slide-in-right');

  toggleControls(true);
  setIsBattleOver(false);
  await animarTexto(`¿Qué debería hacer ${jugador.nombre}?`);
}

