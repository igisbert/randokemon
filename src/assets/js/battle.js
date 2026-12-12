import {
  getJugador,
  getEnemigo,
  getIsBattleOver,
  setIsBattleOver,
} from "./state.js"
import {
  pokemon_jugador_sprite,
  pokemon_enemigo_sprite,
  animarTexto,
  mostrarMensajeEfectividad,
  reproducirAnimacionAtaque,
  playSoundEffect,
  actualizarUI,
  toggleControls,
} from "./ui.js"
import { COMBATE_MOVE } from "./constants.js"
import { iniciar } from "/main.js"
import { SetAttacksToMenu } from "./display_menu.js"

async function realizarAtaque(atacante, defensor, movimiento) {
  const rolAtacante = atacante === getJugador() ? "player" : "enemy"
  const spriteAtacante =
    rolAtacante === "player" ? pokemon_jugador_sprite : pokemon_enemigo_sprite
  const spriteDefensor =
    rolAtacante === "player" ? pokemon_enemigo_sprite : pokemon_jugador_sprite

  // 1. Calcular el resultado del ataque (antes de animaciones)
  const resultadoAtaque = atacante.atacar(defensor, movimiento)
  await animarTexto(`${atacante.nombre} usó ${movimiento.nombre}!`)

  if (resultadoAtaque.efectividad === 0) {
    await mostrarMensajeEfectividad(0)
    return false
  }

  if (resultadoAtaque.fallo) {
    await animarTexto("¡El ataque ha fallado!")
    return false // El ataque falló, no hay más acciones en este ataque
  }

  // Si el ataque no falló, proceder con animaciones y daño
  // 1. Animación de ataque y sonido
  if (movimiento.tipo_dano === "physical") {
    playSoundEffect("/audio/phisic.mp3")
    spriteAtacante.classList.add("attack_animation")
    await new Promise((resolve) => setTimeout(resolve, 300))
    spriteAtacante.classList.remove("attack_animation")
  } else {
    const specialSounds = ["/audio/special.mp3", "/audio/special2.mp3"]
    const randomSpecialSound =
      specialSounds[Math.floor(Math.random() * specialSounds.length)]
    playSoundEffect(randomSpecialSound)
    reproducirAnimacionAtaque(movimiento.tipo, rolAtacante)
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }

  // 2. Aplicar daño (ahora que sabemos que no falló)
  defensor.recibirDano(resultadoAtaque.dano)

  if (resultadoAtaque.critico) {
    await animarTexto("¡Golpe crítico!")
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  await mostrarMensajeEfectividad(resultadoAtaque.efectividad)

  // 3. Daño de retroceso para "Combate"
  if (movimiento === COMBATE_MOVE) {
    const recoilDamage = Math.floor(atacante.maxHp / 4)
    atacante.recibirDano(recoilDamage)
    await animarTexto(`${atacante.nombre} recibió daño de retroceso!`)
    // Animación de daño para el jugador
    spriteAtacante.classList.add("recive_dmg")
    await new Promise((resolve) => setTimeout(resolve, 400))
    spriteAtacante.classList.remove("recive_dmg")
  }

  // 4. Animación de daño para el defensor
  spriteDefensor.classList.add("recive_dmg")
  await new Promise((resolve) => setTimeout(resolve, 400))
  spriteDefensor.classList.remove("recive_dmg")

  // 5. Actualizar UI y esperar animación de la barra de vida
  vibrate(resultadoAtaque.critico)
  actualizarUI()

  await new Promise((resolve) => setTimeout(resolve, 500))

  // 6. Comprobar si el defensor fue derrotado
  if (defensor.hp <= 0) {
    spriteDefensor.classList.add("slide-down-scale-out")
    await new Promise((resolve) => setTimeout(resolve, 1200))
    await animarTexto(`${defensor.nombre} ha sido derrotado!`)
    setIsBattleOver(true)
    if (defensor === getEnemigo()) {
      await animarTexto("¡Has ganado el combate!")
    } else {
      await animarTexto("¡Has perdido el combate!")
    }
    setTimeout(iniciar, 2000)
    return true // Indicar que la batalla terminó
  }

  return false // Indicar que la batalla continúa
}

/**
 * Contiene la lógica de un turno de batalla completo (jugador y enemigo).
 * @param {object} movimiento - El movimiento seleccionado por el jugador.
 */
export async function ejecutarTurno(movimiento) {
  if (getIsBattleOver()) return

  toggleControls(false)

  const jugador = getJugador()
  const enemigo = getEnemigo()

  // Determinar movimientos
  const jugadorSinPP = jugador.movimientos.every((move) => move.pp <= 0)
  const movimientoJugador = jugadorSinPP ? COMBATE_MOVE : movimiento

  const enemigoSinPP = enemigo.movimientos.every((move) => move.pp <= 0)
  const ataqueEnemigo = enemigoSinPP
    ? COMBATE_MOVE
    : enemigo.movimientos[
        Math.floor(Math.random() * enemigo.movimientos.length)
      ]

  // Determinar el orden de ataque
  let primero, segundo
  if (jugador.velocidad > enemigo.velocidad) {
    primero = {
      atacante: jugador,
      defensor: enemigo,
      movimiento: movimientoJugador,
    }
    segundo = {
      atacante: enemigo,
      defensor: jugador,
      movimiento: ataqueEnemigo,
    }
  } else if (enemigo.velocidad > jugador.velocidad) {
    primero = {
      atacante: enemigo,
      defensor: jugador,
      movimiento: ataqueEnemigo,
    }
    segundo = {
      atacante: jugador,
      defensor: enemigo,
      movimiento: movimientoJugador,
    }
  } else {
    // Empate de velocidad
    if (Math.random() < 0.5) {
      primero = {
        atacante: jugador,
        defensor: enemigo,
        movimiento: movimientoJugador,
      }
      segundo = {
        atacante: enemigo,
        defensor: jugador,
        movimiento: ataqueEnemigo,
      }
    } else {
      primero = {
        atacante: enemigo,
        defensor: jugador,
        movimiento: ataqueEnemigo,
      }
      segundo = {
        atacante: jugador,
        defensor: enemigo,
        movimiento: movimientoJugador,
      }
    }
  }

  // Ejecutar primer ataque
  let batallaTerminada = await realizarAtaque(
    primero.atacante,
    primero.defensor,
    primero.movimiento
  )
  if (batallaTerminada) return

  // Pausa entre turnos
  await new Promise((resolve) => setTimeout(resolve, 1500))

  // Ejecutar segundo ataque
  batallaTerminada = await realizarAtaque(
    segundo.atacante,
    segundo.defensor,
    segundo.movimiento
  )
  if (batallaTerminada) return

  // Habilitar controles para el siguiente turno
  await new Promise((resolve) => setTimeout(resolve, 1500))
  actualizarUI()
  SetAttacksToMenu(jugador.movimientos, ejecutarTurno)
  toggleControls(true)
  await animarTexto(`¿Qué debería hacer ${jugador.nombre}?`)
}

function vibrate(isCritical) {
  if ("vibrate" in navigator) {
    const duration = isCritical ? 600 : 300
    navigator.vibrate(duration)
  }
}
