(() => {
    const bouton = document.getElementById("controle-vinyle");
    const rotation = document.getElementById("vinyle-en-rotation");
    const etat = document.getElementById("etat-vinyle");

    if (!bouton || !rotation || !etat) {
        return;
    }

    let arretee = false;

    function actualiser(annoncerEtat = false) {
        rotation.classList.toggle("vinyle-arrete", arretee);
        bouton.textContent = arretee
            ? "Lancer la rotation du vinyle"
            : "Arrêter la rotation du vinyle";
        if (annoncerEtat) {
            etat.textContent = arretee
                ? "La rotation du vinyle est arrêtée."
                : "La rotation du vinyle est en cours.";
        }
    }

    bouton.addEventListener("click", () => {
        arretee = !arretee;
        actualiser(true);
    });

    actualiser();
})();
