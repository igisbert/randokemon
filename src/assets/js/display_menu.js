import { COMBATE_MOVE } from "./constants.js";

const tiposPokemon = {
  normal: 'Normal',
  fire: 'Fuego',
  water: 'Agua',
  electric: 'Eléctrico',
  grass: 'Planta',
  ice: 'Hielo',
  fighting: 'Lucha',
  poison: 'Veneno',
  ground: 'Tierra',
  flying: 'Volador',
  psychic: 'Psíquico',
  bug: 'Bicho',
  rock: 'Roca',
  ghost: 'Fantasma',
  dragon: 'Dragón',
  dark: 'Siniestro',
  steel: 'Acero',
  fairy: 'Hada'
};

const tipoDanoTexto = {
  physical: 'Físico',
  special: 'Especial',
  status: 'Estado' // Aunque no se usen, es bueno tenerlo
};

const menu_ataques = document.getElementById("menu_movimientos");
const luchar = document.getElementById("luchar");
const cerrar_menu_movimientos = document.getElementById("cerrar_menu_movimientos");

export function display_menu() {
  luchar.addEventListener("click", () => {
    // Nunca abrir el menú sin ataques cargados (p. ej. durante la carga inicial)
    if (luchar.disabled) return;
    if (!menu_ataques.querySelector(".menu_movimientos_body")?.children.length) return;
    menu_ataques.classList.remove("hidden");
    menu_ataques.classList.toggle("slide-out");
    menu_ataques.classList.toggle("slide-in");
  });
  cerrar_menu_movimientos.addEventListener("click", () => {
    menu_ataques.classList.remove("slide-in");
    menu_ataques.classList.add("slide-out");
  });
}

/**
 * Crea y muestra los botones de ataque para un Pokémon.
 * @param {object[]} moves - La lista de movimientos del Pokémon.
 * @param {function} onAttackSelected - La función (callback) a ejecutar cuando se selecciona un ataque.
 */
export function SetAttacksToMenu(moves, onAttackSelected) {
  const container = document.querySelector(".menu_movimientos_body");
  // Limpiamos el contenedor por si había ataques de un Pokémon anterior
  container.innerHTML = '';

  // Sin PP en ningún movimiento, el menú se queda solo con Combate,
  // como el Struggle de los juegos originales.
  const movimientosVisibles = moves.every((move) => move.pp <= 0) ? [COMBATE_MOVE] : moves;

  movimientosVisibles.forEach(move => {
    const card = document.createElement('div');
    card.classList.add('pokemon-attack');

    // Botón principal: tocarlo lanza el ataque.
    const attackButton = document.createElement('button');
    attackButton.type = 'button';
    attackButton.classList.add('attack-main');
    if (move.pp <= 0) attackButton.disabled = true;
    attackButton.innerHTML = `
      <span class="attack-name">${move.nombre}</span>
      <span class="attack-details">
        <span class="attack-power">Potencia: ${move.poder || '??'}</span>
        <span class="attack-uses">Usos: <span>${move === COMBATE_MOVE ? '∞' : move.pp}</span></span>
      </span>
    `;
    attackButton.addEventListener('click', () => {
      onAttackSelected(move);
      // Ocultamos el menú después de seleccionar un ataque
      menu_ataques.classList.add("hidden");
      menu_ataques.classList.remove("slide-in");
      menu_ataques.classList.add("slide-out");
    });

    // Botón de información: tocarlo muestra el tooltip sin lanzar el ataque.
    // Pensado para móvil, donde no existe el hover.
    const infoButton = document.createElement('button');
    infoButton.type = 'button';
    infoButton.classList.add(
      'type-circle',
      'icon',
      move.tipo,
      move.tipo_dano === 'physical' ? 'type-type-phisic' : 'type-type-special'
    );
    infoButton.setAttribute(
      'aria-label',
      `Ver tipo del movimiento ${move.nombre}`
    );
    infoButton.setAttribute('aria-expanded', 'false');
    infoButton.innerHTML = `
      <span class="attack-tooltip">
        ${tiposPokemon[move.tipo] || '???'} / ${tipoDanoTexto[move.tipo_dano] || '??'}<br />
        Precisión: ${move === COMBATE_MOVE ? '—' : (move.precision ?? '??')}
      </span>
    `;
    infoButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const alreadyOpen = infoButton.classList.contains('show-tooltip');
      // Cerrar los demás tooltips abiertos
      container.querySelectorAll('.icon.show-tooltip').forEach((other) => {
        other.classList.remove('show-tooltip', 'tooltip-above');
        other.setAttribute('aria-expanded', 'false');
      });
      if (!alreadyOpen) {
        // Si no hay hueco debajo en la pantalla, el tooltip se abre hacia arriba
        const rect = infoButton.getBoundingClientRect();
        const espacioDebajo = window.innerHeight - rect.bottom;
        infoButton.classList.toggle('tooltip-above', espacioDebajo < 96);
        infoButton.classList.add('show-tooltip');
        infoButton.setAttribute('aria-expanded', 'true');
      }
    });

    const row = document.createElement('div');
    row.classList.add('attack-row');
    row.append(infoButton, attackButton);
    card.appendChild(row);
    container.appendChild(card);
  });
}
