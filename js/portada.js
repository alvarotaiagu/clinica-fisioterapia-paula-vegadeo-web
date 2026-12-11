/* Portada, tanda 2: el movimiento de método, equipo, instalaciones y cartel de Pilates.
   El contenido no depende de esto. Sin GSAP o con movimiento reducido no se pone ninguna
   clase y todo sale en su estado final: los nudos del método llenos, su línea entera, los
   retratos abiertos y las fotos en su sitio.
   - Método: la línea avanza con el scroll (ScrollTrigger) y enciende cada nudo al llegar:
     cuenta el orden de los pasos.
   - Retratos, fotos de la clínica y la curva del cartel: aparecen una vez al entrar
     (IntersectionObserver; ScrollTrigger con once no dispara si ya está en pantalla). */
(function () {
  'use strict';
  var d = document, w = window, html = d.documentElement;
  var reducido = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducido || !(w.gsap && w.ScrollTrigger) || !('IntersectionObserver' in w)) return;
  w.gsap.registerPlugin(w.ScrollTrigger);
  html.classList.add('mov-portada');

  /* ---------- Aparecer una vez ---------- */
  var io = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  Array.prototype.forEach.call(d.querySelectorAll('[data-aparece]'), function (el) { io.observe(el); });

  /* ---------- Método: la línea que une los pasos ---------- */
  var marco = d.querySelector('.pasos-marco');
  var linea = marco && marco.querySelector('.metodo__linea');
  if (!marco || !linea) return;
  var pasos = Array.prototype.slice.call(marco.querySelectorAll('.paso'));
  var marcas = [];
  // dónde cae cada nudo a lo largo de la línea (0…1); en móvil la línea es vertical
  function medir() {
    var vertical = linea.offsetWidth < 4;
    var largo = Math.max(1, vertical ? linea.offsetHeight : linea.offsetWidth);
    marcas = pasos.map(function (p) {
      var n = p.querySelector('.paso__nudo');
      var pos = vertical
        ? p.offsetTop + n.offsetTop + n.offsetHeight / 2 - linea.offsetTop
        : p.offsetLeft + n.offsetLeft + n.offsetWidth / 2 - linea.offsetLeft;
      return Math.max(0, pos) / largo;
    });
  }
  function pintar(avance) {
    marco.style.setProperty('--avance', avance.toFixed(4));
    pasos.forEach(function (p, i) { p.classList.toggle('paso--hecho', avance >= marcas[i] - 0.002); });
  }
  medir();
  html.classList.add('metodo-scrub');
  var st = w.ScrollTrigger.create({
    trigger: marco,
    start: 'top 82%',
    end: 'bottom 58%',
    onUpdate: function (s) { pintar(s.progress); },
    onRefresh: function (s) { medir(); pintar(s.progress); }
  });
  pintar(st.progress);
})();
