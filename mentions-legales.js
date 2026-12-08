(() => {
    const liens = Array.from(document.querySelectorAll(".mentions-legales-trigger"));
    const modale = document.getElementById("fenetre-mentions-legales");
    const boutonFermer = modale?.querySelector(".modale-mentions-fermer");

    if (liens.length === 0 || !modale || !boutonFermer) {
        return;
    }

    let lienDeclencheur;

    function ouvrir() {
        if (modale.hidden) {
            lienDeclencheur = document.activeElement;
            modale.hidden = false;
            document.body.classList.add("modale-ouverte");
            boutonFermer.focus();
        }
    }

    function fermer() {
        if (modale.hidden) {
            return;
        }

        modale.hidden = true;
        document.body.classList.remove("modale-ouverte");
        lienDeclencheur?.focus();
    }

    liens.forEach((lien) => {
        lien.addEventListener("click", (event) => {
            event.preventDefault();
            ouvrir();
        });
    });
    boutonFermer.addEventListener("click", fermer);

    document.addEventListener("keydown", (event) => {
        if (modale.hidden) {
            return;
        }

        if (event.key === "Escape") {
            fermer();
            return;
        }

        if (event.key === "Tab") {
            const elements = Array.from(modale.querySelectorAll("a[href], button:not([disabled])"));
            const premier = elements[0];
            const dernier = elements[elements.length - 1];
            const indexActif = elements.indexOf(document.activeElement);

            if (indexActif === -1) {
                event.preventDefault();
                (event.shiftKey ? dernier : premier).focus();
            } else if (event.shiftKey && indexActif === 0) {
                event.preventDefault();
                dernier.focus();
            } else if (!event.shiftKey && indexActif === elements.length - 1) {
                event.preventDefault();
                premier.focus();
            }
        }
    });
})();
