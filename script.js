document.addEventListener("DOMContentLoaded", () => {
  const panel = document.getElementById("panel");
  const workspace = document.getElementById("workspace");
  const menuEliminar = document.getElementById("menu-eliminar");
  const btnBorrarTodo = document.getElementById("btn-borrar-todo");
  const btnCalcular = document.getElementById("btn-calcular");
  const svgWires = document.getElementById("wires");

  let componenteSeleccionado = null;
  let primerTerminal = null;
  let conexiones = [];

  panel.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-componente")) {
      crearComponente(e.target.dataset.type);
    }
  });

  function crearComponente(tipo) {
    if (tipo === "bateria" && document.querySelectorAll('.componente[data-type="bateria"]').length > 0) {
      alert("Solo puede haber una batería en el circuito.");
      return;
    }

    const el = document.createElement("div");
    el.classList.add("componente");
    el.dataset.rotacion = 0;
    el.dataset.id = Date.now();
    el.dataset.type = tipo;
    el.style.left = "100px";
    el.style.top = "100px";

    el.innerHTML = tipo === "bateria"
      ? `<svg class="svg-componente" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
          <line x1="60" y1="80" x2="172" y2="80" stroke="black" stroke-width="6"/>
          <line x1="86" y1="120" x2="146" y2="120" stroke="black" stroke-width="4"/>
          <line x1="116" y1="80" x2="116" y2="30" stroke="black" stroke-width="3"/>
          <line x1="116" y1="120" x2="116" y2="170" stroke="black" stroke-width="3"/>
        </svg>`
      : `<svg class="svg-componente" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60">
          <polyline points="10,30 30,10 50,50 70,10 90,50 110,10 130,50 150,10 170,30"
            stroke="black" fill="none" stroke-width="3"/>
        </svg>`;

    ["A", "B"].forEach(side => {
      const t = document.createElement("div");
      t.classList.add("terminal");
      t.dataset.side = side;
      el.appendChild(t);
      t.addEventListener("click", onTerminalClick);
    });

    workspace.appendChild(el);
    hacerArrastrable(el);
    activarRotacion(el);
    activarMenuEliminar(el);
    posicionarTerminales(el);

    if (tipo === "bateria") {
      const voltaje = prompt("Ingrese el voltaje de la batería (V):", "12");
      if (voltaje && !isNaN(voltaje)) {
        el.dataset.voltaje = voltaje;
        const etiqueta = document.createElement("div");
        etiqueta.className = "etiqueta";
        etiqueta.textContent = voltaje + " V";
        el.appendChild(etiqueta);
      }
    }

    if (tipo === "resistencia") {
      const ohm = prompt("Ingrese el valor de la resistencia (Ω):", "100");
      if (ohm && !isNaN(ohm)) {
        el.dataset.ohm = ohm;
        const etiqueta = document.createElement("div");
        etiqueta.className = "etiqueta";
        etiqueta.textContent = ohm + " Ω";
        el.appendChild(etiqueta);
      }
    }
  }

  function posicionarTerminales(el) {
    const [tA, tB] = el.querySelectorAll(".terminal");
    const tipo = el.dataset.type;
    const ang = parseInt(el.dataset.rotacion);
    const w = el.offsetWidth, h = el.offsetHeight;

    if (tipo === "bateria") {
      const cx = w / 2 - 4;
      tA.style.left = cx + "px";
      tB.style.left = cx + "px";
      tA.style.top = "0px";
      tB.style.top = (h - 8) + "px";
      return;
    }

    if (ang === 0) {
      tA.style.left = "0px";
      tA.style.top = (h / 2 - 4) + "px";
      tB.style.left = (w - 8) + "px";
      tB.style.top = (h / 2 - 4) + "px";
    } else if (ang === 90) {
      tA.style.left = (w / 2 - 4) + "px";
      tA.style.top = "0px";
      tB.style.left = (w / 2 - 4) + "px";
      tB.style.top = (h - 8) + "px";
    } else if (ang === 180) {
      tA.style.left = (w - 8) + "px";
      tA.style.top = (h / 2 - 4) + "px";
      tB.style.left = "0px";
      tB.style.top = (h / 2 - 4) + "px";
    } else if (ang === 270) {
      tA.style.left = (w / 2 - 4) + "px";
      tA.style.top = (h - 8) + "px";
      tB.style.left = (w / 2 - 4) + "px";
      tB.style.top = "0px";
    }
  }

  function activarRotacion(el) {
    el.addEventListener("dblclick", () => {
      let ang = (parseInt(el.dataset.rotacion) + 90) % 360;
      el.dataset.rotacion = ang;
      el.style.transformOrigin = "center center";
      el.style.transform = `rotate(${ang}deg)`;
      posicionarTerminales(el);
      actualizarCables(el);
    });
  }

  function habilitarEdicionCable(line, tA, tB) {
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    poly.setAttribute("class", "wire");
    svgWires.replaceChild(poly, line);

    const wsRect = workspace.getBoundingClientRect();
    const a = tA.getBoundingClientRect();
    const b = tB.getBoundingClientRect();

    const puntos = [
      { x: a.left + a.width / 2 - wsRect.left, y: a.top + a.height / 2 - wsRect.top },
      { x: b.left + b.width / 2 - wsRect.left, y: b.top + b.height / 2 - wsRect.top },
    ];

    function renderPolyline() {
      poly.setAttribute("points", puntos.map(p => `${p.x},${p.y}`).join(" "));
    }
    renderPolyline();

    const conexion = conexiones.find(c => c.line === line);
    if (conexion) conexion.line = poly;

    poly._getPointsArray = () => puntos;

    poly.addEventListener("click", (e) => {
      e.stopPropagation();
      const rect = svgWires.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;


      if (primerTerminal) {
        const nuevoPunto = { x: clickX, y: clickY };
        puntos.splice(puntos.length - 1, 0, nuevoPunto);
        renderPolyline();

        const connector = document.createElementNS("http://www.w3.org/2000/svg", "line");
        connector.setAttribute("class", "wire");
        svgWires.appendChild(connector);

        conexiones.push({
          type: "terminal-cable",
          tA: primerTerminal,
          cable: poly,
          cablePointIndex: puntos.length - 2,
          line: connector
        });

        actualizarConector(conexiones[conexiones.length - 1]);
        primerTerminal.style.background = "red";
        primerTerminal = null;
        return;
      }

      const nuevoPunto = { x: clickX, y: clickY };
      puntos.splice(puntos.length - 1, 0, nuevoPunto);
      renderPolyline();
      crearNodo(puntos, puntos.length - 2, poly, renderPolyline);
    });

    crearNodo(puntos, 0, poly, renderPolyline, true);
    crearNodo(puntos, puntos.length - 1, poly, renderPolyline, true);
  }

  function crearNodo(puntos, index, poly, renderPolyline, bloqueado = false) {
    const nodo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    nodo.setAttribute("r", 6);
    nodo.setAttribute("fill", bloqueado ? "transparent" : "red");
    nodo.setAttribute("stroke", bloqueado ? "none" : "black");
    nodo.style.cursor = bloqueado ? "default" : "move";
    svgWires.appendChild(nodo);

    nodo.setAttribute("cx", puntos[index].x);
    nodo.setAttribute("cy", puntos[index].y);

    if (bloqueado) return;

    let moviendo = false;
    nodo.addEventListener("mousedown", (e) => {
      moviendo = true;
      e.stopPropagation();
    });
    document.addEventListener("mouseup", () => (moviendo = false));
    document.addEventListener("mousemove", (e) => {
      if (!moviendo) return;
      const rect = svgWires.getBoundingClientRect();
      puntos[index].x = e.clientX - rect.left;
      puntos[index].y = e.clientY - rect.top;
      nodo.setAttribute("cx", puntos[index].x);
      nodo.setAttribute("cy", puntos[index].y);
      renderPolyline();
    });
  }

  function actualizarConector(conn) {
    const wsRect = workspace.getBoundingClientRect();
    const tRect = conn.tA.getBoundingClientRect();
    const x1 = tRect.left + tRect.width / 2 - wsRect.left;
    const y1 = tRect.top + tRect.height / 2 - wsRect.top;
    const puntos = conn.cable._getPointsArray();
    const pt = puntos[conn.cablePointIndex];
    conn.line.setAttribute("x1", x1);
    conn.line.setAttribute("y1", y1);
    conn.line.setAttribute("x2", pt.x);
    conn.line.setAttribute("y2", pt.y);
  }

  function hacerArrastrable(el) {
    let offsetX = 0, offsetY = 0, arrastrando = false;
    el.addEventListener("mousedown", e => {
      if (e.button !== 0) return;
      arrastrando = true;
      offsetX = e.clientX - el.offsetLeft;
      offsetY = e.clientY - el.offsetTop;
      el.style.zIndex = 1000;
    });
    document.addEventListener("mouseup", () => arrastrando = false);
    document.addEventListener("mousemove", e => {
      if (!arrastrando) return;
      el.style.left = e.clientX - offsetX + "px";
      el.style.top = e.clientY - offsetY + "px";
      posicionarTerminales(el);
      actualizarCables(el);
    });
  }

  function onTerminalClick(e) {
    const t = e.target;
    e.stopPropagation();
    if (!primerTerminal) {
      primerTerminal = t;
      t.style.background = "blue";
    } else if (primerTerminal !== t) {
      crearCable(primerTerminal, t);
      [primerTerminal, t].forEach(tt => tt.style.background = "red");
      primerTerminal = null;
    }
  }

  function crearCable(tA, tB) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", "wire");
    svgWires.appendChild(line);
    conexiones.push({ tA, tB, line });
    actualizarCable(tA, tB, line);
    habilitarEdicionCable(line, tA, tB);
  }

  function actualizarCable(tA, tB, line) {
    const wsRect = workspace.getBoundingClientRect();
    const [a, b] = [tA.getBoundingClientRect(), tB.getBoundingClientRect()];
    if (line.tagName === "polyline") {
      const puntos = line._getPointsArray ? line._getPointsArray() : [];
      if (puntos.length < 2) return;
      puntos[0] = { x: a.left + a.width / 2 - wsRect.left, y: a.top + a.height / 2 - wsRect.top };
      puntos[puntos.length - 1] = { x: b.left + b.width / 2 - wsRect.left, y: b.top + b.height / 2 - wsRect.top };
      line.setAttribute("points", puntos.map(p => `${p.x},${p.y}`).join(" "));
    } else {
      line.setAttribute("x1", a.left + a.width / 2 - wsRect.left);
      line.setAttribute("y1", a.top + a.height / 2 - wsRect.top);
      line.setAttribute("x2", b.left + b.width / 2 - wsRect.left);
      line.setAttribute("y2", b.top + b.height / 2 - wsRect.top);
    }
  }

  function actualizarCables(el) {
    conexiones.forEach(c => {
      if (!c.type && (el.contains(c.tA) || el.contains(c.tB))) {
        actualizarCable(c.tA, c.tB, c.line);
      }
      if (c.type === "terminal-cable" && (el.contains(c.tA) || el === c.cable)) {
        actualizarConector(c);
      }
    });
  }

  function activarMenuEliminar(el) {
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      componenteSeleccionado = el;
      menuEliminar.style.left = e.pageX + "px";
      menuEliminar.style.top = e.pageY + "px";
      menuEliminar.style.display = "block";
    });
  }

  document.addEventListener("click", () => menuEliminar.style.display = "none");

  menuEliminar.addEventListener("click", () => {
    if (!componenteSeleccionado) return;
    conexiones = conexiones.filter(c => {
      if (componenteSeleccionado.contains(c.tA) || componenteSeleccionado.contains(c.tB)) {
        c.line.remove();
        return false;
      }
      return true;
    });
    componenteSeleccionado.remove();
    menuEliminar.style.display = "none";
  });

  btnBorrarTodo.addEventListener("click", () => {
    if (!confirm("¿Seguro que quieres eliminar todos los componentes?")) return;
    workspace.innerHTML = `
      <svg id="wires" width="100%" height="100%" style="position:absolute; top:0; left:0; z-index:0; pointer-events:none;"></svg>
      <p style="position:relative; z-index:1;">Arrastra aquí tus componentes</p>
    `;
    conexiones = [];
  });

