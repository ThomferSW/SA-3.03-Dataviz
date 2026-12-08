const listenBrainzUsername = "rob";
const listenBrainzEndpoint = `https://api.listenbrainz.org/1/user/${encodeURIComponent(listenBrainzUsername)}/listens?count=50`;
const infobulle = window.creerInfobulleGraphique();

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

        const track = listen.track_metadata || {};

        return {
            hour: date.getHours(),
            artist: track.artist_name || "Artiste non renseigné",
            track: track.track_name || track.mbid_mapping?.recording_name || "Titre non renseigné"
        };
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

    function renderChart() {
        const width = Math.max(240, Math.floor(graphElement.clientWidth));
        const compact = width < 500;
        const marge = { top: 48, right: compact ? 10 : 24, bottom: 60, left: compact ? 46 : 58 };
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
            .text("Nombre d’écoutes par heure locale");
        svg.append("desc")
            .attr("id", "description-svg-ecoutes")
            .text(`Histogramme des ${listens.length} dernières écoutes du compte public ${listenBrainzUsername}. Chaque barre indique le nombre d’écoutes à une heure de la journée, selon le fuseau horaire local de l’appareil.`);

        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", compact ? 10 : marge.left)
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
            .call(d3.axisBottom(x).tickFormat((hour) => {
                if (!compact) {
                    return `${hour}h`;
                }

                const intervalle = width < 340 ? 4 : 2;
                return hour % intervalle === 0 ? `${hour}h` : "";
            }).tickSizeOuter(0));

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", 16)
            .attr("y", (marge.top + height - marge.bottom) / 2)
            .attr("transform", `rotate(-90, 16, ${(marge.top + height - marge.bottom) / 2})`)
            .attr("text-anchor", "middle")
            .text("Nombre d’écoutes");

        const barres = svg.selectAll(".barre-heure")
            .data(ecoutesParHeure)
            .join("rect")
            .attr("class", "barre-heure")
            .attr("x", (entry) => x(entry.hour))
            .attr("y", (entry) => entry.count === 0 ? y(0) - 2 : y(entry.count))
            .attr("width", x.bandwidth())
            .attr("height", (entry) => entry.count === 0 ? 2 : y(0) - y(entry.count))
            .attr("rx", 4)
            .attr("fill", (entry) => entry.count === maximum && maximum > 0 ? couleurCorail : couleurOlive);

        infobulle.connecter(barres, (entry) => ({
            titre: `${entry.hour} h`,
            details: [
                { label: "Écoutes", valeur: `${entry.count} sur ${listens.length}` },
                { label: "Fuseau horaire", valeur: "Heure locale de l’appareil" }
            ],
            contexte: `Nombre d’écoutes enregistrées à cette heure parmi les ${listens.length} dernières écoutes du compte public « ${listenBrainzUsername} ».`
        }));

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

function drawFormatsChart(data) {
    const graphElement = document.getElementById("graphique-formats");

    if (!Array.isArray(data.items) || data.items.length === 0) {
        throw new Error("Le fichier infos.json ne contient aucun élément à compter.");
    }

    const categories = [
        { id: "support_physique", label: "Supports physiques" },
        { id: "appareil_lecture", label: "Appareils de lecture" },
        { id: "distribution_numerique", label: "Distribution numérique" }
    ];
    const palette = getComputedStyle(document.documentElement);
    const couleurs = [
        palette.getPropertyValue("--couleur-corail").trim(),
        palette.getPropertyValue("--couleur-creme").trim(),
        palette.getPropertyValue("--couleur-vert-olive").trim()
    ];
    const totaux = categories.map((categorie, index) => {
        const items = data.items.filter((item) => item.category === categorie.id);
        return { ...categorie, count: items.length, items, couleur: couleurs[index] };
    });
    function renderChart() {
        const width = Math.max(240, Math.floor(graphElement.clientWidth));
        const compact = width < 460;
        const marge = {
            top: 54,
            right: compact ? 12 : 24,
            bottom: 60,
            left: compact ? 44 : 58
        };
        const height = 340;
        const x = d3.scaleBand()
            .domain(totaux.map((entry) => entry.id))
            .range([marge.left, width - marge.right])
            .padding(0.28);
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
            .text("Nombre d’éléments recensés par famille");
        svg.append("desc")
            .attr("id", "description-svg-formats")
            .text(`Nombre d’éléments recensés par famille dans infos.json : ${totaux.map((entry) => `${entry.label}, ${entry.count}`).join("; ")}. Ce comptage ne mesure ni les ventes ni la popularité.`);
        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", marge.left)
            .attr("y", 26)
            .text("Éléments recensés par famille");

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format("d")).tickSize(-(width - marge.left - marge.right)))
            .call((axis) => axis.selectAll(".tick line").attr("class", "ligne-grille").attr("opacity", 0.35))
            .call((axis) => axis.select(".domain").remove());

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x).tickFormat((id) => {
                const categorie = categories.find((entry) => entry.id === id);
                if (!compact) {
                    return categorie.label;
                }

                return {
                    support_physique: "Support",
                    appareil_lecture: "Appareil",
                    distribution_numerique: "Numérique"
                }[id];
            }).tickSizeOuter(0));

        if (!compact) {
            svg.selectAll(".axe .tick text")
                .attr("text-anchor", "end")
                .attr("transform", "rotate(-18)")
                .attr("dx", "-0.5em")
                .attr("dy", "0.15em");
        }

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
                { label: "Éléments recensés", valeur: `${entry.count} sur ${data.items.length}` },
                { label: "Exemples", valeur: entry.items.slice(0, 3).map((item) => item.name).join(", ") || "Aucun" }
            ],
            contexte: "Comptage des repères historiques présents dans le jeu de données JSON ; ce chiffre ne représente pas des ventes."
        }));

        svg.append("text")
            .attr("class", "etiquette-axe")
            .attr("x", 16)
            .attr("y", (marge.top + height - marge.bottom) / 2)
            .attr("transform", `rotate(-90, 16, ${(marge.top + height - marge.bottom) / 2})`)
            .attr("text-anchor", "middle")
            .text("Nombre d’éléments");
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

