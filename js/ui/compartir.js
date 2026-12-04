/* =========================================================
   COMPARTIR — código QR y enlace para invitar a otras personas.
   El QR es una imagen fija (qr-app.png) y funciona sin internet.
   Si cambia la dirección de la app, hay que generar otro.
   ========================================================= */
window.NAF = window.NAF || {};

NAF.Compartir = (function () {
  const ENLACE = "https://contatap2026.github.io/appnaf/";

  function abrir() {
    NAF.Vistas.modal(`
      <div class="final" style="padding:8px 0 0">
        <h2 style="font-size:22px;font-weight:900">Comparte NAF Aprende</h2>
        <p style="color:var(--texto-suave)">Pide que escaneen este código con la cámara del celular.</p>
        <img class="qr-imagen" src="img/qr-app.png" alt="Código QR para abrir NAF Aprende" width="240" height="240">
        <p class="qr-enlace">${ENLACE}</p>
        <div class="final-acciones">
          ${navigator.share ? `<button class="btn btn-azul btn-bloque" type="button" id="qr-enviar">Enviar enlace</button>` : ""}
          <button class="btn btn-blanco btn-bloque" type="button" id="qr-copiar">Copiar enlace</button>
        </div>
      </div>`);
    const enviar = document.getElementById("qr-enviar");
    if (enviar) enviar.addEventListener("click", () => {
      navigator.share({ title: "NAF Aprende", text: "Aprende a cumplir con la SUNAT, paso a paso.", url: ENLACE }).catch(() => {});
    });
    document.getElementById("qr-copiar").addEventListener("click", async (e) => {
      const boton = e.currentTarget;
      try {
        await navigator.clipboard.writeText(ENLACE);
        boton.textContent = "Enlace copiado";
      } catch (err) {
        boton.textContent = "Mantén presionado el enlace para copiarlo";
      }
    });
  }

  document.addEventListener("click", (e) => { if (e.target.closest("[data-compartir]")) abrir(); });

  return { abrir };
})();
