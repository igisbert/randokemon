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
  mostrarNumeroDano,
  mostrarNumeroCuracion,
  lanzarParticulasImpacto,
  lanzarProyectil,
  sacudirPantalla,
  reproducirLlanto,
  playSoundEffect,
  actualizarUI,
  toggleControls,
} from "./ui.js"
import { COMBATE_MOVE } from "./constants.js"
import { iniciar } from "/main.js"
import { SetAttacksToMenu } from "./display_menu.js"

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function realizarAtaque(atacante, defensor, movimiento) {
  const rolAtacante = atacante === getJugador() ? "player" : "enemy"
  const spriteAtacante =
    rolAtacante === "player" ? pokemon_jugador_sprite : pokemon_enemigo_sprite
  const spriteDefensor =
    rolAtacante === "player" ? pokemon_enemigo_sprite : pokemon_jugador_sprite
  // Dirección de empuje del defensor: se aleja del atacante
  const knockDefensor = rolAtacante === "player" ? "16px" : "-16px"

  // 1. Calcular el resultado del ataque (antes de animaciones)
  const resultadoAtaque = atacante.atacar(defensor, movimiento)
  await animarTexto(`${atacante.nombre} usó ${movimiento.nombre}!`)

  // Esquiva visual para fallos e inmunidades
  const esquivar = async () => {
    spriteDefensor.style.setProperty("--knock-x", rolAtacante === "player" ? "28px" : "-28px")
    spriteDefensor.classList.add("dodge")
    await esperar(280)
    spriteDefensor.classList.remove("dodge")
    spriteDefensor.style.removeProperty("--knock-x")
  }

  if (resultadoAtaque.efectividad === 0) {
    const esquiva = esquivar()
    await mostrarMensajeEfectividad(0)
    await esquiva
    return false
  }

  if (resultadoAtaque.fallo) {
    const esquiva = esquivar()
    await animarTexto("¡El ataque ha fallado!")
    await esquiva
    return false
  }

  // El momento del impacto: daño, reacción, partículas y UI a la vez
  let danoReal = 0
  const aplicarImpacto = async () => {
    const hpAntes = defensor.hp
    defensor.recibirDano(resultadoAtaque.dano)
    danoReal = hpAntes - defensor.hp
    mostrarNumeroDano(spriteDefensor, resultadoAtaque.dano, resultadoAtaque)
    lanzarParticulasImpacto(
      spriteDefensor,
      movimiento.tipo,
      resultadoAtaque.critico || resultadoAtaque.efectividad > 1 ? 16 : 11
    )
    spriteDefensor.style.setProperty("--knock-x", knockDefensor)
    spriteDefensor.classList.add("recive_dmg")
    if (resultadoAtaque.critico || resultadoAtaque.efectividad > 1) {
      sacudirPantalla(resultadoAtaque.critico ? 1.5 : 1)
    }
    actualizarUI()
    await esperar(360)
    spriteDefensor.classList.remove("recive_dmg")
    spriteDefensor.style.removeProperty("--knock-x")
  }

  // 2. Acción del atacante hasta conectar con el objetivo
  spriteAtacante.classList.add("attack_animation")
  if (rolAtacante === "enemy") spriteAtacante.classList.add("attack_animation_enemy")
  setTimeout(() => {
    spriteAtacante.classList.remove("attack_animation", "attack_animation_enemy")
  }, 340)

  if (movimiento.tipo_dano === "physical") {
    playSoundEffect("/audio/phisic.mp3")
    await esperar(170)
  } else {
    const specialSounds = ["/audio/special.mp3", "/audio/special2.mp3"]
    const randomSpecialSound =
      specialSounds[Math.floor(Math.random() * specialSounds.length)]
    playSoundEffect(randomSpecialSound)
    await lanzarProyectil(movimiento.tipo, spriteAtacante, spriteDefensor)
  }

  // 3. Impacto
  await aplicarImpacto()

  // 4. Mensajes de crítico y efectividad (ya con el daño aplicado en pantalla)
  if (resultadoAtaque.critico) {
    await animarTexto("¡Golpe crítico!")
    await esperar(300)
  }
  await mostrarMensajeEfectividad(resultadoAtaque.efectividad)

  // 5. Retroceso de "Combate" y drenaje/retroceso del resto de movimientos
  if (movimiento === COMBATE_MOVE) {
    const recoilDamage = Math.floor(atacante.maxHp / 4)
    atacante.recibirDano(recoilDamage)
    await animarTexto(`${atacante.nombre} recibió daño de retroceso!`)
    lanzarParticulasImpacto(spriteAtacante, "normal", 8)
    spriteAtacante.style.setProperty(
      "--knock-x",
      rolAtacante === "player" ? "-14px" : "14px"
    )
    spriteAtacante.classList.add("recive_dmg")
    actualizarUI()
    await esperar(340)
    spriteAtacante.classList.remove("recive_dmg")
    spriteAtacante.style.removeProperty("--knock-x")
  } else if (movimiento.drenaje) {
    if (movimiento.drenaje < 0) {
      // Retroceso: porcentaje del daño realmente infligido
      const retroceso = Math.floor((danoReal * Math.abs(movimiento.drenaje)) / 100)
      if (retroceso > 0) {
        atacante.recibirDano(retroceso)
        await animarTexto(`${atacante.nombre} recibió daño de retroceso!`)
        lanzarParticulasImpacto(spriteAtacante, movimiento.tipo, 8)
        spriteAtacante.style.setProperty(
          "--knock-x",
          rolAtacante === "player" ? "-14px" : "14px"
        )
        spriteAtacante.classList.add("recive_dmg")
        actualizarUI()
        await esperar(340)
        spriteAtacante.classList.remove("recive_dmg")
        spriteAtacante.style.removeProperty("--knock-x")
      }
    } else {
      // Drenaje: el atacante se cura un porcentaje del daño infligido
      const hpAntesAtacante = atacante.hp
      atacante.curarse(Math.floor((danoReal * movimiento.drenaje) / 100))
      const curacion = atacante.hp - hpAntesAtacante
      if (curacion > 0) {
        mostrarNumeroCuracion(spriteAtacante, curacion)
        actualizarUI()
        await esperar(320)
      }
    }
  }

  vibrate(resultadoAtaque.critico)
  actualizarUI()
  await esperar(250)

  // 6. Comprobar si el defensor fue derrotado
  if (defensor.hp <= 0) {
    reproducirLlanto(defensor, 0.65)
    spriteDefensor.classList.add("slide-down-scale-out")
    await esperar(950)
    await animarTexto(`${defensor.nombre} ha sido derrotado!`)
    setIsBattleOver(true)
    if (defensor === getEnemigo()) {
      await animarTexto("¡Has ganado el combate!")
    } else {
      await animarTexto("¡Has perdido el combate!")
    }
    setTimeout(iniciar, 1600)
    return true // Indicar que la batalla terminó
  }

  // 7. El atacante pudo derrotarse a sí mismo con el retroceso de Combate
  if (atacante.hp <= 0) {
    reproducirLlanto(atacante, 0.65)
    spriteAtacante.classList.add("slide-down-scale-out")
    await esperar(950)
    await animarTexto(`${atacante.nombre} ha sido derrotado!`)
    setIsBattleOver(true)
    if (atacante === getEnemigo()) {
      await animarTexto("¡Has ganado el combate!")
    } else {
      await animarTexto("¡Has perdido el combate!")
    }
    setTimeout(iniciar, 1600)
    return true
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

  // Determinar movimientos (siempre al azar entre los que tienen PP)
  const jugadorSinPP = jugador.movimientos.every((move) => move.pp <= 0)
  const movimientoJugador = jugadorSinPP ? COMBATE_MOVE : movimiento

  const movimientosEnemigo = enemigo.movimientos.filter((move) => move.pp > 0)
  const ataqueEnemigo = movimientosEnemigo.length
    ? movimientosEnemigo[Math.floor(Math.random() * movimientosEnemigo.length)]
    : COMBATE_MOVE

  // Determinar el orden de ataque: prioridad, luego velocidad, luego azar
  const acciones = [
    { atacante: jugador, defensor: enemigo, movimiento: movimientoJugador },
    { atacante: enemigo, defensor: jugador, movimiento: ataqueEnemigo },
  ]
  acciones.sort((a, b) => {
    const prioridad = (b.movimiento.prioridad ?? 0) - (a.movimiento.prioridad ?? 0)
    if (prioridad !== 0) return prioridad
    if (a.atacante.velocidad !== b.atacante.velocidad) {
      return b.atacante.velocidad - a.atacante.velocidad
    }
    return Math.random() - 0.5
  })

  // Ejecutar primer ataque
  let batallaTerminada = await realizarAtaque(
    acciones[0].atacante,
    acciones[0].defensor,
    acciones[0].movimiento
  )
  if (batallaTerminada) return

  // Pausa entre ataques
  await esperar(650)

  // Ejecutar segundo ataque
  batallaTerminada = await realizarAtaque(
    acciones[1].atacante,
    acciones[1].defensor,
    acciones[1].movimiento
  )
  if (batallaTerminada) return

  // Habilitar controles para el siguiente turno
  await esperar(550)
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
