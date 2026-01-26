  (function initProductRails() {
    const rails = document.querySelectorAll("[data-pr-rail]");
    if (!rails.length) return;

    rails.forEach((rail) => {
      const viewport = rail.querySelector(".pr-rail__viewport");
      const leftBtn = rail.querySelector(".pr-rail__nav--left");
      const rightBtn = rail.querySelector(".pr-rail__nav--right");

      if (!viewport || !leftBtn || !rightBtn) return;

      function updateButtons() {
        const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
        const atStart = viewport.scrollLeft <= 1;
        const atEnd = viewport.scrollLeft >= maxScrollLeft - 1;

        leftBtn.classList.toggle("is-hidden", atStart);
        rightBtn.classList.toggle("is-hidden", atEnd);
      }

      function scrollByPage(direction) {
        const amount = Math.round(viewport.clientWidth * 0.85) * direction;
        viewport.scrollBy({ left: amount, behavior: "smooth" });
      }

      leftBtn.addEventListener("click", () => scrollByPage(-1));
      rightBtn.addEventListener("click", () => scrollByPage(1));

      viewport.addEventListener("scroll", () => requestAnimationFrame(updateButtons));
      window.addEventListener("resize", updateButtons);

      updateButtons();
    });
  })();
