const listenBrainzUsername = "rob";
const listenBrainzEndpoint = `https://api.listenbrainz.org/1/user/${encodeURIComponent(listenBrainzUsername)}/listens?count=50`;

async function fetchTimeData() {
    const response = await fetch(listenBrainzEndpoint);

    if (!response.ok) {
        throw new Error(`ListenBrainz a répondu avec le statut ${response.status}.`);
    }

    const data = await response.json();

    if (!Array.isArray(data.payload?.listens)) {
        throw new Error("La réponse ListenBrainz ne contient pas la liste des écoutes attendue.");
    }

    return data.payload.listens.map((listen) => {
        const listenedAt = Number(listen.listened_at);
        const date = new Date(listenedAt * 1000);

        if (!Number.isFinite(date.getTime())) {
            throw new Error("Une écoute ListenBrainz contient une date invalide.");
        }

        return { hour: date.getHours() };
    });
}

function drawTimeChart(listens) {
    const graphElement = document.getElementById("graphique-ecoutes");

    if (listens.length === 0) {
        graphElement.textContent = "Aucune écoute n’a été renvoyée par ListenBrainz.";
        return;
    }

    const palette = getComputedStyle(document.documentElement);
    const couleurOlive = palette.getPropertyValue("--couleur-vert-olive").trim();
    const couleurCorail = palette.getPropertyValue("--couleur-corail").trim();
    const couleurCreme = palette.getPropertyValue("--couleur-creme").trim();
    const ecoutesParHeure = d3.range(24).map((hour) => ({
        hour,
        count: listens.filter((listen) => listen.hour === hour).length
    }));
    const maximum = d3.max(ecoutesParHeure, (entry) => entry.count);
    const marge = { top: 48, right: 24, bottom: 60, left: 58 };

    function renderChart() {
        const width = Math.max(640, Math.floor(graphElement.clientWidth));
        const height = 360;
        const x = d3.scaleBand()
            .domain(ecoutesParHeure.map((entry) => entry.hour))
            .range([marge.left, width - marge.right])
            .padding(0.18);
        const y = d3.scaleLinear()
            .domain([0, Math.max(1, maximum)])
            .nice()
            .range([height - marge.bottom, marge.top]);

        graphElement.replaceChildren();
        graphElement.removeAttribute("role");

        const svg = d3.select(graphElement)
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("role", "img")
            .attr("aria-labelledby", "titre-svg-ecoutes description-svg-ecoutes");

        svg.append("title")
            .attr("id", "titre-svg-ecoutes")
            .text("Nombre d’écoutes par heure locale");
        svg.append("desc")
            .attr("id", "description-svg-ecoutes")
            .text(`Histogramme des ${listens.length} dernières écoutes du compte public ${listenBrainzUsername}, regroupées selon l’heure locale.`);

        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", marge.left)
            .attr("y", 24)
            .text("Écoutes par heure locale");

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format("d")).tickSize(-(width - marge.left - marge.right)))
            .call((axis) => axis.selectAll(".tick line").attr("class", "ligne-grille").attr("opacity", 0.35))
            .call((axis) => axis.select(".domain").remove());

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x).tickFormat((hour) => `${hour}h`).tickSizeOuter(0));

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", 16)
            .attr("y", (marge.top + height - marge.bottom) / 2)
            .attr("transform", `rotate(-90, 16, ${(marge.top + height - marge.bottom) / 2})`)
            .attr("text-anchor", "middle")
            .text("Nombre d’écoutes");

        svg.selectAll(".barre-heure")
            .data(ecoutesParHeure)
            .join("rect")
            .attr("class", "barre-heure")
            .attr("x", (entry) => x(entry.hour))
            .attr("y", (entry) => y(entry.count))
            .attr("width", x.bandwidth())
            .attr("height", (entry) => y(0) - y(entry.count))
            .attr("rx", 4)
            .attr("fill", (entry) => entry.count === maximum && maximum > 0 ? couleurCorail : couleurOlive)
            .append("title")
            .text((entry) => `${entry.hour} h : ${entry.count} écoute${entry.count === 1 ? "" : "s"}`);

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", (marge.left + width - marge.right) / 2)
            .attr("y", height - 8)
            .attr("fill", couleurCreme)
            .attr("text-anchor", "middle")
            .text("Heure de la journée");
    }

    renderChart();

    if ("ResizeObserver" in window) {
        let lastWidth = Math.floor(graphElement.clientWidth);
        new ResizeObserver(() => {
            const width = Math.floor(graphElement.clientWidth);
            if (width !== lastWidth) {
                lastWidth = width;
                renderChart();
            }
        }).observe(graphElement);
    }
}

async function initializeListenBrainzChart() {
    const graphElement = document.getElementById("graphique-ecoutes");

    if (!graphElement) {
        return;
    }

    try {
        if (!window.d3) {
            throw new Error("La bibliothèque D3.js n’a pas été chargée.");
        }

        const listens = await fetchTimeData();
        drawTimeChart(listens);
    } catch (error) {
        console.error("Impossible de charger les écoutes ListenBrainz :", error);
        graphElement.setAttribute("role", "alert");
        graphElement.textContent = "Impossible de charger les écoutes ListenBrainz. Vérifie ta connexion et réessaie.";
    }
}

initializeListenBrainzChart();
