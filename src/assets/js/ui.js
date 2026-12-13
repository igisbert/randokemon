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
const barra_vida_jugador_ghost = document.querySelector('.stats_jugador .vida-ghost');
const barra_vida_enemigo_ghost = document.querySelector('.stats_enemigo .vida-ghost');
const pantalla = document.querySelector('.pantalla');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let hpJugadorMostrado = null;
let hpAnimacionId = null;

const TYPE_COLORS = {
  normal: '#cbcbc9', fire: '#ff9c54', water: '#4e90d5', electric: '#ffd23f',
  grass: '#6cb54a', ice: '#6dd3f5', fighting: '#b95948', poison: '#a25c9f',
  ground: '#d97746', flying: '#a1bbec', psychic: '#f87c7a', bug: '#92bc2c',
  rock: '#c8b58e', ghost: '#5f6dbc', dragon: '#6f35fc', dark: '#8a7a6a',
  steel: '#5c756e', fairy: '#ec8fef',
};
const special_attack_player = document.getElementById('special_attack_player');
const special_attack_enemy = document.getElementById('special_attack_enemy');
const texto_pantalla = document.getElementById('texto-pantalla');
const huir = document.getElementById('huir');
const luchar = document.getElementById('luchar');
const controles = document.querySelector('.controles');

// --- UI Control ---

let typingState = null;

/**
 * Anima el texto en la pantalla letra por letra.
 * @param {string} text - El texto a animar.
 * @param {number} delay - El retraso entre cada letra en milisegundos.
 * @returns {Promise<void>} - Una promesa que se resuelve cuando la animación termina.
 */

export function animarTexto(text, delay = 32) {
  return new Promise(resolve => {
    if (typingState?.timeout) clearTimeout(typingState.timeout);
    texto_pantalla.innerText = '';
    let i = 0;

    const state = {
      timeout: null,
      finish: () => {
        if (typingState !== state) return;
        clearTimeout(state.timeout);
        texto_pantalla.innerText = text;
        typingState = null;
        resolve();
      },
    };
    typingState = state;

    function type() {
      if (typingState !== state) return;
      if (i < text.length) {
        texto_pantalla.innerText += text.charAt(i);
        i++;
        state.timeout = setTimeout(type, delay);
      } else {
        state.finish();
      }
    }
    type();
  });
}

// Tocar la caja de texto lo muestra entero al momento, sin esperar letra a letra.
texto_pantalla.addEventListener('pointerdown', () => typingState?.finish());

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
export function playSoundEffect(soundFile, volume = 0.2, playbackRate = 1) {
  const audio = new Audio(soundFile);
  audio.volume = volume; // Volumen más bajo para no solapar la música
  audio.playbackRate = playbackRate;
  audio.play().catch(() => {});
  return audio;
}

/**
 * Reproduce el grito de un Pokémon.
 * @param {object} pokemon - El Pokémon cuyo grito se quiere reproducir.
 * @param {number} playbackRate - Velocidad de reproducción (más grave al desmayarse).
 */
export function reproducirLlanto(pokemon, playbackRate = 1) {
  if (!pokemon?.llanto) return;
  playSoundEffect(pokemon.llanto, 0.22, playbackRate);
}

/**
 * Sacude la pantalla principal (impactos fuertes y críticos).
 * @param {number} intensidad - Multiplicador de la fuerza de la sacudida.
 */
export function sacudirPantalla(intensidad = 1) {
  if (!pantalla || reducedMotion) return;
  const fuerza = 4 * intensidad;
  pantalla.animate(
    [
      { transform: 'translate(0, 0)' },
      { transform: `translate(${fuerza}px, ${-fuerza / 2}px)` },
      { transform: `translate(${-fuerza}px, ${fuerza / 3}px)` },
      { transform: `translate(${fuerza / 2}px, ${fuerza / 4}px)` },
      { transform: 'translate(0, 0)' },
    ],
    { duration: 190, easing: 'ease-out' }
  );
}

/**
 * Muestra el número de daño flotando sobre el Pokémon golpeado.
 * @param {HTMLElement} sprite - El sprite del defensor.
 * @param {number} dano - La cantidad de daño infligida.
 * @param {object} resultado - Resultado del ataque (crítico, efectividad).
 */