btnCalcular.addEventListener("click", () => {
  const bateria = document.querySelector('.componente[data-type="bateria"]');
  const resistencias = [...document.querySelectorAll('.componente[data-type="resistencia"]')];

  if (!bateria) return alert("No hay batería en el circuito.");
  if (resistencias.length === 0) return alert("No hay resistencias en el circuito.");
  if (conexiones.length === 0) return alert("No hay cables conectados.");

  const bateriaConectada = conexiones.some(c =>
    bateria.contains(c.tA) || bateria.contains(c.tB)
  );
  if (!bateriaConectada) return alert("La batería no está conectada al circuito.");

  const resistenciasDesconectadas = resistencias.filter(r =>
    !conexiones.some(c => r.contains(c.tA) || r.contains(c.tB))
  );
  if (resistenciasDesconectadas.length > 0)
    return alert("Hay resistencias sin conectar al circuito.");

  const voltaje = parseFloat(bateria.dataset.voltaje || 0);
  if (isNaN(voltaje) || voltaje <= 0) return alert("Voltaje inválido.");


  const mapaNodos = new Map();
  let nodoId = 0;

  conexiones.forEach(c => {
    [c.tA, c.tB].forEach(t => {
      if (!t) return;
      const comp = t.closest('.componente');
      if (!mapaNodos.has(comp)) mapaNodos.set(comp, []);
      mapaNodos.get(comp).push(nodoId);
    });
    nodoId++;
  });
  const nodosBateria = mapaNodos.get(bateria) || [];
  const nodosResistencias = resistencias.map(r => mapaNodos.get(r) || []);

  const todosMismosNodos = nodosResistencias.every(nodos =>
    nodos.some(n => nodosBateria.includes(n))
  );

  let resistenciaTotal = 0;

  if (todosMismosNodos) {
    const inversaTotal = resistencias.reduce((sum, r) => {
      const ohm = parseFloat(r.dataset.ohm || 0);
      return sum + 1 / ohm;
    }, 0);
    resistenciaTotal = 1 / inversaTotal;
  } else {
    resistenciaTotal = resistencias.reduce((sum, r) => {
      return sum + parseFloat(r.dataset.ohm || 0);
    }, 0);
  }

  const corriente = voltaje / resistenciaTotal;
  const potencia = voltaje * corriente;

  alert(`⚡ Circuito válido (${todosMismosNodos ? "Paralelo" : "Serie"})\n\n` +
        `Voltaje: ${voltaje.toFixed(2)} V\n` +
        `Resistencia total: ${resistenciaTotal.toFixed(2)} Ω\n` +
        `Corriente: ${corriente.toFixed(4)} A\n` +
        `Potencia: ${potencia.toFixed(4)} W`);
});
});
