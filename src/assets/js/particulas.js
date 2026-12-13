export function particulas() {
  // Con movimiento reducido el fondo queda limpio y no se gastan animaciones.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#c5395a", "#8bd5ee", "#ff6262", "#eeac9c", "#085a73"];
  const numBalls = window.innerWidth <= 768 ? 20 : 38;
  const balls = [];
  const container = document.getElementById("container");

  for (let i = 0; i < numBalls; i++) {
    let ball = document.createElement("div");
    ball.classList.add("ball");
    ball.style.background = colors[Math.floor(Math.random() * colors.length)];
    ball.style.left = `${Math.floor(Math.random() * 100)}%`;
    ball.style.top = `${Math.floor(Math.random() * 100)}%`;
    const size = 0.3 + Math.random() * 0.7;
    ball.style.width = `${size}em`;
    ball.style.height = ball.style.width;

    balls.push(ball);
    container.append(ball);
  }

  // Keyframes
  balls.forEach((el, i) => {
    let to = {
      x: Math.random() * (i % 2 === 0 ? -11 : 11),
      y: Math.random() * 12,
    };

    el.animate(
      [
        { transform: "translate(0, 0)", opacity: 0.4 },
        { transform: `translate(${to.x}rem, ${to.y}rem)`, opacity: 0.7 },
      ],
      {
        duration: (Math.random() + 1) * 3000,
        direction: "alternate",
        fill: "both",
        iterations: Infinity,
        easing: "ease-in-out",
      }
    );
  });
}