export function mostrarNumeroDano(sprite, dano, resultado = {}) {
  const rect = sprite.getBoundingClientRect();
  const el = document.createElement('span');
  el.className =
    'damage-number' +
    (resultado.critico
      ? ' damage-number--crit'
      : resultado.efectividad > 1
        ? ' damage-number--super'
        : resultado.efectividad < 1 && resultado.efectividad > 0
          ? ' damage-number--weak'
          : '');
  el.textContent = `-${dano}`;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + rect.height / 3}px`;
  document.body.appendChild(el);

  const subida = resultado.critico ? 76 : 52;
  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -110%) scale(1.18)', opacity: 1, offset: 0.25 },
      { transform: `translate(-50%, calc(-50% - ${subida}px)) scale(1)`, opacity: 0 },
    ],
    { duration: resultado.critico ? 900 : 720, easing: 'ease-out' }
  ).onfinish = () => el.remove();
}

/**
 * Muestra la cantidad curada flotando sobre el Pokémon que se cura.
 * @param {HTMLElement} sprite - El sprite del Pokémon curado.
 * @param {number} cantidad - La cantidad de HP recuperada.
 */
export function mostrarNumeroCuracion(sprite, cantidad) {
  const rect = sprite.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'damage-number damage-number--heal';
  el.textContent = `+${cantidad}`;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + rect.height / 3}px`;
  document.body.appendChild(el);

  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -110%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, calc(-50% - 44px)) scale(1)', opacity: 0 },
    ],
    { duration: 750, easing: 'ease-out' }
  ).onfinish = () => el.remove();
}

/**
 * Explosión de partículas sobre el sprite golpeado, tintadas por el tipo del movimiento.
 * @param {HTMLElement} sprite - El sprite que recibe el impacto.
 * @param {string} tipo - El tipo del movimiento usado.
 * @param {number} cantidad - Número de partículas.
 */
export function lanzarParticulasImpacto(sprite, tipo, cantidad = 12) {
  if (reducedMotion) return;
  const rect = sprite.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const color = TYPE_COLORS[tipo] || '#ffffff';

  for (let i = 0; i < cantidad; i++) {
    const particle = document.createElement('span');
    particle.className = 'particle-impact';
    const size = 4 + Math.random() * 7;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${cx}px`;
    particle.style.top = `${cy}px`;
    particle.style.background = i % 3 === 0 ? '#ffffff' : color;
    particle.style.color = color;
    document.body.appendChild(particle);

    const angle = Math.random() * Math.PI * 2;
    const distance = 28 + Math.random() * 70;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance + 16;

    particle.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2)`,
          opacity: 0,
        },
      ],
      { duration: 420 + Math.random() * 280, easing: 'ease-out' }
    ).onfinish = () => particle.remove();
  }
}

/**
 * Lanza el proyectil de un ataque especial desde el atacante hasta el defensor.
 * La promesa se resuelve cuando el proyectil llega a su destino.
 * @param {string} tipoAtaque - El tipo del ataque (ej. 'fire').
 * @param {HTMLElement} spriteOrigen - El sprite del atacante.
 * @param {HTMLElement} spriteDestino - El sprite del defensor.
 */
