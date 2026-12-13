import './src/assets/css/style.css';
import './src/assets/css/typeColors.css';
import './src/assets/css/animations.css';
import pokemonTheme from '/public/audio/music/theme.mp3';
import { getPokemon } from './src/assets/js/getPokemon.js';
import { particulas } from './src/assets/js/particulas.js';
import { audio_config } from './src/assets/js/audio_config.js';
import { change_title } from './src/assets/js/change_title.js';
import { display_menu, SetAttacksToMenu } from './src/assets/js/display_menu.js';
import Pokemon from './src/assets/js/classPokemon.js';
import { setJugador, setEnemigo, setIsBattleOver, getJugador } from './src/assets/js/state.js';
import { setupUIForBattle, animarTexto, toggleControls } from './src/assets/js/ui.js';
import { ejecutarTurno } from './src/assets/js/battle.js';

// --- Initialization ---
export const iniciar = async () => {
  toggleControls(false);
  animarTexto('Buscando Pokémon...', 25);
  try {
    const pokemonData = await getPokemon();
    setJugador(new Pokemon(pokemonData[0]));
    setEnemigo(new Pokemon(pokemonData[1]));
    // Rellenar el menú ANTES de activar los controles al final del setup
    SetAttacksToMenu(getJugador().movimientos, ejecutarTurno);
    await setupUIForBattle();
  } catch (error) {
    console.warn(error);
    await animarTexto('Sin conexión. Reintentando...');
    setTimeout(iniciar, 1200);
  }
};

// --- Event Listeners ---
window.addEventListener('DOMContentLoaded', () => {
  particulas();
  audio_config();
  iniciar();
  change_title();
  display_menu();
  document.getElementById('audio').src = pokemonTheme;
});

document.getElementById('huir').addEventListener('click', async () => {
  if (!document.getElementById('luchar').disabled) {
    await animarTexto("¡Has huido de la batalla!");
    setIsBattleOver(true);
    toggleControls(false);
    setTimeout(iniciar, 1200);
  }
});

