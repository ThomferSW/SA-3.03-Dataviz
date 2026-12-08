(() => {
    function initialiserModale(selecteurLiens, idModale) {
        const liens = Array.from(document.querySelectorAll(selecteurLiens));
        const modale = document.getElementById(idModale);
        const boutonFermer = modale?.querySelector(".fenetre-modale-fermer");

        if (liens.length === 0 || !modale || !boutonFermer) {
            return;
        }

        let lienDeclencheur;

        function ouvrir(lien) {
            if (!modale.open) {
                lienDeclencheur = lien;
                document.body.classList.add("modale-ouverte");
                modale.showModal();
                boutonFermer.focus();
            }
        }

        function fermer() {
            if (!modale.open) {
                return;
            }

            modale.close();
            document.body.classList.remove("modale-ouverte");
            lienDeclencheur?.focus();
            lienDeclencheur = null;
        }

        liens.forEach((lien) => {
            lien.addEventListener("click", (event) => {
                event.preventDefault();
                ouvrir(lien);
            });
        });
        boutonFermer.addEventListener("click", fermer);

        modale.addEventListener("cancel", (event) => {
            event.preventDefault();
            fermer();
        });

        modale.addEventListener("click", (event) => {
            if (event.target === modale) {
                fermer();
            }
        });
    }

    initialiserModale(".mentions-legales-trigger", "fenetre-mentions-legales");
    initialiserModale(".a-propos-trigger", "fenetre-a-propos");
})();