function drawArtistsChart(listens) {
    const graphElement = document.getElementById("graphique-artistes");
    const artists = Array.from(d3.group(listens, (listen) => listen.artist), ([name, entries]) => ({
        name,
        count: entries.length,
        tracks: Array.from(new Set(entries.map((listen) => listen.track)))
    }))
        .sort((a, b) => d3.descending(a.count, b.count) || d3.ascending(a.name, b.name))
        .slice(0, 8);

    if (artists.length === 0) {
        graphElement.textContent = "Aucun artiste n’a été renvoyé par ListenBrainz.";
        return;
    }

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
            left: compact ? Math.max(100, Math.floor(width * 0.38)) : 190
        };
        const height = Math.max(300, artists.length * 38 + marge.top + marge.bottom);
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
            .text("Artistes les plus écoutés parmi les écoutes récentes");
        svg.append("desc")
            .attr("id", "description-svg-artistes")
            .text(`Classement des ${artists.length} artistes les plus présents parmi les ${listens.length} dernières écoutes de ${listenBrainzUsername} sur ListenBrainz. Les barres indiquent le nombre d’apparitions, par ordre décroissant.`);
        svg.append("text")
            .attr("class", "titre-graphique")
            .attr("x", compact ? 10 : marge.left)
            .attr("y", 24)
            .text(compact ? "Artistes les plus écoutés" : "Apparitions parmi les dernières écoutes");

        svg.append("g")
            .attr("class", "axe")
            .attr("transform", `translate(0, ${height - marge.bottom})`)
            .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("d")).tickSizeOuter(0));

        svg.append("g")
            .attr("class", "axe axe-y")
            .attr("transform", `translate(${marge.left}, 0)`)
            .call(d3.axisLeft(y)
                .tickFormat((name) => {
                    if (!compact) {
                        return name;
                    }

                    const longueurMax = Math.max(11, Math.floor((marge.left - 10) / 6));
                    return name.length > longueurMax ? `${name.slice(0, longueurMax - 1)}…` : name;
                })
                .tickSize(0))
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
            .attr("fill", (entry, index) => index === 0 ? couleurCorail : couleurOlive);

        infobulle.connecter(barres, (entry) => ({
            titre: entry.name,
            details: [
                { label: "Apparitions", valeur: `${entry.count} sur ${listens.length} écoutes` },
                { label: "Titres associés", valeur: entry.tracks.slice(0, 3).join(", ") || "Non renseignés" }
            ],
            contexte: `Classement calculé à partir des 50 dernières écoutes fournies par l’API publique ListenBrainz du compte « ${listenBrainzUsername} ».`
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

async function initializeListenBrainzChart() {
    const graphElement = document.getElementById("graphique-ecoutes");
    const artistsGraphElement = document.getElementById("graphique-artistes");

    if (!graphElement || !artistsGraphElement) {
        return;
    }

    try {
        if (!window.d3) {
            throw new Error("La bibliothèque D3.js n’a pas été chargée.");
        }

        const listens = await fetchTimeData();
        drawTimeChart(listens);
        drawArtistsChart(listens);
    } catch (error) {
        console.error("Impossible de charger les écoutes ListenBrainz :", error);
        graphElement.setAttribute("role", "alert");
        graphElement.textContent = "Impossible de charger les écoutes ListenBrainz. Vérifie ta connexion et réessaie.";
        artistsGraphElement.setAttribute("role", "alert");
        artistsGraphElement.textContent = "Impossible de charger les artistes ListenBrainz. Vérifie ta connexion et réessaie.";
    }
}

async function initializeFormatsChart() {
    const graphElement = document.getElementById("graphique-formats");

    try {
        if (!window.d3) {
            throw new Error("La bibliothèque D3.js n’a pas été chargée.");
        }

        const data = await d3.json("infos.json");
        drawFormatsChart(data);
    } catch (error) {
        console.error("Impossible de créer le graphique des formats :", error);
        graphElement.setAttribute("role", "alert");
        graphElement.textContent = "Le graphique des formats n’a pas pu être chargé. Vérifie le fichier infos.json.";
    }
}

initializeListenBrainzChart();
initializeFormatsChart();
