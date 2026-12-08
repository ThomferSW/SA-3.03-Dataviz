(() => {
    const menu = document.getElementById("menu-graphiques");
    const resume = menu?.querySelector("summary");

    if (!menu || !resume) {
        return;
    }

    menu.addEventListener("focusin", () => {
        if (resume.matches(":focus-visible")) {
            menu.open = true;
        }
    });

    menu.addEventListener("focusout", (event) => {
        if (!menu.contains(event.relatedTarget)) {
            menu.open = false;
        }
    });
})();
