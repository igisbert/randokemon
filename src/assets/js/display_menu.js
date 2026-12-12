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

  moves.forEach(move => {
    const button = document.createElement('button');
    button.classList.add('pokemon-attack');
    
    // Deshabilitar el botón si no quedan PP
    if (move.pp <= 0) {
      button.disabled = true;
    }

    button.innerHTML = `
      <div class="attack-type">
        <div class="type-circle icon ${move.tipo} ${move.tipo_dano === 'physical' ? 'type-type-phisic' : 'type-type-special'}">
          <span>${tiposPokemon[move.tipo] || '???'} / ${tipoDanoTexto[move.tipo_dano] || '??'}</span>
        </div>
        <p class="attack-name">${move.nombre}</p>
      </div>
      <div class="attack-details">
        <p class="attack-power">Potencia: ${move.poder || '??'}</p>
        <p class="attack-uses">Usos: <span>${move.pp}</span></p>
      </div>
    `;

    // Añadimos el listener que llamará al callback con el movimiento seleccionado
    button.addEventListener('click', () => {
      onAttackSelected(move);
      // Ocultamos el menú después de seleccionar un ataque
      menu_ataques.classList.add("hidden");
      menu_ataques.classList.remove("slide-in");
      menu_ataques.classList.add("slide-out");
    });

    container.appendChild(button);
  });
}
