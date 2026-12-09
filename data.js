

const infobulle = window.creerInfobulleGraphique();

const formatFrancais = d3.formatLocale({
    decimal: ",",
    thousands: "\u202f",
    grouping: [3],
    currency: ["", ""]
});
const formatEntier = formatFrancais.format(",.0f");
const formatDecimal = formatFrancais.format(",.1f");

function drawTimeChart(json) {
    const graphElement = document.getElementById("graphique-ecoutes");
    const donnees = json.data;

    const palette = getComputedStyle(document.documentElement);
    const couleurOlive = palette.getPropertyValue("--couleur-vert-olive").trim();
    const couleurCorail = palette.getPropertyValue("--couleur-corail").trim();
    const couleurCreme = palette.getPropertyValue("--couleur-creme").trim();

    const series = [
        { cle: "physical", label: "Physique", couleur: couleurCorail },
        { cle: "streaming", label: "Streaming", couleur: "#274c8c" },
        { cle: "downloads", label: "Téléchargements", couleur: couleurOlive },
        { cle: "performance_rights", label: "Droits d’exécution", couleur: "#d46a9f" },
        { cle: "synchronisation", label: "Synchronisation", couleur: "#e9b949" }
    ];
    const empilement = d3.stack().keys(series.map((s) => s.cle))(donnees);
    const maximum = d3.max(donnees, (d) => d.total);

    function renderChart() {
        const width = Math.max(240, Math.floor(graphElement.clientWidth));
        const compact = width < 500;
        const marge = { top: compact ? 116 : 104, right: compact ? 10 : 24, bottom: 88, left: compact ? 50 : 64 };
        const height = 440;
        const x = d3.scaleBand()
            .domain(donnees.map((d) => d.year))
            .range([marge.left, width - marge.right])
            .padding(0.16);
        const y = d3.scaleLinear()
            .domain([0, maximum])
            .nice()
            .range([height - marge.bottom, marge.top]);

        graphElement.replaceChildren();
        graphElement.setAttribute("role", "region");
        graphElement.setAttribute("aria-labelledby", "titre-ecoutes");
        graphElement.setAttribute("aria-describedby", "description-ecoutes");

        const svg = d3.select(graphElement)
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("role", "group")
            .attr("aria-labelledby", "titre-svg-ecoutes description-svg-ecoutes");

        svg.append("title")
            .attr("id", "titre-svg-ecoutes")
            .text("Revenus mondiaux de la musique enregistrée");
        svg.append("desc")
            .attr("id", "description-svg-ecoutes")
            .text(`Revenus mondiaux par catégorie, de ${donnees[0].year} à ${donnees[donnees.length - 1].year}, en milliards de dollars courants. Source : IFPI.`);

        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", compact ? 10 : marge.left)
            .attr("y", 24)
            .text("Revenus mondiaux de la musique enregistrée");

        const legende = svg.append("g").attr("transform", `translate(${marge.left}, 46)`);
        series.forEach((s, i) => {
            const g = legende.append("g")
                .attr("transform", `translate(${(i % 3) * (compact ? 110 : 150)}, ${Math.floor(i / 3) * 18})`);
            g.append("rect").attr("width", 10).attr("height", 10).attr("rx", 2).attr("fill", s.couleur);
            g.append("text").attr("x", 15).attr("y", 9).attr("fill", couleurCreme).attr("font-size", 11).text(s.label);
        });

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d} Md$`).tickSize(-(width - marge.left - marge.right)))
            .call((axis) => axis.selectAll(".tick line").attr("class", "ligne-grille").attr("opacity", 0.35))
            .call((axis) => axis.select(".domain").remove());

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x)
                .tickValues(donnees.map((d) => d.year).filter((annee, i) => i % 2 === 0 || annee === 2025))
                .tickFormat(d3.format("d"))
                .tickSizeOuter(0))
            .call((axis) => axis.selectAll("text")
                .attr("transform", "rotate(-45)")
                .attr("text-anchor", "end"));

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", 16)
            .attr("y", (marge.top + height - marge.bottom) / 2)
            .attr("transform", `rotate(-90, 16, ${(marge.top + height - marge.bottom) / 2})`)
            .attr("text-anchor", "middle")
            .text("Milliards de dollars");

        const couches = svg.selectAll(".couche")
            .data(empilement)
            .join("g")
            .attr("class", "couche")
            .attr("fill", (s, i) => series[i].couleur);

        const barres = couches.selectAll("rect")
            .data((s) => s.map((d) => ({ ...d, annee: d.data.year, cle: s.key })))
            .join("rect")
            .attr("x", (d) => x(d.annee))
            .attr("y", (d) => y(d[1]))
            .attr("width", x.bandwidth())
            .attr("height", (d) => Math.max(0, y(d[0]) - y(d[1])));

        infobulle.connecter(barres, (d) => {
            const serie = series.find((s) => s.cle === d.cle);
            const ligne = donnees.find((r) => r.year === d.annee);
            return {
                titre: `${d.annee} — ${serie.label}`,
                details: [
                    { label: "Revenu", valeur: `${formatDecimal(ligne[d.cle])} Md$` },
                    { label: "Total", valeur: `${formatDecimal(ligne.total)} Md$` }
                ],
                contexte: "Revenus mondiaux de l’industrie, en dollars courants. Source : IFPI."
            };
        });

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", (marge.left + width - marge.right) / 2)
            .attr("y", height - 8)
            .attr("fill", couleurCreme)
            .attr("text-anchor", "middle")
            .text("Année");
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

function drawFormatsChart(json) {
    const graphElement = document.getElementById("graphique-formats");
    const ANNEE = 2025;
    const palette = getComputedStyle(document.documentElement);
    const couleurs = [
        palette.getPropertyValue("--couleur-corail").trim(),
        palette.getPropertyValue("--couleur-creme").trim(),
        palette.getPropertyValue("--couleur-vert-olive").trim()
    ];

const nomsFrancais = {
    "Paid Subscriptions (Premium)": "Abonnement streaming",
    "Paid Subscriptions (Non-Premium)": "Abonnement streaming",
    "Free Streaming": "Streaming gratuit",
    "Other Streaming": "Autres streaming",
    "LP/EP": "Vinyle (LP/EP)",
    "Synchronization": "Synchronisation",
    "CD": "CD",
    "Download Album": "Album téléchargé",
    "Download Single": "Titre téléchargé",
    "Other Digital": "Autres numériques",
    "Vinyl Single": "Single vinyle",
    "Other Physical": "Autres physiques",
    "Ringtones & Ringbacks": "Sonneries",
    "Kiosk": "Bornes musicales",
    "Cassette": "Cassette",
    "8 - Track": "8 pistes",
    "DVD/VHS": "DVD / VHS",
    "Music Video": "Clips vidéo"
};

const totaux = Array.from(
    d3.rollup(
        json.data.filter((d) => d.year === ANNEE),
        (lignes) => d3.sum(lignes, (r) => r.revenue_usd) / 1e6,
        (d) => nomsFrancais[d.format] ?? d.format
    ),
    ([label, count]) => ({ id: label, label, count })
)
    .sort((a, b) => d3.descending(a.count, b.count))
    .slice(0, 8)
    .map((d, i) => ({ ...d, couleur: couleurs[i % couleurs.length] }));

    function renderChart() {
        const width = Math.max(240, Math.floor(graphElement.clientWidth));
        const compact = width < 460;
        const marge = {
            top: 54,
            right: compact ? 12 : 24,
            bottom: 110,
            left: compact ? 52 : 64
        };
        const height = 380;
        const x = d3.scaleBand()
            .domain(totaux.map((entry) => entry.id))
            .range([marge.left, width - marge.right])
            .padding(0.24);
        const y = d3.scaleLinear()
            .domain([0, d3.max(totaux, (entry) => entry.count) || 1])
            .nice()
            .range([height - marge.bottom, marge.top]);

        graphElement.replaceChildren();
        graphElement.setAttribute("role", "region");
        graphElement.setAttribute("aria-labelledby", "titre-formats");
        graphElement.setAttribute("aria-describedby", "description-formats dataviz-methodologie");

        const svg = d3.select(graphElement)
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("role", "group")
            .attr("aria-labelledby", "titre-svg-formats description-svg-formats");

        svg.append("title")
            .attr("id", "titre-svg-formats")
            .text("Revenus par format aux États-Unis en 2025");
        svg.append("desc")
            .attr("id", "description-svg-formats")
            .text(`Revenus de gros des huit premiers formats aux États-Unis en ${ANNEE}, en millions de dollars. Source : RIAA.`);
        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", marge.left)
            .attr("y", 26)
            .text("Revenus par format en 2025");

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y).ticks(5).tickFormat(formatEntier).tickSize(-(width - marge.left - marge.right)))
            .call((axis) => axis.selectAll(".tick line").attr("class", "ligne-grille").attr("opacity", 0.35))
            .call((axis) => axis.select(".domain").remove());

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x)
                .tickFormat((id) => id)
                .tickSizeOuter(0))
            .call((axis) => axis.selectAll("text")
                .attr("text-anchor", "end")
                .attr("transform", "rotate(-40)")
                .attr("dx", "-0.4em")
                .attr("dy", "0.2em"));

        const barres = svg.selectAll(".barre-format")
            .data(totaux)
            .join("rect")
            .attr("class", "barre-format")
            .attr("x", (entry) => x(entry.id))
            .attr("y", (entry) => y(entry.count))
            .attr("width", x.bandwidth())
            .attr("height", (entry) => y(0) - y(entry.count))
            .attr("rx", 5)
            .attr("fill", (entry) => entry.couleur);

        infobulle.connecter(barres, (entry) => ({
            titre: entry.label,
            details: [
                { label: "Revenu", valeur: `${formatEntier(entry.count)} M$` }
            ],
            contexte: `Revenus de gros aux États-Unis en ${ANNEE}. Source : RIAA.`
        }));

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", 16)
            .attr("y", (marge.top + height - marge.bottom) / 2)
            .attr("transform", `rotate(-90, 16, ${(marge.top + height - marge.bottom) / 2})`)
            .attr("text-anchor", "middle")
            .text("Millions de dollars");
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

function drawArtistsChart(json) {
    const graphElement = document.getElementById("graphique-artistes");
    const artists = json.data
        .map((d) => ({
            name: String(d.year),
            count: d.vinyl_usd / 1e6,
            cd: d.cd_usd / 1e6
        }))
        .sort((a, b) => d3.ascending(a.name, b.name));

    const palette = getComputedStyle(document.documentElement);
    const couleurOlive = palette.getPropertyValue("--couleur-vert-olive").trim();
    const couleurCorail = palette.getPropertyValue("--couleur-corail").trim();

    function renderChart() {
        const width = Math.max(240, Math.floor(graphElement.clientWidth));
        const compact = width < 500;
        const marge = {
            top: 48,
            right: compact ? 12 : 28,
            bottom: 42,
            left: compact ? 52 : 64
        };
        const height = Math.max(300, artists.length * 22 + marge.top + marge.bottom);
        const x = d3.scaleLinear()
            .domain([0, d3.max(artists, (entry) => entry.count) || 1])
            .nice()
            .range([marge.left, width - marge.right]);
        const y = d3.scaleBand()
            .domain(artists.map((entry) => entry.name))
            .range([marge.top, height - marge.bottom])
            .padding(0.22);

        graphElement.replaceChildren();
        graphElement.setAttribute("role", "region");
        graphElement.setAttribute("aria-labelledby", "titre-artistes");
        graphElement.setAttribute("aria-describedby", "description-artistes");

        const svg = d3.select(graphElement)
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("role", "group")
            .attr("aria-labelledby", "titre-svg-artistes description-svg-artistes");

        svg.append("title")
            .attr("id", "titre-svg-artistes")
            .text("Revenus du vinyle aux États-Unis, 2007–2025");
        svg.append("desc")
            .attr("id", "description-svg-artistes")
            .text("Revenus de gros du vinyle (LP/EP) par année, en millions de dollars constants 2025. Le CD est indiqué dans l’infobulle. Source : RIAA.");
        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", compact ? 10 : marge.left)
            .attr("y", 24)
            .text("Revenus du vinyle par année");

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x).ticks(5).tickFormat(formatEntier).tickSizeOuter(0));

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y).tickSize(0))
            .call((axis) => axis.select(".domain").remove());

        const barres = svg.selectAll(".barre-artiste")
            .data(artists)
            .join("rect")
            .attr("class", "barre-artiste")
            .attr("x", marge.left)
            .attr("y", (entry) => y(entry.name))
            .attr("width", (entry) => Math.max(2, x(entry.count) - marge.left))
            .attr("height", y.bandwidth())
            .attr("rx", 4)
            .attr("fill", (entry, index) => index === artists.length - 1 ? couleurCorail : couleurOlive);

        infobulle.connecter(barres, (entry) => ({
            titre: `Année ${entry.name}`,
            details: [
                { label: "Vinyle", valeur: `${formatEntier(entry.count)} M$` },
                { label: "CD", valeur: `${formatEntier(entry.cd)} M$` }
            ],
            contexte: "Revenus de gros en dollars constants 2025. Source : RIAA."
        }));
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

async function initialiserGraphiques() {
    if (!window.d3) {
        console.error("D3.js n’est pas chargé.");
        return;
    }

    try {
        const [monde, succession, vinyle] = await Promise.all([
            d3.json("ifpi-revenus-mondiaux.json"),
            d3.json("riaa-succession-formats.json"),
            d3.json("riaa-vinyle-cd.json"),
        ]);

        drawTimeChart(monde);
        drawFormatsChart(succession);
        drawArtistsChart(vinyle);
    } catch (error) {
        console.error("Chargement des JSON impossible :", error);
    }
}

initialiserGraphiques();
