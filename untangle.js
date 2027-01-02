(() => {
  const figure = document.getElementById('untangle');
  const board = figure.querySelector('.graph');
  const svg = board.querySelector('svg');
  const title = figure.querySelector('.graph-title');
  const hint = figure.querySelector('.graph-hint');
  const reset = figure.querySelector('.graph-actions button');
  const caption = title.textContent;
  const instruction = hint.textContent;
  const { width, height } = svg.viewBox.baseVal;

  // In circular order this is a hexagon with two noncrossing chords.
  // Exchange opposite vertices for an easy, always-solvable tangle.
  const slots = [[109, 19], [170, 44], [164, 107], [99, 125], [38, 100], [44, 37]];
  const starts = [[0, 3], [2, 5]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [3, 5]];
  const lines = edges.map(() => {
    const line = document.createElementNS(svg.namespaceURI, 'line');
    svg.append(line);
    return line;
  });
  const dots = slots.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'vertex';
    dot.setAttribute('aria-label', 'Dot ' + (i + 1));
    dot.setAttribute('aria-pressed', 'false');
    board.append(dot);
    return dot;
  });
  let points, drag, selected, moved, solved;
  let round = 0;

  function swap(i, j) {
    [points[i], points[j]] = [points[j], points[i]];
  }

  function side(a, b, p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  }

  function crosses(a, b, c, d) {
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }

  // A line hidden beneath an unrelated dot is still tangled. This also
  // rules out "solutions" with two collinear edges on top of each other.
  function touches(a, b, p) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
    return t > 0 && t < 1 && Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) < 7;
  }

  function draw() {
    const marked = new Set();
    let crossings = 0;
    edges.forEach(([i, j], k) => {
      const a = points[i], b = points[j], line = lines[k];
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x);
      line.setAttribute('y2', b.y);
      if (points.some(p => p !== a && p !== b && touches(a, b, p))) marked.add(k);
      for (let n = 0; n < k; n++) {
        const [u, v] = edges[n];
        if (crosses(a, b, points[u], points[v])) {
          marked.add(k).add(n);
          crossings++;
        }
      }
    });
    lines.forEach((line, i) => line.classList.toggle('crossed', marked.has(i)));
    dots.forEach((dot, i) => {
      const { x, y } = points[i];
      dot.style.left = x / width * 100 + '%';
      dot.style.top = y / height * 100 + '%';
      dot.setAttribute('aria-pressed', String(i === selected));
    });
    if (drag) return;
    solved = !marked.size;
    figure.classList.toggle('solved', solved);
    title.textContent = solved ? 'Well, that was easy. For once.' : caption;
    reset.hidden = !moved;
    reset.textContent = solved ? 'Tangle it again' : 'Reset';
    hint.hidden = solved;
    if (solved) {
      if (board.contains(document.activeElement)) reset.focus({ preventScroll: true });
      dots.forEach(dot => { dot.disabled = true; });
    } else if (selected !== null) {
      hint.textContent = 'Tap another dot to swap.';
    } else if (!moved) {
      hint.textContent = instruction;
    } else if (!crossings) {
      hint.textContent = 'Move the line off the dot.';
    } else {
      hint.textContent = crossings === 1 ? '1 crossing left' : crossings + ' crossings left';
    }
  }

  function start() {
    points = slots.map(([x, y]) => ({ x, y }));
    swap(...starts[round]);
    selected = null;
    moved = false;
    dots.forEach(dot => { dot.disabled = false; });
    draw();
  }

  function position(x, y) {
    return { x: Math.max(18, Math.min(width - 18, x)), y: Math.max(18, Math.min(height - 18, y)) };
  }
  function neighbour(i, pos) {
    return points.findIndex((p, j) => i !== j && Math.hypot(p.x - pos.x, p.y - pos.y) < 23);
  }
  function finishMove() {
    selected = null;
    moved = true;
    draw();
  }

  dots.forEach((dot, i) => {
    let dragged = false;
    dot.addEventListener('pointerdown', e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      dragged = false;
      drag = { id: e.pointerId, from: points[i], x: e.clientX, y: e.clientY,
        scale: width / board.getBoundingClientRect().width };
      dot.setPointerCapture(e.pointerId);
    });
    dot.addEventListener('pointermove', e => {
      if (e.pointerId !== drag?.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 4) return;
      dragged = true;
      selected = i;
      points[i] = position(drag.from.x + dx * drag.scale, drag.from.y + dy * drag.scale);
      draw();
    });
    dot.addEventListener('pointerup', e => {
      if (e.pointerId !== drag?.id) return;
      const { from } = drag;
      drag = null;
      if (!dragged) return;
      const other = neighbour(i, points[i]);
      if (other >= 0) {
        points[i] = from;
        swap(i, other);
      }
      finishMove();
    });
    dot.addEventListener('lostpointercapture', e => {
      if (e.pointerId !== drag?.id) return;
      points[i] = drag.from;
      drag = selected = null;
      draw();
    });
    dot.addEventListener('click', e => {
      if (drag || solved || (dragged && e.detail)) return;
      if (selected !== null && selected !== i) {
        swap(i, selected);
        finishMove();
      } else {
        selected = selected === i ? null : i;
        draw();
      }
    });
    dot.addEventListener('keydown', e => {
      if (drag || solved) return;
      if (e.key === 'Escape') {
        selected = null;
        draw();
        return;
      }
      const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (!Object.hasOwn(dirs, e.key)) return;
      e.preventDefault();
      const [dx, dy] = dirs[e.key];
      const step = e.shiftKey ? 2 : 8;
      const next = position(points[i].x + dx * step, points[i].y + dy * step);
      if (neighbour(i, next) === -1) {
        points[i] = next;
        finishMove();
      }
    });
  });
  reset.addEventListener('click', () => {
    if (drag) return;
    if (solved) round = (round + 1) % starts.length;
    start();
    dots[0].focus({ preventScroll: true });
  });
  start();
  figure.hidden = false;
})();