function efectoProyectil(tipoAtaque, spriteOrigen, spriteDestino) {
  return new Promise((resolve) => {
    if (reducedMotion) {
      resolve();
      return;
    }

    const origen = spriteOrigen.getBoundingClientRect();
    const destino = spriteDestino.getBoundingClientRect();
    const startX = origen.left + origen.width / 2;
    const startY = origen.top + origen.height / 2;
    const dx = destino.left + destino.width / 2 - startX;
    const dy = destino.top + destino.height / 2 - startY;

    // Esfera de energía del color del tipo (los SVG de ataque_especial son
    // olas anchas pensadas para el haz antiguo, no iconos de proyectil).
    const color = TYPE_COLORS[tipoAtaque] || '#ffffff';
    const orb = document.createElement('span');
    orb.className = 'projectile';
    orb.style.left = `${startX}px`;
    orb.style.top = `${startY}px`;
    orb.style.background = `radial-gradient(circle at 35% 35%, #ffffff 0%, ${color} 48%, ${color} 100%)`;
    orb.style.boxShadow = `0 0 18px 4px ${color}, 0 0 44px 12px ${color}66`;
    document.body.appendChild(orb);

    let finished = false;
    const terminar = () => {
      if (finished) return;
      finished = true;
      clearInterval(trailInterval);
      orb.remove();
      resolve();
    };

    // Estela: puntitos que quedan donde va pasando la esfera
    const trailInterval = setInterval(() => {
      const rect = orb.getBoundingClientRect();
      if (!rect.width) return;
      const dot = document.createElement('span');
      dot.className = 'projectile-trail';
      const size = 7 + Math.random() * 8;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${rect.left + rect.width / 2}px`;
      dot.style.top = `${rect.top + rect.height / 2}px`;
      dot.style.background = color;
      dot.style.boxShadow = `0 0 10px 2px ${color}`;
      document.body.appendChild(dot);
      dot.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.85 },
          { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
        ],
        { duration: 320, easing: 'ease-out' }
      ).onfinish = () => dot.remove();
      setTimeout(() => dot.remove(), 400);
    }, 45);

    orb.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.55)', opacity: 0.5 },
        {
          transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.55 - 36}px)) scale(1.15)`,
          opacity: 1,
          offset: 0.55,
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.95)`,
          opacity: 0.95,
        },
      ],
      { duration: 620, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' }
    ).onfinish = terminar;

    setTimeout(terminar, 720);
  });
}

/**
 * Haz de energía directo del atacante al defensor, con destello al impactar.
 * @param {string} tipoAtaque - El tipo del ataque (solo da el color).
 * @param {HTMLElement} spriteOrigen - El sprite del atacante.
 * @param {HTMLElement} spriteDestino - El sprite del defensor.
 */
function efectoHaz(tipoAtaque, spriteOrigen, spriteDestino) {
  return new Promise((resolve) => {
    if (reducedMotion) {
      resolve();
      return;
    }

    const origen = spriteOrigen.getBoundingClientRect();
    const destino = spriteDestino.getBoundingClientRect();
    const startX = origen.left + origen.width / 2;
    const startY = origen.top + origen.height / 2;
    const endX = destino.left + destino.width / 2;
    const endY = destino.top + destino.height / 2;
    const dx = endX - startX;
    const dy = endY - startY;
    const distancia = Math.hypot(dx, dy);
    const angulo = (Math.atan2(dy, dx) * 180) / Math.PI;
    const color = TYPE_COLORS[tipoAtaque] || '#ffffff';

    const beam = document.createElement('span');
    beam.className = 'beam';
    beam.style.left = `${startX}px`;
    beam.style.top = `${startY - 9}px`;
    beam.style.width = `${distancia}px`;
    beam.style.background = `linear-gradient(90deg, transparent 0%, ${color} 12%, #ffffff 50%, ${color} 88%, transparent 100%)`;
    beam.style.boxShadow = `0 0 18px 3px ${color}`;
    document.body.appendChild(beam);

    const impact = document.createElement('span');
    impact.className = 'beam-impact';
    impact.style.left = `${endX}px`;
    impact.style.top = `${endY}px`;
    impact.style.background = `radial-gradient(circle, #ffffff 0%, ${color} 45%, transparent 70%)`;
    document.body.appendChild(impact);

    let finished = false;
    const terminar = () => {
      if (finished) return;
      finished = true;
      beam.remove();
      impact.remove();
      resolve();
    };

    beam.animate(
      [
        { transform: `rotate(${angulo}deg) scaleY(0.15)`, opacity: 0 },
        { transform: `rotate(${angulo}deg) scaleY(1)`, opacity: 1, offset: 0.18 },
        { transform: `rotate(${angulo}deg) scaleY(0.72)`, opacity: 0.95, offset: 0.42 },
        { transform: `rotate(${angulo}deg) scaleY(1.08)`, opacity: 1, offset: 0.62 },
        { transform: `rotate(${angulo}deg) scaleY(0.4)`, opacity: 0 },
      ],
      { duration: 620, easing: 'ease-out' }
    ).onfinish = terminar;

    impact.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0, offset: 0.55 },
        { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0.95, offset: 0.78 },
        { transform: 'translate(-50%, -50%) scale(1.8)', opacity: 0 },
      ],
      { duration: 620, easing: 'ease-out' }
    );

    setTimeout(terminar, 720);
  });
}

/**
 * Chorro continuo de partículas del atacante al defensor, con dispersión.
 * @param {string} tipoAtaque - El tipo del ataque (solo da el color).
 * @param {HTMLElement} spriteOrigen - El sprite del atacante.
 * @param {HTMLElement} spriteDestino - El sprite del defensor.
 */
