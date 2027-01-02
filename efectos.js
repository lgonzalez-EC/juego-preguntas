// Efectos visuales. Se carga DESPUÉS de script.js
document.head.insertAdjacentHTML(
    "beforeend",
    `<style>
  #opciones button { animation: aparecer .5s ease-out backwards; }
  @keyframes aparecer { from { opacity: 0; transform: translateY(20px) scale(.9); } }
  #opciones button.parpadeo:not(.bien):not(.mal) { animation: parpadear .6s ease-in-out infinite; }
  @keyframes parpadear { 50% { background: #ffc43d; color: #080626; } }
  #nivel-seguro { position: fixed; inset: 0; z-index: 20; display: grid; place-content: center;
    text-align: center; padding: 20px; background: rgba(8, 6, 38, .96); color: #ffc43d; }
  #nivel-seguro strong { font-size: 3.5rem; animation: aparecer .8s; }
  .confeti { position: fixed; top: -12px; width: 9px; height: 14px; z-index: 30;
    pointer-events: none; animation: caer linear forwards; }
  @keyframes caer { to { transform: translateY(110vh) rotate(720deg); } }
</style>`,
);

const DURACION_SEGURO = 10000; // milisegundos
const sonidoSeguro = new Audio("assets/sonidos/seguro.mp3");

function confeti() {
    const colores = ["#ffc43d", "#ff5d8f", "#4cc9f0", "#80ed99", "#ffffff"];
    for (let k = 0; k < 150; k++) {
        const c = document.createElement("i");
        c.className = "confeti";
        c.style.left = Math.random() * 100 + "vw";
        c.style.background = colores[k % colores.length];
        c.style.animationDuration = 2 + Math.random() * 2 + "s";
        c.style.animationDelay = Math.random() + "s";
        c.onanimationend = () => c.remove();
        document.body.append(c);
    }
}

// 1. Opciones una por una + 2. pantalla de nivel seguro
const mostrarBase = mostrar;
mostrar = function () {
    const pintar = () => {
        mostrarBase();
        [...$("opciones").children].forEach(
            (b, i) => (b.style.animationDelay = 0.3 + i * 0.4 + "s"),
        );
    };
    if (!SEGUROS.includes(nivel - 1)) return pintar();

    const aviso = document.createElement("div");
    aviso.id = "nivel-seguro";
    aviso.innerHTML = `<h2>¡Nivel seguro!</h2><strong>${dinero(PREMIOS[nivel - 1])}</strong><p>Este premio ya es tuyo.</p>`;
    document.body.append(aviso);
    confeti();
    sonidoSeguro.currentTime = 0;
    sonidoSeguro.play().catch(() => {});
    setTimeout(() => {
        aviso.remove();
        sonidoSeguro.pause();
        pintar();
    }, DURACION_SEGURO);
};

// 3. Parpadeo de la respuesta elegida
const responderBase = responder;
responder = function (i) {
    responderBase(i);
    const boton = $("opciones").children[i];
    boton.style.animationDelay = "0s";
    boton.classList.add("parpadeo");
};

// 4. Confeti al ganar
const terminarBase = terminar;
terminar = function (texto, premio) {
    terminarBase(texto, premio);
    if (nivel === ronda.length) confeti();
};
