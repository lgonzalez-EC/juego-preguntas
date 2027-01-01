const $ = (id) => document.getElementById(id);
const PREMIOS = [
    100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000,
    250000, 500000, 1000000,
];
const SEGUROS = [4, 9]; // preguntas 5 y 10
const dinero = (n) => "$" + n.toLocaleString("es-MX");
const mezclar = (a) =>
    a
        .map((v) => [Math.random(), v])
        .sort((x, y) => x[0] - y[0])
        .map((x) => x[1]);
let banco = [],
    ronda = [],
    nivel = 0,
    actual;

fetch("preguntas.json")
    .then((r) => r.json())
    .then((datos) => {
        banco = datos;
        $("jugar").disabled = false;
    })
    .catch(() =>
        alert(
            "No se pudo cargar preguntas.json. Usa Live Server y revisa las comas del JSON.",
        ),
    );

function pantalla(id) {
    ["inicio", "juego", "fin"].forEach((s) => ($(s).hidden = s !== id));
}

// Historial: preguntas vistas en las últimas 5 partidas (se guarda en el navegador)
const CLAVE = "millonario-historial";
let historial = [];
try {
    historial = JSON.parse(localStorage.getItem(CLAVE)) || [];
} catch {}
const guardar = () => {
    try {
        localStorage.setItem(CLAVE, JSON.stringify(historial));
    } catch {}
};
// -1 si no ha salido; entre más alto, más reciente
const ultimaVez = (p) =>
    historial.reduce(
        (u, partida, i) => (partida.includes(p.pregunta) ? i : u),
        -1,
    );

function iniciar() {
    const lista = banco;
    // hasta 5 por dificultad, de fácil a difícil
    ronda = ["facil", "media", "dificil"].flatMap((d) =>
        mezclar(lista.filter((p) => p.dificultad === d))
            .sort((a, b) => ultimaVez(a) - ultimaVez(b)) // primero las que no han salido
            .slice(0, 5),
    );
    historial = [...historial, []].slice(-5);
    nivel = 0;
    ["mitad", "publico", "amigo"].forEach((id) => ($(id).disabled = false));
    pantalla("juego");
    mostrar();
}

function mostrar() {
    const p = ronda[nivel];
    historial[historial.length - 1].push(p.pregunta);
    guardar();
    actual = mezclar(
        p.opciones.map((texto, i) => ({ texto, ok: i === p.correcta })),
    );
    $("info").textContent =
        `Dificultad: ${p.dificultad}. Por ${dinero(PREMIOS[nivel])}`;
    $("pregunta").textContent = p.pregunta;
    $("ayuda").textContent = "";
    $("retirar").disabled = false;
    $("opciones").replaceChildren(
        ...actual.map((o, i) => {
            const b = document.createElement("button");
            b.textContent = "ABCD"[i] + ": " + o.texto;
            b.onclick = () => {
                if (b.classList.contains("marcada")) return responder(i);
                [...$("opciones").children].forEach((x) =>
                    x.classList.remove("marcada"),
                );
                b.classList.add("marcada");
                $("ayuda").textContent =
                    `¿Respuesta final? Presiona otra vez la ${"ABCD"[i]} para confirmar.`;
            };
            return b;
        }),
    );
    $("escalera").replaceChildren(
        ...ronda
            .map((_, i) => {
                const li = document.createElement("li");
                li.textContent = dinero(PREMIOS[i]);
                li.value = i + 1;
                li.classList.toggle("actual", i === nivel);
                li.classList.toggle("seguro", SEGUROS.includes(i));
                return li;
            })
            .reverse(),
    );
}

function responder(i) {
    const botones = [...$("opciones").children];
    botones.forEach((b) => (b.disabled = true));
    const usados = ["mitad", "publico", "amigo"].map((id) => $(id).disabled);
    ["mitad", "publico", "amigo", "retirar"].forEach(
        (id) => ($(id).disabled = true),
    );
    botones[i].classList.remove("marcada");
    $("ayuda").textContent = "";
    botones[i].classList.add("elegida");
    setTimeout(() => {
        botones[actual.findIndex((o) => o.ok)].classList.add("bien");
        if (!actual[i].ok) botones[i].classList.add("mal");
        setTimeout(() => {
            ["mitad", "publico", "amigo"].forEach(
                (id, k) => ($(id).disabled = usados[k]),
            );
            if (!actual[i].ok) {
                const s = SEGUROS.filter((n) => n < nivel).pop();
                terminar(
                    "Respuesta incorrecta.",
                    s === undefined ? 0 : PREMIOS[s],
                );
            } else if (++nivel === ronda.length) {
                terminar(
                    "¡Completaste todas las preguntas!",
                    PREMIOS[nivel - 1],
                );
            } else mostrar();
        }, 1500);
    }, 1200);
}

function terminar(texto, premio) {
    $("mensaje").textContent = `${texto} Ganaste ${dinero(premio)}`;
    pantalla("fin");
}

const disponibles = () =>
    [...$("opciones").children]
        .map((b, i) => i)
        .filter((i) => !$("opciones").children[i].disabled);
const correcta = () => actual.findIndex((o) => o.ok);

$("mitad").onclick = () => {
    mezclar(disponibles().filter((i) => i !== correcta()))
        .slice(0, 2)
        .forEach((i) => {
            $("opciones").children[i].disabled = true;
            $("opciones").children[i].classList.remove("marcada");
        });
    $("ayuda").textContent = "";
    $("mitad").disabled = true;
};
$("publico").onclick = () => {
    const ids = disponibles();
    const votos = ids.map(
        (i) => Math.random() * 20 + (i === correcta() ? 35 : 0),
    );
    const total = votos.reduce((a, b) => a + b);
    $("ayuda").textContent =
        "El público vota: " +
        ids
            .map(
                (i, k) =>
                    `${"ABCD"[i]} ${Math.round((votos[k] / total) * 100)}%`,
            )
            .join(", ");
    $("publico").disabled = true;
};
$("amigo").onclick = () => {
    const ids = disponibles();
    const i =
        Math.random() < 0.8
            ? correcta()
            : ids[Math.floor(Math.random() * ids.length)];
    $("ayuda").textContent = `Tu amigo dice: «Creo que es la ${"ABCD"[i]}».`;
    $("amigo").disabled = true;
};
$("retirar").onclick = () =>
    terminar("Te retiraste.", nivel ? PREMIOS[nivel - 1] : 0);
$("jugar").onclick = iniciar;
$("otra").onclick = () => pantalla("inicio");
