import { WS } from "./config.js";
import { health, ready, latest, dashboard } from "./api.js";

const $ = (id) => document.getElementById(id);

let rows = [];
let selected = null;
let socket = null;
let delay = 1000;
let retry = null;

const date = (value) =>
    value ? new Date(value).toLocaleString("es-MX") : "—";

const duration = (value) => {
    if (value == null) return "Pendiente";

    const totalSeconds = Math.floor(value / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours) return `${hours} h ${minutes} min ${seconds} s`;
    if (minutes) return `${minutes} min ${seconds} s`;
    return `${seconds} s`;
};

function notice(message) {
    $("notice").textContent = message;
    $("notice").hidden = false;
    setTimeout(() => {
        $("notice").hidden = true;
    }, 4500);
}

async function services() {
    try {
        await health();
        $("api").textContent = "Disponible";
    } catch {
        $("api").textContent = "Sin conexión";
    }

    try {
        const result = await ready();
        $("db").textContent = result.database?.connected
            ? `Conectada · MySQL ${result.database.mysql_version || ""}`
            : "No disponible";
    } catch {
        $("db").textContent = "Sin conexión";
    }
}

function renderDashboard(data) {
    const summary = data?.resumen;
    const containers = data?.contenedores || [];

    if (!summary) return;

    $("attempt").textContent = `Intento #${summary.id_intento}${selected ? " · Histórico" : ""}`;
    $("progress").textContent = `${Number(summary.progreso || 0).toFixed(1)}%`;
    $("progressbar").style.width = `${Math.min(100, Number(summary.progreso || 0))}%`;
    $("progressfoot").textContent = `${summary.aciertos || 0} de ${summary.total_objetos || 20} objetos`;
    $("hits").textContent = summary.aciertos ?? 0;
    $("errors").textContent = summary.errores ?? 0;
    $("accuracy").textContent = summary.precision_pct == null
        ? "Pendiente"
        : `${summary.precision_pct}%`;
    $("elapsed").textContent = `Tiempo: ${duration(summary.tiempo_transcurrido_ms)}`;

    $("containers").replaceChildren();

    ["Esferas", "Cubos", "Pirámides", "Prismas hexagonales"].forEach((name, index) => {
        const container = containers.find(
            (item) => Number(item.id_contenedor) === index + 1
        ) || {
            nombre: name,
            total_esperado: 5,
            aciertos: 0,
            errores: 0,
            progreso: 0
        };

        const column = document.createElement("div");
        column.className = "col-12 col-md-6 col-xl-3";

        const card = document.createElement("article");
        card.className = "container-card";

        const heading = document.createElement("h3");
        heading.textContent = container.nombre || name;

        const count = document.createElement("strong");
        count.textContent = `${container.aciertos || 0}/${container.total_esperado || 5}`;

        const progress = document.createElement("div");
        progress.className = "progress";

        const progressBar = document.createElement("div");
        progressBar.className = "progress-bar";
        progressBar.style.width = `${container.progreso || 0}%`;
        progress.append(progressBar);

        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent = `Errores: ${container.errores || 0} · ${Number(container.progreso || 0).toFixed(0)}%`;

        const finish = document.createElement("div");
        finish.className = "meta";
        finish.textContent = container.fecha_finalizacion
            ? `Finalizado: ${date(container.fecha_finalizacion)}`
            : "Finalización: Pendiente";

        card.append(heading, count, progress, meta, finish);
        column.append(card);
        $("containers").append(column);
    });
}