function efectoChorro(tipoAtaque, spriteOrigen, spriteDestino) {
  return new Promise((resolve) => {
    if (reducedMotion) {
      resolve();
      return;
    }

    const origen = spriteOrigen.getBoundingClientRect();
    const destino = spriteDestino.getBoundingClientRect();
    const startX = origen.left + origen.width / 2;
    const startY = origen.top + origen.height / 2;
    const dx = destino.left + destino.width / 2 - startX;
    const dy = destino.top + destino.height / 2 - startY;
    const distancia = Math.hypot(dx, dy) || 1;
    const perpX = -dy / distancia;
    const perpY = dx / distancia;
    const color = TYPE_COLORS[tipoAtaque] || '#ffffff';

    // Foco brillante en el origen del chorro
    const foco = document.createElement('span');
    foco.className = 'chorro-foco';
    foco.style.left = `${startX}px`;
    foco.style.top = `${startY}px`;
    foco.style.background = `radial-gradient(circle, #ffffff 0%, ${color} 55%, transparent 72%)`;
    document.body.appendChild(foco);
    foco.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0.95 },
        { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 0.8, offset: 0.4 },
        { transform: 'translate(-50%, -50%) scale(0.7)', opacity: 0 },
      ],
      { duration: 560, easing: 'ease-out' }
    ).onfinish = () => foco.remove();
    setTimeout(() => foco.remove(), 650);

    const lanzarGota = () => {
      const drop = document.createElement('span');
      drop.className = 'chorro-drop';
      const size = 6 + Math.random() * 9;
      drop.style.width = `${size}px`;
      drop.style.height = `${size}px`;
      drop.style.left = `${startX}px`;
      drop.style.top = `${startY}px`;
      drop.style.background = Math.random() < 0.3 ? '#ffffff' : color;
      drop.style.boxShadow = `0 0 10px 2px ${color}`;
      document.body.appendChild(drop);

      const dispersion = (Math.random() - 0.5) * 96;
      const endX = dx + (Math.random() - 0.5) * 30 + perpX * dispersion;
      const endY = dy + (Math.random() - 0.5) * 30 + perpY * dispersion;

      drop.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0.95 },
          {
            transform: `translate(calc(-50% + ${endX * 0.55}px), calc(-50% + ${endY * 0.55 - 18}px)) scale(1)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(calc(-50% + ${endX}px), calc(-50% + ${endY}px)) scale(0.75)`,
            opacity: 0.85,
          },
        ],
        { duration: 380 + Math.random() * 180, easing: 'ease-in' }
      ).onfinish = () => drop.remove();
      setTimeout(() => drop.remove(), 650);
    };

    lanzarGota();
    const chorroInterval = setInterval(lanzarGota, 20);
    setTimeout(() => {
      clearInterval(chorroInterval);
      resolve();
    }, 700);
  });
}

/**
 * Reproduce un efecto de ataque especial elegido totalmente al azar,
 * sin tener en cuenta el movimiento ni su tipo.
 * La promesa se resuelve cuando el efecto llega al defensor.
 * @param {string} tipoAtaque - El tipo del ataque (solo da el color).
 * @param {HTMLElement} spriteOrigen - El sprite del atacante.
 * @param {HTMLElement} spriteDestino - El sprite del defensor.
 */
export function lanzarProyectil(tipoAtaque, spriteOrigen, spriteDestino) {
  const efectos = [efectoProyectil, efectoHaz, efectoChorro];
  const efecto = efectos[Math.floor(Math.random() * efectos.length)];
  return efecto(tipoAtaque, spriteOrigen, spriteDestino);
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
    await new Promise(resolve => setTimeout(resolve, 450));
  } else if (efectividad < 1 && efectividad > 0) {
    await animarTexto("No es muy efectivo...");
    await new Promise(resolve => setTimeout(resolve, 450));
  } else if (efectividad === 0) {
    await animarTexto("No tiene efecto...");
    await new Promise(resolve => setTimeout(resolve, 450));
  }
}

/**
 * Anima el contador de vida del jugador hacia su valor actual.
 * @param {number} objetivo - La vida a la que debe llegar el contador.
 */
function animarVidaTexto(objetivo) {
  if (hpAnimacionId) cancelAnimationFrame(hpAnimacionId);
  const inicio = hpJugadorMostrado ?? objetivo;
  const inicioTiempo = performance.now();
  const duracion = 450;

  const paso = (ahora) => {
    const progreso = Math.min((ahora - inicioTiempo) / duracion, 1);
    hpJugadorMostrado = Math.round(inicio + (objetivo - inicio) * progreso);
    vida_jugador_texto.textContent = hpJugadorMostrado;
    if (progreso < 1) hpAnimacionId = requestAnimationFrame(paso);
  };
  hpAnimacionId = requestAnimationFrame(paso);
}

/**
 * Actualiza los elementos de la UI que cambian durante la batalla (vida, texto).
 */
