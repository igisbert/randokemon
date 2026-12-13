import { typeChart } from "./typeChart.js"

export default class Pokemon {
  /**
   * Crea una instancia de un Pokémon.
   * @param {object} pokemonData - Los datos crudos del Pokémon de la API.
   */
  constructor(pokemonData) {
    const nivel = 100
    this.nombre = pokemonData.nombre
    this.tipos = pokemonData.tipos

    // Calcular stats basados en el nivel 100
    this.maxHp = pokemonData.hp
    this.hp = this.maxHp
    this.ataque = Math.floor(pokemonData.ataque * (nivel / 100)) + 5
    this.defensa = Math.floor(pokemonData.defensa * (nivel / 100)) + 5
    this.ataque_especial =
      Math.floor(pokemonData.ataque_especial * (nivel / 100)) + 5
    this.defensa_especial =
      Math.floor(pokemonData.defensa_especial * (nivel / 100)) + 5
    this.velocidad = Math.floor(pokemonData.velocidad * (nivel / 100)) + 5

    this.movimientos = pokemonData.moves
    this.sprites = {
      front: pokemonData.sprite_front,
      back: pokemonData.sprite_back,
      back_shiny: pokemonData.sprite_back_shiny,
    }
    this.shiny = pokemonData.shiny
    this.llanto = pokemonData.llanto || null
  }

  /**
   * Lógica para atacar a otro Pokémon.
   * @param {Pokemon} objetivo - La instancia del Pokémon que recibirá el ataque.
   * @param {object} movimiento - El objeto de movimiento que se va a utilizar.
   */
  atacar(objetivo, movimiento) {
    // Descontar PP del movimiento
    this.usarMovimiento(movimiento)

    // Calcular la efectividad del tipo
    let efectividad = 1
    for (const tipo of objetivo.tipos) {
      const efectividadTipo = typeChart[movimiento.tipo]?.[tipo]
      if (efectividadTipo !== undefined) {
        efectividad *= efectividadTipo
      }
    }

    if (efectividad === 0) {
      return { fallo: false, critico: false, efectividad: 0, dano: 0 }
    }

    // Comprobar si el ataque falla
    if (movimiento.precision && Math.random() * 100 > movimiento.precision) {
      return { fallo: true, critico: false, efectividad: 1, dano: 0 }
    }

    const nivel = 100 // Nivel fijo para simplificar
    let ataqueStat
    let defensaStat
    let danoCalculado

    // Determinar qué estadística de ataque y defensa usar (físico o especial)
    if (movimiento.tipo_dano === "physical") {
      ataqueStat = this.ataque
      defensaStat = objetivo.defensa
    } else if (movimiento.tipo_dano === "special") {
      ataqueStat = this.ataque_especial
      defensaStat = objetivo.defensa_especial
    } else {
      // Si no es físico ni especial, o no tiene poder, hace un daño base
      danoCalculado = movimiento.poder || 10
      return {
        fallo: false,
        critico: false,
        efectividad: 1,
        dano: danoCalculado,
      }
    }

    // Fórmula de daño simplificada
    danoCalculado = Math.floor(
      (((2 * nivel) / 5 + 2) * movimiento.poder * (ataqueStat / defensaStat)) /
        50 +
        2
    )

    // Calcular golpe crítico
    const esCritico = Math.random() < 1 / 16
    if (esCritico) {
      danoCalculado *= 2
    }

    // Calcular STAB (Same-Type Attack Bonus)
    let stab = 1
    if (this.tipos.includes(movimiento.tipo)) {
      stab = 1.5
    }
    danoCalculado = Math.floor(danoCalculado * stab)

    // Aplicar efectividad al daño
    danoCalculado = Math.floor(danoCalculado * efectividad)

    // Asegurarse de que el daño sea al menos 1 si la efectividad no es 0
    if (danoCalculado < 1 && efectividad > 0) danoCalculado = 1

    return {
      fallo: false,
      critico: esCritico,
      efectividad: efectividad,
      dano: danoCalculado,
    }
  }

  /**
   * Reduce el HP del Pokémon y se asegura de que no baje de 0.
   * @param {number} cantidad - La cantidad de daño a recibir.
   */
  recibirDano(cantidad) {
    this.hp -= cantidad
    if (this.hp < 0) {
      this.hp = 0
    }
  }

  /**
   * Cura HP sin pasarse de la vida máxima.
   * @param {number} cantidad - La cantidad de HP a recuperar.
   */
  curarse(cantidad) {
    this.hp = Math.min(this.maxHp, this.hp + cantidad)
  }

  /**
   * Descuenta 1 PP del movimiento usado.
   * @param {object} movimientoUsado - El objeto del movimiento que se acaba de usar.
   */
  usarMovimiento(movimientoUsado) {
    const moveIndex = this.movimientos.findIndex(
      (m) => m.nombre === movimientoUsado.nombre
    )
    if (moveIndex !== -1 && this.movimientos[moveIndex].pp > 0) {
      this.movimientos[moveIndex].pp--
    }
  }
}