function renderHistory() {
    const body = $("history");
    body.replaceChildren();
    $("count").textContent = `${Math.min(rows.length, 10)} registros`;

    const history = [...rows]
        .sort((a, b) =>
            new Date(b.fecha_hora_inicio || 0) - new Date(a.fecha_hora_inicio || 0) ||
            Number(b.id_intento) - Number(a.id_intento)
        )
        .slice(0, 10);

    if (!history.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "No hay intentos registrados.";
        row.append(cell);
        body.append(row);
        return;
    }

    history.forEach((item) => {
        const row = document.createElement("tr");
        const values = [
            `#${item.id_intento}`,
            date(item.fecha_hora_inicio),
            `${item.aciertos || 0}/${item.total_objetos || 20}`,
            item.errores || 0,
            item.precision_pct == null ? "Pendiente" : `${item.precision_pct}%`,
            duration(item.tiempo_transcurrido_ms)
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.append(cell);
        });

        const stateCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `state ${item.estado}`;
        badge.textContent = item.estado;
        stateCell.append(badge);
        row.append(stateCell);

        const actionCell = document.createElement("td");
        const button = document.createElement("button");
        button.className = "btn btn-sm btn-outline-info";
        button.textContent = "Ver";
        button.dataset.id = item.id_intento;
        actionCell.append(button);
        row.append(actionCell);

        body.append(row);
    });
}

// El selector identifica el intento más reciente e incluye su ID.
// Si se elige un intento histórico, conserva esa selección.
function selector() {
    const select = $("selector");
    const currentValue = selected ? String(selected) : "";

    select.replaceChildren();

    const latestOption = document.createElement("option");
    latestOption.value = "";

    const latestId = rows[0]?.id_intento;
    latestOption.textContent = latestId
        ? `Intento más reciente · #${latestId}`
        : "Intento más reciente";

    select.append(latestOption);

    rows.slice(0, 10).forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id_intento;
        option.textContent = `#${item.id_intento} · ${item.estado}`;
        select.append(option);
    });

    select.value = currentValue;
}

async function load() {
    await services();
    rows = await latest();

    selector();
    renderHistory();

    const id = selected || rows[0]?.id_intento;
    if (id) {
        renderDashboard(await dashboard(id));
    }
}

async function choose(id) {
    selected = id ? Number(id) : null;
    const target = selected || rows[0]?.id_intento;

    if (target) {
        renderDashboard(await dashboard(target));
    } else {
        notice("No hay intentos disponibles");
    }
}

function reconnect() {
    clearTimeout(retry);
    retry = setTimeout(connect, delay + Math.random() * 500);
    delay = Math.min(delay * 2, 30000);
}

function connect() {
    clearTimeout(retry);

    try {
        socket = new WebSocket(WS);
    } catch {
        reconnect();
        return;
    }

    socket.onopen = () => {
        $("ws").textContent = "Conectado";
        $("live").textContent = "En vivo";
        delay = 1000;
    };

    socket.onmessage = async (event) => {
        let message;

        try {
            message = JSON.parse(event.data);
        } catch {
            return;
        }

        $("activity").textContent = "Evento recibido";

        try {
            if (message.tipo === "snapshot" && Array.isArray(message.intentos)) {
                rows = message.intentos;
                selector();
                renderHistory();

                if (!selected && rows[0]) {
                    renderDashboard(await dashboard(rows[0].id_intento));
                }
            } else {
                await load();
            }
        } catch (error) {
            notice(`Actualización: ${error.message}`);
        }
    };

    socket.onerror = () => {
        $("ws").textContent = "Error";
    };

    socket.onclose = () => {
        $("ws").textContent = "Reconectando";
        $("live").textContent = "Reconectando";
        reconnect();
    };
}

$("refresh").addEventListener("click", () => {
    load().catch((error) => notice(error.message));
});

$("selector").addEventListener("change", (event) => {
    choose(event.target.value).catch((error) => notice(error.message));
});

$("history").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-id]");

    if (button) {
        selected = Number(button.dataset.id);
        selector();
        choose(selected).catch((error) => notice(error.message));
    }
});

await load().catch((error) => {
    notice(`No se pudieron cargar los datos: ${error.message}`);
});

connect();

setInterval(() => {
    services().catch(() => {});

    if (!selected) {
        load().catch(() => {});
    }
}, 30000);
