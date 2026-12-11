/* Mapa de Google al pulsar (pieza común: portada y contacto/).

   Contrato (no cambiarlo; si hace falta más, atributos opcionales):
     <div class="mapa-google" data-mapa-google="<texto para q=>">
       <button type="button" class="boton boton--linea" data-mapa-cargar>Ver el mapa</button>
       <p class="mapa-google__aviso">… <a href="{{raiz}}cookies/">…</a></p>
     </div>
   Opcional: data-mapa-titulo="…" en la caja, para el title del iframe.

   Antes de pulsar no se pide nada a Google: ni iframe, ni script, ni imagen. Al pulsar se
   crea el iframe de https://www.google.com/maps?q=…&output=embed (sin clave de API) y el
   foco pasa al mapa, porque el botón desaparece. Ojo: .mapa e #mapa son la figura del
   cuerpo de «¿Dónde lo notas?»; aquí todo va con el prefijo mapa-google. */
(function () {
  'use strict';
  var cajas = document.querySelectorAll('[data-mapa-google]');
  Array.prototype.forEach.call(cajas, function (caja) {
    var boton = caja.querySelector('[data-mapa-cargar]');
    if (!boton) return;
    boton.addEventListener('click', function () {
      if (caja.querySelector('iframe')) return;
      var q = caja.getAttribute('data-mapa-google') || '';
      var mapa = document.createElement('iframe');
      mapa.src = 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed';
      mapa.title = caja.getAttribute('data-mapa-titulo') || ('Mapa de Google: ' + q);
      mapa.loading = 'lazy';
      mapa.referrerPolicy = 'no-referrer-when-downgrade';
      mapa.setAttribute('allowfullscreen', '');
      caja.appendChild(mapa);
      caja.classList.add('mapa-google--cargado');
      mapa.focus();
    });
  });
})();
