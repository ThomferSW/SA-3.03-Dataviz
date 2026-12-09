(() => {
    const graphElement = document.getElementById("graphique-supports");
    const sourcesElement = document.getElementById("sources-dataviz");
    const methodologyElement = document.getElementById("dataviz-methodologie");

    if (!graphElement || !sourcesElement) {
        return;
    }

    const infobulle = window.creerInfobulleGraphique();
    const palette = getComputedStyle(document.documentElement);
    const couleurs = {
        support_physique: palette.getPropertyValue("--couleur-vert-olive").trim(),
        appareil_lecture: palette.getPropertyValue("--couleur-creme").trim(),
        distribution_numerique: palette.getPropertyValue("--couleur-corail").trim(),
        apparition: palette.getPropertyValue("--couleur-corail").trim(),
        texte: palette.getPropertyValue("--couleur-creme").trim(),
        grille: palette.getPropertyValue("--couleur-vert-olive").trim()
    };
    const categories = [
        { id: "support_physique", label: "Support physique" },
        { id: "appareil_lecture", label: "Appareil de lecture" },
        { id: "distribution_numerique", label: "Distribution numérique" }
    ];

    function afficherSources(sources) {
        sourcesElement.replaceChildren();

        const label = document.createElement("strong");
        label.textContent = "Données du JSON compilées à partir de : ";
        sourcesElement.append(label);

        if (!Array.isArray(sources) || sources.length === 0) {
            sourcesElement.append("références non renseignées dans infos.json.");
            return;
        }

        sources.forEach((source, index) => {
            if (index > 0) {
                sourcesElement.append(", ");
            }

            const lien = document.createElement("a");
            lien.href = source.url;
            lien.target = "_blank";
            lien.rel = "noopener noreferrer";
            lien.textContent = source.name;
            lien.title = source.use;
            sourcesElement.append(lien);
        });
    }

    function anneeInitialePeriode(periode) {
        const correspondance = String(periode || "").match(/\d{4}/);
        return correspondance ? Number(correspondance[0]) : null;
    }

    function anneeFinalePeriode(periode) {
        const correspondances = String(periode || "").match(/\d{4}/g);
        return correspondances && correspondances.length > 1
            ? Number(correspondances[correspondances.length - 1])
            : null;
    }

    function creerGraphique(data) {
        if (!Array.isArray(data.items) || data.items.length === 0 || !data.metadata?.period) {
            throw new Error("Le fichier infos.json ne contient pas les supports ou la période attendue.");
        }

        const items = data.items
            .filter((item) => Number.isFinite(item.introduced) && Number.isFinite(item.popular_from))
            .sort((a, b) => a.introduced - b.introduced)
            .map((item) => {
                const debutDeclin = anneeInitialePeriode(item.decline_period);
                const debutRegain = anneeInitialePeriode(item.revival_period);
                const finRegain = anneeFinalePeriode(item.revival_period);

                return {
                    ...item,
                    finPopularite: Math.max(item.popular_from, debutDeclin ?? data.metadata.period.end),
                    debutRegain,
                    finRegain: finRegain ?? data.metadata.period.end,
                    nomCategorie: categories.find((categorie) => categorie.id === item.category)?.label || item.category
                };
            });

        if (items.length === 0) {
            throw new Error("Aucun support ne contient de dates utilisables pour le graphique.");
        }

        methodologyElement.textContent = data.metadata.methodology;
        afficherSources(data.sources);
        graphElement.setAttribute("role", "region");
        graphElement.setAttribute("aria-labelledby", "titre-supports");
        graphElement.setAttribute("aria-describedby", "description-supports dataviz-methodologie");

        function dessiner() {
            const largeur = Math.max(240, Math.floor(graphElement.clientWidth));
            const compact = largeur < 540;
            const marge = {
                haut: compact ? 112 : 96,
                droite: compact ? 12 : 30,
                bas: compact ? 42 : 48,
                gauche: compact ? Math.max(112, Math.floor(largeur * 0.4)) : 320
            };
            const hauteur = Math.max(470, items.length * 34 + marge.haut + marge.bas);
            const debut = data.metadata.period.start;
            const fin = data.metadata.period.end;
            const echelleX = d3.scaleLinear()
                .domain([debut - 7, fin + 4])
                .range([marge.gauche, largeur - marge.droite]);
            const echelleY = d3.scaleBand()
                .domain(items.map((item) => item.id))
                .range([marge.haut, hauteur - marge.bas])
                .padding(0.3);

            graphElement.replaceChildren();

            const svg = d3.select(graphElement)
                .append("svg")
                .attr("viewBox", `0 0 ${largeur} ${hauteur}`)
                .attr("role", "group")
                .attr("aria-labelledby", "titre-svg-supports description-svg-supports");

            svg.append("title")
                .attr("id", "titre-svg-supports")
                .text("Chronologie des supports musicaux");
            svg.append("desc")
                .attr("id", "description-svg-supports")
                .text(`Chronologie de ${items.length} supports entre ${debut} et ${fin}. Pour chaque support, le point indique l’année d’apparition, la barre colorée la période de popularité estimée et son contour un éventuel regain d’intérêt.`);

            svg.append("text")
                .attr("class", "titre-graphique")
                .attr("x", 24)
                .attr("y", 20)
                .text(compact ? "Chronologie des supports" : "La chronologie des supports musicaux (1877–2026)");

            const legende = svg.append("g").attr("aria-hidden", "true");
            const positionsLegende = compact
                ? [
                    { categorie: categories[0], x: 12, y: 44, label: "Support" },
                    { categorie: categories[1], x: 112, y: 44, label: "Appareil" },
                    { categorie: categories[2], x: 12, y: 68, label: "Numérique" }
                ]
                : [
                    { categorie: categories[0], x: 24, y: 44 },
                    { categorie: categories[1], x: 24 + 145, y: 44 },
                    { categorie: categories[2], x: 24, y: 68 }
                ];

            positionsLegende.forEach(({ categorie, x, y, label }) => {
                const element = legende.append("g")
                    .attr("transform", `translate(${x}, ${y})`);

                element.append("rect")
                    .attr("width", 12)
                    .attr("height", 12)
                    .attr("rx", 2)
                    .attr("fill", couleurs[categorie.id]);
                element.append("text")
                    .attr("class", "legende-texte")
                    .attr("x", 18)
                    .attr("y", 13)
                    .text(label || categorie.label);
            });

            const legendeApparition = legende.append("g")
                .attr("transform", compact
                    ? "translate(112, 68)"
                    : `translate(${24 + 180}, 68)`);
            legendeApparition.append("circle")
                .attr("cx", 5)
                .attr("cy", 5)
                .attr("r", 5)
                .attr("fill", couleurs.apparition);
            legendeApparition.append("text")
                .attr("class", "legende-texte")
                .attr("x", 16)
                .attr("y", 9)
                .text("Apparition");

            const legendeRegain = legende.append("g")
                .attr("transform", compact
                    ? "translate(12, 92)"
                    : `translate(${24 + 285}, 68)`);
            legendeRegain.append("line")
                .attr("x1", 0)
                .attr("x2", 16)
                .attr("y1", 5)
                .attr("y2", 5)
                .attr("stroke", couleurs.apparition)
                .attr("stroke-width", 3);
            legendeRegain.append("text")
                .attr("class", "legende-texte")
                .attr("x", 22)
                .attr("y", 4)
                .text("Regain");

            const anneesRepere = echelleX.ticks(6);
            svg.append("g")
                .selectAll("line")
                .data(anneesRepere)
                .join("line")
                .attr("class", "ligne-grille")
                .attr("x1", (annee) => echelleX(annee))
                .attr("x2", (annee) => echelleX(annee))
                .attr("y1", marge.haut)
                .attr("y2", hauteur - marge.bas)
                .attr("opacity", 0.35);

            const lignes = svg.append("g")
                .selectAll("g")
                .data(items, (item) => item.id)
                .join("g")
                .attr("transform", (item) => `translate(0, ${echelleY(item.id)})`);

            lignes.append("text")
                .attr("class", "etiquette-support")
                .attr("x", marge.gauche - 10)
                .attr("y", echelleY.bandwidth() / 2)
                .attr("text-anchor", "end")
                .attr("dominant-baseline", "middle")
                .text((item) => {
                    if (!compact) {
                        return item.name;
                    }

                    const longueurMax = Math.max(10, Math.floor((marge.gauche - 16) / 6));
                    return item.name.length > longueurMax
                        ? `${item.name.slice(0, longueurMax - 1)}…`
                        : item.name;
                });

            lignes.append("rect")
                .attr("class", "barre-popularite")
                .attr("x", (item) => echelleX(item.popular_from))
                .attr("y", echelleY.bandwidth() * 0.2)
                .attr("width", (item) => Math.max(2, echelleX(item.finPopularite) - echelleX(item.popular_from)))
                .attr("height", echelleY.bandwidth() * 0.6)
                .attr("rx", echelleY.bandwidth() * 0.3)
                .attr("fill", (item) => couleurs[item.category] || couleurs.texte)
                .attr("stroke", couleurs.texte)
                .attr("stroke-width", 1)
                .attr("stroke-opacity", 0.25)
                .attr("opacity", 0.92);

            infobulle.connecter(lignes.selectAll(".barre-popularite"), (item) => ({
                titre: item.name,
                details: [
                    { label: "Famille", valeur: item.nomCategorie },
                    { label: "Première apparition", valeur: String(item.introduced) },
                    { label: "Popularité estimée", valeur: `${item.popular_from}–${item.finPopularite}` },
                    { label: "Période de pic", valeur: item.peak_period },
                    { label: "Statut en 2026", valeur: item.status_2026 }
                ],
                contexte: item.description
            }));

            const lignesRegain = lignes.filter((item) => item.debutRegain !== null);

            lignesRegain.append("line")
                .attr("class", "lien-regain")
                .attr("x1", (item) => echelleX(item.finPopularite))
                .attr("x2", (item) => echelleX(item.debutRegain))
                .attr("y1", echelleY.bandwidth() / 2)
                .attr("y2", echelleY.bandwidth() / 2)
                .attr("stroke", couleurs.apparition)
                .attr("stroke-width", 1.5)
                .attr("stroke-dasharray", "3 4")
                .attr("opacity", 0.7);

            lignesRegain.append("rect")
                .attr("class", "barre-regain")
                .attr("x", (item) => echelleX(item.debutRegain))
                .attr("y", echelleY.bandwidth() * 0.22)
                .attr("width", (item) => Math.max(3, echelleX(item.finRegain) - echelleX(item.debutRegain)))
                .attr("height", echelleY.bandwidth() * 0.56)
                .attr("rx", echelleY.bandwidth() * 0.28)
                .attr("fill", "none")
                .attr("stroke", couleurs.apparition)
                .attr("stroke-width", 2);

            infobulle.connecter(lignes.selectAll(".barre-regain"), (item) => ({
                titre: `${item.name} — regain d’intérêt`,
                details: [
                    { label: "Période de regain estimée", valeur: `${item.debutRegain}–${item.finRegain}` },
                    { label: "Première apparition", valeur: String(item.introduced) },
                    { label: "Statut en 2026", valeur: item.status_2026 }
                ],
                contexte: item.description
            }));

            lignes.append("circle")
                .attr("cx", (item) => echelleX(item.introduced))
                .attr("cy", echelleY.bandwidth() / 2)
                .attr("r", 5)
                .attr("fill", couleurs.texte)
                .attr("stroke", couleurs.apparition)
                .attr("stroke-width", 2);

            infobulle.connecter(lignes.selectAll("circle"), (item) => ({
                titre: item.name,
                details: [
                    { label: "Apparition", valeur: String(item.introduced) },
                    { label: "Famille", valeur: item.nomCategorie },
                    { label: "Technologie", valeur: item.medium },
                    { label: "Statut en 2026", valeur: item.status_2026 }
                ],
                contexte: item.description
            }));

            svg.append("g")
                .attr("class", "axe")
                .attr("transform", `translate(0, ${hauteur - marge.bas})`)
                .call(d3.axisBottom(echelleX).ticks(compact ? 4 : 6).tickFormat(d3.format("d")).tickSizeOuter(0));
        }

        dessiner();

        if ("ResizeObserver" in window) {
            let derniereLargeur = Math.floor(graphElement.clientWidth);
            new ResizeObserver(() => {
                const largeur = Math.floor(graphElement.clientWidth);
                if (largeur !== derniereLargeur) {
                    derniereLargeur = largeur;
                    dessiner();
                }
            }).observe(graphElement);
        }
    }

    async function chargerDonnees() {
        try {
            if (!window.d3) {
                throw new Error("La bibliothèque D3.js n'a pas été chargée.");
            }

            const data = await d3.json("infos.json");
            creerGraphique(data);
        } catch (error) {
            console.error("Impossible de créer la dataviz :", error);
            graphElement.setAttribute("role", "alert");
            graphElement.textContent = "Le graphique n'a pas pu être chargé. Ouvre la page depuis un serveur web et vérifie le fichier infos.json.";
        }
    }

    chargerDonnees();
})();
