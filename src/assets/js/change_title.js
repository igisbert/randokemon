export function change_title(){
    let prevTitle = document.title

    window.addEventListener('blur', () =>{
        prevTitle = document.title
        document.title = "¡Sigamos jugando!"
    })

    window.addEventListener('focus', () =>{
        document.title = prevTitle
    })
}