/* «¿Dónde lo notas?»: el índice de tratamientos filtrado por zona del cuerpo y por tipo.
   Sin JS se ve la lista entera (está en el HTML). Los botones de zona son el control
   accesible; los puntos de la figura son un atajo para el ratón y el dedo. */
(function () {
  'use strict';
  var d = document, w = window;
  var raiz = d.getElementById('tratamientos');
  if (!raiz) return;
  var reducido = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mapa = d.getElementById('mapa');
  var vista = mapa.querySelector('.mapa__vista');
  var items = Array.prototype.slice.call(raiz.querySelectorAll('.tratamiento'));
  var botonesZona = Array.prototype.slice.call(mapa.querySelectorAll('.mapa__zonas button'));
  var botonesTipo = Array.prototype.slice.call(raiz.querySelectorAll('.filtro button'));
  var grupos = Array.prototype.slice.call(mapa.querySelectorAll('.mapa__puntos g'));
  var estado = d.getElementById('indice-estado');
  var vacio = d.getElementById('indice-vacio');

  var NOMBRES = {
    cuello: 'el cuello', hombro: 'el hombro', espalda: 'la espalda', codo: 'el codo y la muñeca',
    cadera: 'la cadera', rodilla: 'la rodilla', tobillo: 'el tobillo', pie: 'el pie',
    respiracion: 'la respiración', nervioso: 'el sistema nervioso', infantil: 'bebés y niños'
  };
  var TIPOS = { fisio: 'de fisioterapia', podo: 'de podología' };
  var zona = 'todo', tipo = 'todo';

  var casa = function (li, z, t) {
    return (z === 'todo' || li.dataset.zonas.split(' ').indexOf(z) !== -1) && (t === 'todo' || li.dataset.tipo === t);
  };

  // Recuentos por zona (se ven en la versión sobria: el dato en lugar del dibujo)
  botonesZona.forEach(function (b) {
    var n = items.filter(function (li) { return casa(li, b.dataset.zona, 'todo'); }).length;
    var s = d.createElement('span');
    s.className = 'zona__n';
    s.textContent = String(n);
    s.setAttribute('aria-hidden', 'true');
    b.appendChild(d.createTextNode(' '));
    b.appendChild(s);
  });

  function aplicar(animar) {
    var n = 0;
    items.forEach(function (li) {
      var ver = casa(li, zona, tipo);
      li.hidden = !ver;
      li.classList.remove('tratamiento--entra');
      if (ver) {
        if (animar && !reducido) {
          void li.offsetWidth; // reinicia la animación
          li.style.animationDelay = Math.min(n, 10) * 35 + 'ms';
          li.classList.add('tratamiento--entra');
        }
        n++;
      }
    });
    var texto = n === 1 ? '1 tratamiento' : n + ' tratamientos';
    if (tipo !== 'todo') texto += ' ' + TIPOS[tipo];
    if (zona !== 'todo') texto += ' para ' + NOMBRES[zona];
    estado.textContent = texto;
    vacio.hidden = n !== 0;
    botonesZona.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.zona === zona)); });
    botonesTipo.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo)); });
    grupos.forEach(function (g) { g.classList.toggle('activa', g.dataset.zona === zona); });
    d.dispatchEvent(new CustomEvent('cfp:indice'));
  }

  botonesZona.forEach(function (b) {
    b.addEventListener('click', function () { zona = b.dataset.zona; aplicar(true); });
  });
  botonesTipo.forEach(function (b) {
    b.addEventListener('click', function () { tipo = b.dataset.tipo; aplicar(true); });
  });
  grupos.forEach(function (g) {
    g.addEventListener('click', function () {
      zona = zona === g.dataset.zona ? 'todo' : g.dataset.zona;
      aplicar(true);
    });
  });
  d.getElementById('indice-todo').addEventListener('click', function () {
    zona = 'todo'; tipo = 'todo'; aplicar(true);
    botonesZona[0].focus();
  });

  /* Al pasar por un tratamiento (con ratón y en escritorio), su dibujo ocupa el sitio de
     la figura y se traza: el mismo hilo que dibuja el cuerpo dibuja la técnica. */
  var conHover = w.matchMedia('(hover: hover) and (min-width: 980px)');
  var temporizador = 0, actual = null;
  function mostrar(li) {
    if (!conHover.matches || d.documentElement.classList.contains('densidad-sobria')) return;
    clearTimeout(temporizador);
    if (actual === li) return;
    actual = li;
    var svg = li.querySelector('.tratamiento__ilu svg');
    if (!svg) return;
    var copia = svg.cloneNode(true);
    vista.textContent = '';
    vista.appendChild(copia);
    vista.style.color = li.dataset.tipo === 'podo' ? 'var(--verde-texto)' : '';
    mapa.classList.add('mapa--vista');
    if (reducido) return;
    copia.querySelectorAll('path, circle, rect').forEach(function (el, i) {
      var largo = el.getTotalLength ? el.getTotalLength() : 0;
      if (!largo || el.getAttribute('stroke-dasharray')) return;
      el.style.strokeDasharray = largo;
      el.style.strokeDashoffset = largo;
      el.style.transition = 'stroke-dashoffset .7s cubic-bezier(.16,1,.3,1) ' + (i * 0.05) + 's';
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.strokeDashoffset = '0'; }); });
    });
  }
  function ocultar() {
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { actual = null; mapa.classList.remove('mapa--vista'); }, 140);
  }
  items.forEach(function (li) {
    li.addEventListener('mouseenter', function () { mostrar(li); });
    li.addEventListener('mouseleave', ocultar);
    li.addEventListener('focusin', function () { mostrar(li); });
    li.addEventListener('focusout', ocultar);
  });

  aplicar(false);
})();
