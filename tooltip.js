(() => {
    const tooltipId = "infobulle-dataviz";
    let tooltip = document.getElementById(tooltipId);

    if (!tooltip) {
        tooltip = document.createElement("div");
        tooltip.id = tooltipId;
        tooltip.className = "infobulle-dataviz";
        tooltip.setAttribute("role", "tooltip");
        tooltip.hidden = true;
        document.body.append(tooltip);
    }

    function positionner(x, y) {
        const marge = 12;
        const rect = tooltip.getBoundingClientRect();
        const gauche = Math.max(marge, Math.min(x + 14, window.innerWidth - rect.width - marge));
        const haut = Math.max(marge, Math.min(y + 14, window.innerHeight - rect.height - marge));

        tooltip.style.left = `${gauche}px`;
        tooltip.style.top = `${haut}px`;
    }

    function texteAccessible(informations) {
        return [
            informations.titre,
            ...(informations.details || []).map((detail) => `${detail.label} : ${detail.valeur}`),
            informations.contexte
        ]
            .filter(Boolean)
            .join(". ");
    }

    function afficher(informations, x, y) {
        tooltip.replaceChildren();

        const titre = document.createElement("strong");
        titre.className = "infobulle-titre";
        titre.textContent = informations.titre;
        tooltip.append(titre);

        if (informations.details?.length) {
            const details = document.createElement("dl");
            details.className = "infobulle-details";

            informations.details.forEach(({ label, valeur }) => {
                const ligne = document.createElement("div");
                const terme = document.createElement("dt");
                const definition = document.createElement("dd");
                terme.textContent = label;
                definition.textContent = valeur;
                ligne.append(terme, definition);
                details.append(ligne);
            });

            tooltip.append(details);
        }

        if (informations.contexte) {
            const contexte = document.createElement("p");
            contexte.className = "infobulle-contexte";
            contexte.textContent = informations.contexte;
            tooltip.append(contexte);
        }

        tooltip.hidden = false;
        tooltip.classList.add("visible");
        positionner(x, y);
    }

    function cacher() {
        tooltip.hidden = true;
        tooltip.classList.remove("visible");
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            cacher();
        }
    });

    window.creerInfobulleGraphique = () => ({
        connecter(selection, formater) {
            selection
                .attr("tabindex", 0)
                .attr("role", "img")
                .attr("aria-describedby", tooltipId)
                .on("pointerenter.infobulle", (event, donnees) => {
                    const informations = formater(donnees);
                    event.currentTarget.setAttribute("aria-label", texteAccessible(informations));
                    afficher(informations, event.clientX, event.clientY);
                })
                .on("pointermove.infobulle", (event) => positionner(event.clientX, event.clientY))
                .on("pointerleave.infobulle", cacher)
                .on("focus.infobulle", (event, donnees) => {
                    const informations = formater(donnees);
                    const rect = event.currentTarget.getBoundingClientRect();
                    event.currentTarget.setAttribute("aria-label", texteAccessible(informations));
                    afficher(informations, rect.left + rect.width / 2, rect.top + rect.height / 2);
                })
                .on("blur.infobulle", cacher);
        }
    });
})();
