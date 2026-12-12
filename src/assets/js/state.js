let jugador;
let enemigo;
let isBattleOver = false;

export function getJugador() {
  return jugador;
}

export function setJugador(pokemon) {
  jugador = pokemon;
}

export function getEnemigo() {
  return enemigo;
}

export function setEnemigo(pokemon) {
  enemigo = pokemon;
}

export function getIsBattleOver() {
  return isBattleOver;
}

export function setIsBattleOver(value) {
  isBattleOver = value;
}
