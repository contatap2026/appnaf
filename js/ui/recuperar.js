/* =========================================================
   PREGUNTA SECRETA — campos y hoja para configurarla.
   La respuesta se guarda cifrada en Supabase (supabase/recuperar.sql).
   ========================================================= */
window.NAF = window.NAF || {};

NAF.Pregunta = (function () {
  const LISTA = [
    "¿Cómo se llamaba tu primera mascota?",
    "¿En qué ciudad nació tu mamá?",
    "¿Cómo se llamaba tu colegio de primaria?",
    "¿Cuál era tu apodo de niño o niña?",
    "¿Cómo se llama tu profesor o profesora favorita?"
  ];

  const campos = () => `
    <label class="campo" for="pregunta">
      <span>Pregunta secreta</span>
      <select id="pregunta" required>
        <option value="">Elige una pregunta</option>
        ${LISTA.map((p) => `<option>${p}</option>`).join("")}
      </select>
    </label>
    <label class="campo" for="respuesta">
      <span>Tu respuesta</span>
      <input id="respuesta" type="text" required maxlength="60" autocomplete="off" autocapitalize="none">
      <small class="campo-ayuda">Te servirá si olvidas tu contraseña. Elige algo que otros no sepan.</small>
    </label>`;

  function validar() {
    if (!document.getElementById("pregunta").value) return "Elige una pregunta secreta.";
    if (NAF.Nube.normalizarRespuesta(document.getElementById("respuesta").value).length < 3) return "Escribe una respuesta de al menos 3 letras o números.";
    return "";
  }

  const leer = () => ({ pregunta: document.getElementById("pregunta").value, respuesta: document.getElementById("respuesta").value });

  function configurar() {
    NAF.Vistas.modal(`
      <form class="final" id="form-pregunta" style="padding:8px 0 0" novalidate>
        <h2 style="font-size:22px;font-weight:900">Pregunta secreta</h2>
        <div class="campos-hoja">${campos()}</div>
        <p class="admin-clave-mensaje" id="pregunta-mensaje" role="alert"></p>
        <div class="final-acciones">
          <button class="btn btn-azul btn-bloque" type="submit">Guardar</button>
          <button class="btn btn-blanco btn-bloque" type="button" data-cerrar>Cancelar</button>
        </div>
      </form>`);
    const form = document.getElementById("form-pregunta");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const aviso = document.getElementById("pregunta-mensaje");
      aviso.textContent = validar();
      if (aviso.textContent) return;
      const boton = form.querySelector("[type=submit]");
      boton.disabled = true;
      try {
        await NAF.Nube.guardarPregunta(leer());
        form.querySelector(".campos-hoja").innerHTML = "<p>Tu pregunta secreta quedó guardada.</p>";
        boton.remove();
        form.querySelector("[data-cerrar]").textContent = "Listo";
      } catch (err) {
        aviso.textContent = err.message;
        boton.disabled = false;
      }
    });
  }

  return { campos, validar, leer, configurar };
})();
