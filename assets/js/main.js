document.getElementById("year").textContent = new Date().getFullYear();
document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const value = button.getAttribute("data-copy");
    try {
      await navigator.clipboard.writeText(value);
      const old = button.textContent;
      button.textContent = "Kopiert!";
      setTimeout(() => button.textContent = old, 1400);
    } catch { button.textContent = "Kopiering ikke tilgjengelig"; }
  });
});
