import theme from "/audio/music/theme.mp3"
import theme2 from "/audio/music/theme2.mp3"
import theme3 from "/audio/music/theme3.mp3"
import theme4 from "/audio/music/theme4.mp3"

export function audio_config() {
  const audio = document.getElementById("audio")
  const volume = document.getElementById("volume")
  const wave1 = document.getElementById("wave1")
  const wave2 = document.getElementById("wave2")
  audio.volume = 0.5
  let audio_play = false

  const songs = [theme, theme2, theme3, theme4]
  let currentSongIndex = 0

  // Audio is off by default, so mute the icon
  wave1.classList.add("mute1")
  wave2.classList.add("mute2")

  volume.addEventListener("click", function (event) {
    wave1.classList.toggle("mute1")
    wave2.classList.toggle("mute2")
    audio_play ? audio.pause() : audio.play()
  })

  audio.onplaying = function () {
    audio_play = true
  }
  audio.onpause = function () {
    audio_play = false
  }

  audio.addEventListener("ended", function () {
    let nextSongIndex
    do {
      nextSongIndex = Math.floor(Math.random() * songs.length)
    } while (nextSongIndex === currentSongIndex)
    currentSongIndex = nextSongIndex
    audio.src = songs[currentSongIndex]
    audio.play()
  })
}