export function actualizarUI() {
  const jugador = getJugador();
  const enemigo = getEnemigo();
  if (!jugador || !enemigo) return;

  // Actualizar texto de vida (animado)
  animarVidaTexto(jugador.hp);

  // Actualizar barras de vida, con la estela marcando el daño recibido
  const porcentajeVidaJugador = (jugador.hp / jugador.maxHp) * 100;
  barra_vida_jugador.style.width = `${porcentajeVidaJugador}%`;
  if (barra_vida_jugador_ghost) barra_vida_jugador_ghost.style.width = `${porcentajeVidaJugador}%`;

  const porcentajeVidaEnemigo = (enemigo.hp / enemigo.maxHp) * 100;
  barra_vida_enemigo.style.width = `${porcentajeVidaEnemigo}%`;
  if (barra_vida_enemigo_ghost) barra_vida_enemigo_ghost.style.width = `${porcentajeVidaEnemigo}%`;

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

  // Cerrar el menú de movimientos si quedaba abierto del combate anterior
  const menu_movimientos = document.getElementById('menu_movimientos');
  if (menu_movimientos) {
    menu_movimientos.classList.add('hidden');
    menu_movimientos.classList.remove('slide-in');
    menu_movimientos.classList.add('slide-out');
  }

  // 1. Ocultar sprites con la clase 'sprite-hidden' y limpiar animaciones
  pokemon_jugador_sprite.classList.add('sprite-hidden');
  pokemon_enemigo_sprite.classList.add('sprite-hidden');
  pokemon_jugador_sprite.classList.remove('slide-down-scale-out', 'slide-in-left', 'slide-in-right', 'attack_animation', 'attack_animation_enemy', 'recive_dmg', 'dodge');
  pokemon_enemigo_sprite.classList.remove('slide-down-scale-out', 'slide-in-left', 'slide-in-right', 'attack_animation', 'attack_animation_enemy', 'recive_dmg', 'dodge');
  pokemon_jugador_sprite.style.removeProperty('--knock-x');
  pokemon_enemigo_sprite.style.removeProperty('--knock-x');
  
  // Actualizar nombres y vida
  pokemon_enemigo_nombre.textContent = enemigo.nombre;
  pokemon_jugador_nombre.textContent = jugador.nombre;
  vida_jugador_texto.textContent = jugador.hp;
  vida_jugador_maxima.textContent = jugador.maxHp;
  
  // Resetear barras de vida
  barra_vida_jugador.style.width = '100%';
  barra_vida_enemigo.style.width = '100%';
  if (hpAnimacionId) cancelAnimationFrame(hpAnimacionId);
  hpJugadorMostrado = jugador.hp;
  [barra_vida_jugador_ghost, barra_vida_enemigo_ghost].forEach((ghost) => {
    if (!ghost) return;
    ghost.style.transition = 'none';
    ghost.style.width = '100%';
    requestAnimationFrame(() => { ghost.style.transition = ''; });
  });
  barra_vida_jugador.style.backgroundColor = 'var(--vida-verde)';
  barra_vida_enemigo.style.backgroundColor = 'var(--vida-verde)';

  await animarTexto(`${jugador.nombre} VS ${enemigo.nombre}`);

  // 2. Esperar a que las imágenes se carguen.
  // Si la imagen deseada ya está cargada (misma especie que el combate
  // anterior), se resuelve al momento en vez de esperar un 'load' que
  // puede no repetirse y dejaría la partida colgada.
  const cargarSprite = (img, url) => new Promise(resolve => {
    if (!url) {
      resolve();
      return;
    }
    const destino = new URL(url, window.location.href).href;
    if ((img.currentSrc || img.src) === destino && img.complete && img.naturalWidth > 0) {
      resolve();
      return;
    }
    img.onload = () => resolve();
    img.onerror = () => resolve(); // No bloquear en caso de error
    img.src = url;
  });

  const urlJugador = jugador.shiny
    ? (jugador.sprites.back_shiny || jugador.sprites.back)
    : jugador.sprites.back;
  const cargaJugador = cargarSprite(pokemon_jugador_sprite, urlJugador);
  const cargaEnemigo = cargarSprite(pokemon_enemigo_sprite, enemigo.sprites.front);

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

  // Gritos de entrada, escalonados
  setTimeout(() => reproducirLlanto(jugador), 250);
  setTimeout(() => reproducirLlanto(enemigo), 550);

  toggleControls(true);
  setIsBattleOver(false);
  await animarTexto(`¿Qué debería hacer ${jugador.nombre}?`);
}

