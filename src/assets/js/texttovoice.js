const frases = [
    "Te vi a arrancá la cabesa malnasío",
    "Pinche culero te voy a matar",
    "Andáte a la concha que te re mil parió",
    "Ay puto payo mal rallo te parta ",
    "Sos inservible como cenicero de moto "
]




export function hablar(){
    const voz = new SpeechSynthesisUtterance(frases[Math.floor(Math.random() * frases.length)])
    voz.pitch = Math.random() * (2 - 0);
    voz.volume = 1
    voz.rate = .8
    voz.lang = "es-ES"
    speechSynthesis.speak(voz);
}