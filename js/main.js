/* Clínica de Fisioterapia Paula: comportamiento común a todas las páginas.
   Cabecera, menú móvil, aviso de cookies, mandos de maqueta, la cuerda del hero
   y el hilo de la página. Todo funciona sin GSAP: GSAP/ScrollTrigger solo dibujan
   el hilo con el scroll; sin ellos (o con movimiento reducido) el hilo sale entero. */
(function () {
  'use strict';
  var d = document, w = window, html = d.documentElement;
  var reducido = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conGsap = !!(w.gsap && w.ScrollTrigger);
  var movimiento = !reducido && conGsap;
  if (conGsap) w.gsap.registerPlugin(w.ScrollTrigger);
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- Cabecera: sombra al bajar (sin escuchar el scroll) ---------- */
  var cabecera = d.getElementById('cabecera');
  if (cabecera && 'IntersectionObserver' in w) {
    var testigo = d.createElement('div');
    testigo.setAttribute('aria-hidden', 'true');
    testigo.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
    d.body.prepend(testigo);
    new IntersectionObserver(function (e) {
      cabecera.classList.toggle('cabecera--sombra', !e[0].isIntersecting);
    }).observe(testigo);
  }

  /* ---------- Menú móvil ---------- */
  var boton = d.getElementById('abrir-menu');
  var menu = d.getElementById('menu');
  function cerrarMenu(devolverFoco) {
    if (!menu.classList.contains('menu--abierto')) return;
    menu.classList.remove('menu--abierto');
    html.classList.remove('menu-abierto');
    boton.setAttribute('aria-expanded', 'false');
    boton.querySelector('.cabecera__boton-texto').textContent = 'Menú';
    if (devolverFoco) boton.focus();
  }
  if (boton && menu) {
    boton.addEventListener('click', function () {
      var abrir = !menu.classList.contains('menu--abierto');
      if (!abrir) { cerrarMenu(false); return; }
      menu.classList.add('menu--abierto');
      html.classList.add('menu-abierto');
      boton.setAttribute('aria-expanded', 'true');
      boton.querySelector('.cabecera__boton-texto').textContent = 'Cerrar';
      // El foco, cuando el enlace ya es visible: la visibilidad que hereda de .menu puede
      // tardar algún fotograma (con movimiento reducido, ul y li transicionan «all»).
      var primero = menu.querySelector('a'), intentos = 0;
      var enfocar = function () {
        if (!primero || !menu.classList.contains('menu--abierto')) return;
        primero.focus();
        if (d.activeElement !== primero && ++intentos < 10) requestAnimationFrame(enfocar);
      };
      requestAnimationFrame(enfocar);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenu(true); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarMenu(false); });
    w.matchMedia('(min-width: 980px)').addEventListener('change', function (m) { if (m.matches) cerrarMenu(false); });
  }

  /* ---------- Aviso de cookies (solo recuerda que se vio) ---------- */
  var CLAVE_AVISO = 'cfp-aviso-visto';
  var aviso = d.getElementById('cookies');
  var visto = false;
  try { visto = localStorage.getItem(CLAVE_AVISO) === '1'; } catch (e) {}
  if (aviso && !visto) {
    aviso.hidden = false;
    html.classList.add('cookies-visibles');
    d.getElementById('cookies-vale').addEventListener('click', function () {
      try { localStorage.setItem(CLAVE_AVISO, '1'); } catch (e) {}
      aviso.hidden = true;
      html.classList.remove('cookies-visibles');
    });
  }

  /* ---------- MANDOS DE MAQUETA (no viajan al cliente): solo con ?revision ---------- */
  var mandos = d.getElementById('mandos');
  if (mandos && html.classList.contains('revision')) {
    mandos.hidden = false;
    var marcar = function () {
      var sobria = html.classList.contains('densidad-sobria');
      var paleta = html.classList.contains('paleta-pino') ? 'pino' : html.classList.contains('paleta-ciruela') ? 'ciruela' : 'ria';
      mandos.querySelectorAll('[data-densidad]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.densidad === 'sobria') === sobria)); });
      mandos.querySelectorAll('[data-paleta]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.paleta === paleta)); });
      var q = new URLSearchParams(location.search);
      q.set('revision', '');
      if (sobria) q.set('densidad', 'sobria'); else q.delete('densidad');
      if (paleta !== 'ria') q.set('paleta', paleta); else q.delete('paleta');
      history.replaceState(null, '', location.pathname + '?' + q.toString().replace('revision=', 'revision') + location.hash);
    };
    mandos.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.densidad) html.classList.toggle('densidad-sobria', b.dataset.densidad === 'sobria');
      if (b.dataset.paleta) {
        html.classList.remove('paleta-pino', 'paleta-ciruela');
        if (b.dataset.paleta !== 'ria') html.classList.add('paleta-' + b.dataset.paleta);
      }
      marcar();
      d.dispatchEvent(new CustomEvent('cfp:densidad'));
    });
    marcar();
  }
  /* fin de MANDOS DE MAQUETA */

  /* ---------- Utilidades de medida ---------- */
  function cajaPagina(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + w.scrollX, y: r.top + w.scrollY, w: r.width, h: r.height, der: r.right + w.scrollX, abajo: r.bottom + w.scrollY };
  }
  // Punto de un <path> de SVG (a esa longitud) en coordenadas de la página
  function puntoPagina(path, largo) {
    var p = path.getPointAtLength(largo);
    var m = path.getScreenCTM();
    var pt = (path.ownerSVGElement || path).createSVGPoint();
    pt.x = p.x; pt.y = p.y;
    pt = pt.matrixTransform(m);
    return { x: pt.x + w.scrollX, y: pt.y + w.scrollY };
  }

  /* ---------- La cuerda del hero: el hilo que sale de la elipse y se estira ---------- */
  var cuerda = d.getElementById('cuerda');
  var hero = cuerda && cuerda.closest('.hero');
  var elipseHero = hero && hero.querySelector('.hero__elipse path');
  var C = null; // geometría y estado de la cuerda
  function medirCuerda() {
    if (!cuerda || !elipseHero) return null;
    var h = cajaPagina(hero);
    var p = puntoPagina(elipseHero, 0); // la elipse empieza abajo: de ahí sale el hilo
    var x0 = p.x - h.x, y0 = p.y - h.y + 1, y1 = h.h;
    if (y1 - y0 < 40) return null;
    return { x0: x0, y0: y0, y1: y1, finPagina: { x: p.x, y: h.abajo } };
  }
  function pintarCuerda(desvio, yAgarre) {
    var trazo = cuerda.querySelector('.cuerda__trazo');
    var ym = yAgarre == null ? (C.y0 + C.y1) / 2 : yAgarre;
    // la curva cuadrática pasa por la mitad del control: el doble del desvío llega al dedo
    trazo.setAttribute('d', 'M' + C.x0 + ' ' + C.y0 + 'Q' + (C.x0 + desvio * 2) + ' ' + ym + ' ' + C.x0 + ' ' + C.y1);
  }
  function montarCuerda() {
    C = medirCuerda();
    if (!C) { html.classList.remove('cuerda-lista'); return; }
    var agarre = cuerda.querySelector('.cuerda__agarre');
    agarre.style.left = (C.x0 - 28) + 'px';
    agarre.style.top = C.y0 + 'px';
    agarre.style.height = (C.y1 - C.y0) + 'px';
    pintarCuerda(0);
    html.classList.add('cuerda-lista');
  }
  if (cuerda) {
    var desvio = 0, vel = 0, yAgarre = null, tirando = false, idTirar = null, bucle = 0, ultimo = 0;
    var MAX = 70;
    var agarre = cuerda.querySelector('.cuerda__agarre');
    var paso = function (t) {
      var dt = Math.min(0.032, (t - (ultimo || t)) / 1000) || 0.016;
      ultimo = t;
      if (!tirando) {
        // muelle amortiguado: vuelve al centro vibrando, como la banda de Pilates
        var k = 220, c = 7;
        vel += (-k * desvio - c * vel) * dt;
        desvio += vel * dt;
      }
      pintarCuerda(desvio, yAgarre);
      if (tirando || Math.abs(desvio) > 0.15 || Math.abs(vel) > 0.5) bucle = requestAnimationFrame(paso);
      else { desvio = 0; vel = 0; yAgarre = null; pintarCuerda(0); bucle = 0; ultimo = 0; }
    };
    var arrancar = function () { if (!bucle) { ultimo = 0; bucle = requestAnimationFrame(paso); } };
    var blando = function (x) { return MAX * Math.tanh(x / MAX); };
    var posicion = function (e) {
      var r = cuerda.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    agarre.addEventListener('pointerdown', function (e) {
      if (!C) return;
      tirando = true; idTirar = e.pointerId;
      agarre.setPointerCapture(e.pointerId);
      cuerda.classList.add('cuerda--tirando');
      var p = posicion(e);
      yAgarre = Math.max(C.y0 + 10, Math.min(C.y1 - 10, p.y));
      desvio = blando(p.x - C.x0); vel = 0;
      arrancar();
    });
    agarre.addEventListener('pointermove', function (e) {
      if (!C) return;
      if (tirando && e.pointerId === idTirar) {
        var p = posicion(e);
        var antes = desvio;
        desvio = blando(p.x - C.x0);
        vel = (desvio - antes) * 60;
        yAgarre = Math.max(C.y0 + 10, Math.min(C.y1 - 10, p.y));
      } else if (e.pointerType === 'mouse' && !tirando && !reducido) {
        // con el ratón, pasar por encima rápido la pulsa como una cuerda
        vel += Math.max(-260, Math.min(260, (e.movementX || 0) * 22));
        yAgarre = Math.max(C.y0 + 10, Math.min(C.y1 - 10, posicion(e).y));
        arrancar();
      }
    });
    var soltar = function (e) {
      if (!tirando || e.pointerId !== idTirar) return;
      tirando = false; idTirar = null;
      cuerda.classList.remove('cuerda--tirando');
      if (reducido) { desvio = 0; vel = 0; }
      arrancar();
    };
    agarre.addEventListener('pointerup', soltar);
    agarre.addEventListener('pointercancel', soltar);
  }

  /* ---------- El hilo de la página ---------- */
  var hilo = d.getElementById('hilo');
  var trazoHilo = hilo && hilo.querySelector('.hilo__trazo');
  var H = null; // { total, largoPrincipal, tabla: [[y, largo]…], anillo: {y0, alto} }
  function curvaA(x0, y0, x1, y1) {
    var dy = (y1 - y0) * 0.5;
    return 'C' + x0.toFixed(1) + ' ' + (y0 + dy).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + (y1 - dy).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1);
  }
  function construirHilo() {
    if (!hilo || html.classList.contains('densidad-sobria')) { html.classList.remove('hilo-listo'); H = null; return; }
    var inicio = C ? C.finPagina : null;
    var secciones = Array.prototype.slice.call(d.querySelectorAll('[data-hilo]'));
    var logo = d.getElementById('pie-logo');
    if (!inicio || !secciones.length || !logo) { html.classList.remove('hilo-listo'); H = null; return; }
    var ancho = html.clientWidth;
    var x = inicio.x, y = inicio.y;
    var dd = 'M' + x.toFixed(1) + ' ' + y.toFixed(1);
    secciones.forEach(function (s) {
      var env = s.querySelector('.envoltura') || s;
      var e = cajaPagina(env), c = cajaPagina(s);
      var izq = e.x, der = ancho - e.der;
      var xs = s.dataset.hilo === 'der' ? ancho - Math.max(10, der / 2) : Math.max(10, izq / 2);
      // el cruce de lado a lado va en el hueco libre de arriba de la sección, antes de su
      // primer contenido (si no, roza el titular); después, en vertical por el margen
      var primero = env.firstElementChild ? cajaPagina(env.firstElementChild) : c;
      var arriba = Math.max(y + 24, primero.y - 28), abajo = c.abajo;
      if (abajo <= arriba) return;
      dd += curvaA(x, y, xs, arriba) + 'L' + xs.toFixed(1) + ' ' + abajo.toFixed(1);
      x = xs; y = abajo;
    });
    // anillo alrededor de la elipse del logo, inclinado como ella (-3°)
    // la elipse blanca del logo: cx 136, cy 84, rx 126, ry 77, girada -3°, en el viewBox
    // 6 2 262 166 de marca/logo.svg. El anillo, concéntrico y 16 px por fuera.
    var L = cajaPagina(logo.querySelector('svg') || logo), k = L.w / 262;
    var cx = L.x + 130 * k, cy = L.y + 82 * k;
    var rx = 126 * k + 16, ry = 77 * k + 16, th = -3 * Math.PI / 180;
    var punto = function (t) {
      return {
        x: cx + rx * Math.cos(th) * Math.cos(t) - ry * Math.sin(th) * Math.sin(t),
        y: cy + rx * Math.sin(th) * Math.cos(t) + ry * Math.cos(th) * Math.sin(t)
      };
    };
    // llega bajando a lo alto del anillo (así no pasa por encima del logo) y lo cierra
    var arribaAnillo = punto(-Math.PI / 2), abajoAnillo = punto(Math.PI / 2);
    dd += curvaA(x, y, arribaAnillo.x, arribaAnillo.y);
    var principal = dd;
    dd += 'A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' -3 0 1 ' + abajoAnillo.x.toFixed(1) + ' ' + abajoAnillo.y.toFixed(1)
        + 'A' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' -3 0 1 ' + arribaAnillo.x.toFixed(1) + ' ' + arribaAnillo.y.toFixed(1);

    var alto = d.documentElement.scrollHeight;
    hilo.style.height = alto + 'px';
    hilo.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto);
    hilo.setAttribute('width', ancho);
    hilo.setAttribute('height', alto);
    trazoHilo.setAttribute('d', principal);
    var largoPrincipal = trazoHilo.getTotalLength();
    // tabla altura → largo del tramo principal (la cabeza del hilo sigue a la pantalla)
    var tabla = [], maxY = -Infinity, N = Math.max(80, Math.round(largoPrincipal / 40));
    for (var i = 0; i <= N; i++) {
      var l = largoPrincipal * i / N, p = trazoHilo.getPointAtLength(l);
      if (p.y > maxY) { maxY = p.y; tabla.push([p.y, l]); }
    }
    trazoHilo.setAttribute('d', dd);
    var total = trazoHilo.getTotalLength();
    H = { total: total, largoPrincipal: largoPrincipal, tabla: tabla, anillo: { y0: arribaAnillo.y, alto: ry * 2 + 160 } };
    trazoHilo.style.strokeDasharray = total + ' ' + (total + 10);
    html.classList.add('hilo-listo');
    dibujarHilo();
  }
  function largoParaY(yc) {
    var t = H.tabla;
    if (yc <= t[0][0]) return 0;
    if (yc >= t[t.length - 1][0]) return H.largoPrincipal;
    var a = 0, b = t.length - 1;
    while (b - a > 1) { var m = (a + b) >> 1; if (t[m][0] <= yc) a = m; else b = m; }
    var f = (yc - t[a][0]) / Math.max(1e-6, t[b][0] - t[a][0]);
    return t[a][1] + f * (t[b][1] - t[a][1]);
  }
  function dibujarHilo() {
    if (!H) return;
    var dibujado;
    if (!movimiento) dibujado = H.total;
    else {
      var cabeza = w.scrollY + w.innerHeight * 0.62;
      dibujado = largoParaY(cabeza);
      if (cabeza > H.anillo.y0) {
        var f = Math.min(1, (cabeza - H.anillo.y0) / H.anillo.alto);
        var alFinal = w.scrollY + w.innerHeight >= d.documentElement.scrollHeight - 4;
        if (alFinal) f = 1;
        dibujado = H.largoPrincipal + f * (H.total - H.largoPrincipal);
      }
    }
    trazoHilo.style.strokeDashoffset = String(H.total - dibujado);
  }

  /* ---------- Montaje y remontaje ---------- */
  var pendiente = 0;
  function remontar() {
    cancelAnimationFrame(pendiente);
    pendiente = requestAnimationFrame(function () {
      montarCuerda();
      construirHilo();
      if (conGsap) w.ScrollTrigger.refresh();
    });
  }
  function iniciar() {
    montarCuerda();
    // La cuerda baja de la elipse cuando la elipse ya está trazada (entrada CSS del hero)
    if (C && html.classList.contains('anima') && cuerda) {
      var trazo = cuerda.querySelector('.cuerda__trazo');
      var largo = C.y1 - C.y0;
      var espera = Math.max(0, 1700 - performance.now());
      if (trazo.animate) trazo.animate([{ strokeDasharray: largo + ' ' + largo, strokeDashoffset: largo }, { strokeDasharray: largo + ' ' + largo, strokeDashoffset: 0 }], { duration: 700, delay: espera, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    }
    construirHilo();
    if (movimiento && hilo) {
      w.ScrollTrigger.create({ start: 0, end: 'max', onUpdate: dibujarHilo, onRefresh: dibujarHilo });
    }
    if ('ResizeObserver' in w) {
      var anchoAntes = html.clientWidth, altoAntes = d.documentElement.scrollHeight;
      new ResizeObserver(function () {
        var a = html.clientWidth, h = d.documentElement.scrollHeight;
        if (a !== anchoAntes || Math.abs(h - altoAntes) > 2) { anchoAntes = a; altoAntes = h; remontar(); }
      }).observe(d.body);
    }
    d.addEventListener('cfp:densidad', remontar);
    d.addEventListener('cfp:indice', remontar); // el índice cambia de alto al filtrar
  }
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(iniciar); else iniciar();
})();
