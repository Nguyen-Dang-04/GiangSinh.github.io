const snowCanvas = document.querySelector("#snowfall");
const snowContext = snowCanvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (snowContext) {
  const snowflake = new Path2D();
  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3;
    const x = Math.cos(angle);
    const y = Math.sin(angle);

    snowflake.moveTo(0, 0);
    snowflake.lineTo(x, y);
    snowflake.moveTo(0.8 * x - 0.21 * y, 0.8 * y + 0.21 * x);
    snowflake.lineTo(0.55 * x, 0.55 * y);
    snowflake.lineTo(0.8 * x + 0.21 * y, 0.8 * y - 0.21 * x);
  }

  let width;
  let height;
  let flakes = [];
  let frame = 0;
  let previousTime;

  function resizeSnow() {
    width = window.innerWidth;
    height = window.innerHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = Math.round(width * scale);
    snowCanvas.height = Math.round(height * scale);
    snowContext.setTransform(scale, 0, 0, scale, 0, 0);
    snowContext.strokeStyle = "#e8f2ff";
    snowContext.lineCap = "round";
    snowContext.lineJoin = "round";

    const count = Math.min(90, Math.max(23, Math.round(width * height / 15000)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 3.5 + Math.random() ** 1.65 * 7.5,
      speed: 13 + Math.random() * 29,
      opacity: 0.28 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.65,
    }));
  }

  function drawSnow(time) {
    const elapsed = Math.min((time - (previousTime ?? time)) / 1000, 0.05);
    previousTime = time;
    snowContext.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      const edge = flake.radius + 1;
      flake.x += (9 + Math.sin(time / 1450 + flake.phase) * 15) * elapsed;
      flake.y += flake.speed * elapsed;
      flake.rotation += flake.spin * elapsed;

      if (flake.y > height + edge) {
        flake.y = -edge;
        flake.x = Math.random() * width;
      }
      if (flake.x > width + edge) flake.x = -edge;
      if (flake.x < -edge) flake.x = width + edge;

      snowContext.save();
      snowContext.translate(flake.x, flake.y);
      snowContext.rotate(flake.rotation);
      snowContext.scale(flake.radius, flake.radius);
      snowContext.globalAlpha = flake.opacity;
      snowContext.lineWidth = 0.045 + 0.64 / flake.radius;
      snowContext.stroke(snowflake);
      snowContext.restore();
    }

    if (!reducedMotion.matches) frame = requestAnimationFrame(drawSnow);
  }

  function refreshSnow() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    resizeSnow();
    drawSnow(performance.now());
  }

  reducedMotion.addEventListener("change", refreshSnow);
  window.addEventListener("resize", refreshSnow);
  refreshSnow();
}

const tree = document.querySelector("#tree");
const star = document.querySelector("#tree-star");
const treeRows = document.querySelector("#tree-rows");
const treeBase = tree.querySelector(".tree-base");
const treeOutline = document.querySelector("#tree-outline");
const outlineContext = treeOutline.getContext("2d");
const wishButton = document.querySelector("#open-wish");
const wishAnchor = document.querySelector("#wish-anchor");
const treeGifts = tree.querySelectorAll(".tree-gift--open");
const treeLayout = { x: 0, y: 0, scale: 1 };
const hanger = { points: [], frame: 0 };
let outlineArtwork;
let outlineFrame = 0;
let outlineStart = 0;
let lastOutlinePaint = -Infinity;

tree.querySelectorAll(".garland").forEach((garland, strand) => {
  const count = 5 + strand * 2;
  for (let index = 0; index < count; index++) {
    const angle = Math.PI * (0.15 + 0.7 * index / (count - 1));
    const light = document.createElement("span");
    light.className = "garland-light";
    light.style.setProperty("--light-x", `${50 + 50 * Math.cos(angle)}%`);
    light.style.setProperty("--light-y", `${50 + 50 * Math.sin(angle)}%`);
    light.style.setProperty("--light-duration", `${2150 + (index * 541 + strand * 337) % 2300}ms`);
    light.style.setProperty("--light-delay", `${-((index * 419 + strand * 733) % 3000)}ms`);
    garland.append(light);
  }
});

function drawTreeOutline() {
  const canvasBounds = treeOutline.getBoundingClientRect();
  const layoutScale = treeLayout.scale;
  const width = canvasBounds.width / layoutScale;
  const height = canvasBounds.height / layoutScale;
  if (!outlineContext || !width || !height) return;

  const scale = Math.min(window.devicePixelRatio || 1, 2) * layoutScale;
  treeOutline.width = Math.round(width * scale);
  treeOutline.height = Math.round(height * scale);
  outlineContext.setTransform(treeOutline.width / width, 0, 0, treeOutline.height / height, 0, 0);

  const center = width / 2;
  const peak = star.offsetTop + star.offsetHeight * 0.83;
  const range = document.createRange();
  const rowBounds = Array.from(treeRows.children, (row) => {
    range.selectNodeContents(row);
    const bounds = range.getBoundingClientRect();
    const top = (bounds.top - canvasBounds.top) / layoutScale;
    const bottom = (bounds.bottom - canvasBounds.top) / layoutScale;
    const left = (bounds.left - canvasBounds.left) / layoutScale;
    const right = (bounds.right - canvasBounds.left) / layoutScale;
    const radius = Math.max(center - left, right - center);
    return { top, bottom, middle: (top + bottom) / 2, radius };
  });

  const firstRow = rowBounds[0];
  const lastRow = rowBounds.at(-1);
  const rowStep = (lastRow.middle - firstRow.middle) / Math.max(1, rowBounds.length - 1)
    || firstRow.bottom - firstRow.top;
  const outlineDrop = Math.min(6, rowStep * 0.16);
  const textBottom = (treeRows.getBoundingClientRect().bottom - canvasBounds.top) / layoutScale;
  const base = Math.max(textBottom, lastRow.bottom) + width * 0.013;
  const outlineBase = base + outlineDrop;

  const gap = Math.max(5, Math.min(width * 0.024, rowStep * 0.4));
  const bulbRadius = Math.max(2.4, Math.min(4.7, width * 0.0095, rowStep * 0.42));
  const rowsPerTier = Math.max(2, Math.ceil((gap + bulbRadius * 2.65 + 7) / rowStep));
  const tierCount = Math.max(1, Math.min(7, Math.floor(rowBounds.length / rowsPerTier)));
  const clearance = Math.max(7, width * 0.022);
  const flare = Math.max(7, width * 0.03);
  const edge = width * 0.485 - bulbRadius;
  const preferredTier = Math.floor((tierCount - 1) / 2);
  const iconWidth = rowBounds.length <= 3 ? Math.max(23, Math.min(33, width * 0.077))
    : Math.max(33, Math.min(49, width * 0.097));
  const iconHeight = iconWidth * 0.66;
  const drop = 2 * Math.max(17, Math.min(25, width * 0.048));
  const boundary = (index) => (rowBounds[index - 1].middle + rowBounds[index].middle) / 2 + rowStep * 0.19 + outlineDrop;

  const branches = Array.from({ length: tierCount }, (_, index) => {
    const firstIndex = Math.round(index * rowBounds.length / tierCount);
    const endIndex = Math.round((index + 1) * rowBounds.length / tierCount);
    const first = rowBounds[firstIndex];
    const last = rowBounds[endIndex - 1];
    const bottom = index === tierCount - 1;
    const startY = index === 0 ? Math.max(peak + 2, first.top) + outlineDrop : boundary(firstIndex) + gap / 2;
    const bulbY = bottom ? outlineBase + bulbRadius * 1.65 : boundary(endIndex) - gap / 2 - bulbRadius;
    const tipY = bulbY - bulbRadius * 1.65;
    const span = tipY - startY;
    const slope = Math.max(0.075, (last.radius - first.radius) / Math.max(1, span));

    // Fit each sloped section around the measured letters beside it.
    const startRadius = rowBounds.reduce((radius, row) => {
      if (row.top >= tipY || row.bottom <= startY) return radius;
      const distance = Math.max(0, row.top - startY);
      return Math.max(radius, row.radius + clearance - distance * slope);
    }, first.radius + clearance);
    const rise = Math.max(0, span * slope);
    const tipRadius = Math.min(edge, startRadius + rise + flare);
    const curve = [
      { radius: startRadius, y: startY },
      { radius: Math.min(tipRadius, startRadius + rise * 0.56), y: startY + span * 0.46 },
      { radius: Math.min(tipRadius, startRadius + rise * 0.94 + flare * 0.18), y: tipY - span * 0.06 },
      { radius: tipRadius, y: tipY },
    ];
    return { bottom, curve, bulbY };
  });

  const neon = outlineContext.createLinearGradient(0, peak + outlineDrop, 0, outlineBase);
  neon.addColorStop(0, "#ffe0c6");
  neon.addColorStop(0.55, "#ffc5ad");
  neon.addColorStop(1, "#ffb49e");
  outlineContext.lineJoin = "round";
  outlineContext.lineCap = "round";

  const sections = branches.map(({ bottom, curve, bulbY }, index) => {
    const [start, near, far, tip] = curve;
    const branch = new Path2D();
    const bulbs = new Path2D();
    const ends = [];
    for (const side of [-1, 1]) {
      const tipX = center + side * tip.radius;
      branch.moveTo(center + side * start.radius, start.y);
      branch.bezierCurveTo(
        center + side * near.radius, near.y,
        center + side * far.radius, far.y,
        tipX, tip.y,
      );
      branch.lineTo(tipX, bulbY - bulbRadius * 0.72);
      if (bottom) {
        branch.moveTo(tipX, tip.y);
        branch.quadraticCurveTo(
          center + side * (tip.radius - flare * 2.5), outlineBase + width * 0.026,
          center + side * width * 0.065, outlineBase + width * 0.012,
        );
      }

      bulbs.moveTo(tipX + bulbRadius, bulbY);
      bulbs.arc(tipX, bulbY, bulbRadius, 0, Math.PI * 2);
      ends.push({ x: tipX, y: bulbY });
    }
    return { path: branch, bulbs, ends, bulbColor: index % 2 === 0 ? "#e74c61" : "#ffcfb8" };
  });

  const trunk = new Path2D();
  const trunkTop = base + width * 0.027;
  const baseBounds = treeBase.getBoundingClientRect();
  const trunkBottom = (baseBounds.top - canvasBounds.top + baseBounds.height * 0.88) / layoutScale;
  const trunkMiddle = (trunkTop + trunkBottom) / 2;
  for (const side of [-1, 1]) {
    trunk.moveTo(center + side * width * 0.021, trunkTop);
    trunk.quadraticCurveTo(
      center + side * width * 0.02, trunkMiddle,
      center + side * width * 0.027, trunkBottom,
    );
  }
  sections.push({ path: trunk });

  outlineArtwork = {
    width, height, neon, sections, bulbRadius,
    sweepTop: branches[0].curve[0].y,
    sweepBottom: trunkBottom,
    strokeWidth: Math.max(1.55, width * 0.0043),
    bulbStrokeWidth: Math.max(0.85, width * 0.002),
  };
  hanger.points = sections.slice(0, -1).flatMap(({ ends }, tier) => ends.map((end, side) => ({
    x: end.x, y: end.y + bulbRadius * 0.55, tier, side,
  })));
  const tier = Math.min(hanger.selected?.tier ?? preferredTier, tierCount - 1);
  hanger.selected = hanger.points[tier * 2 + (hanger.selected?.side ?? 1)];
  sizeTreeLetter(iconWidth, iconHeight, drop);
  if (!hanger.drag && !hanger.frame) placeTreeLetter(hanger.selected.x, hanger.selected.y);
  paintTreeOutline(outlineFrame ? performance.now() - outlineStart : undefined);
}

function sizeTreeLetter(iconWidth, iconHeight, drop) {
  const hitHeight = Math.max(44, iconHeight + 8);
  const hitInset = (hitHeight - iconHeight) / 2;
  hanger.drop = drop;
  hanger.buttonOffset = drop - hitInset;
  const dimensions = {
    "--wish-icon-width": iconWidth,
    "--wish-icon-height": iconHeight,
    "--wish-hit-width": Math.max(44, iconWidth + 9),
    "--wish-hit-height": hitHeight,
    "--wish-thread-top": hitInset - drop,
    "--wish-rest-drop": drop,
  };
  for (const [property, value] of Object.entries(dimensions)) wishButton.style.setProperty(property, `${value}px`);
}

function placeTreeLetter(x, y) {
  hanger.x = x;
  hanger.y = y;
  wishButton.style.setProperty("--wish-x", `${x}px`);
  wishButton.style.setProperty("--wish-top", `${y + hanger.buttonOffset}px`);
  wishAnchor.style.left = `${x}px`;
  wishAnchor.style.top = `${y}px`;
}

function positionTreeLetter(x, y, tilt) {
  wishButton.style.setProperty("--wish-drag-x", `${x}px`);
  wishButton.style.setProperty("--wish-drag-y", `${y}px`);
  wishButton.style.setProperty("--wish-drag-tilt", `${tilt}deg`);
  const endY = (hanger.drop || 16) + y;
  const overlap = Math.max(0, Math.min(2, endY));
  wishButton.style.setProperty("--wish-thread-length", `${Math.hypot(x, endY) + overlap}px`);
  wishButton.style.setProperty("--wish-thread-angle", `${-Math.atan2(x, endY)}rad`);
}

function stopHangerSwing() {
  cancelAnimationFrame(hanger.frame);
  hanger.frame = 0;
  wishButton.classList.remove("is-swinging");
}

function swingTreeLetter(now) {
  const target = hanger.drag ?? hanger.selected;
  const step = Math.min(0.032, (now - hanger.lastTime) / 1000);
  if (step <= 0) {
    hanger.frame = requestAnimationFrame(swingTreeLetter);
    return;
  }
  hanger.lastTime = now;

  const follow = 1 - Math.exp(-(hanger.drag ? 26 : 16) * step);
  const dx = (target.x - hanger.x) * follow;
  const dy = (target.y - hanger.y) * follow;
  placeTreeLetter(hanger.x + dx, hanger.y + dy);

  const drop = hanger.drop;
  const speed = Math.hypot(hanger.velocityX, hanger.velocityY);
  const damping = Math.exp(-(speed < 90 ? 4.5 : 2) * step);
  hanger.velocityX *= damping;
  hanger.velocityY = hanger.velocityY * damping + 1050 * step;
  let x = hanger.letterX + hanger.velocityX * step - dx;
  let y = hanger.letterY + hanger.velocityY * step - dy;
  const length = Math.hypot(x, y);

  // The cord can go slack during a toss. It only pulls when it reaches its full length.
  if (length > drop) {
    const nx = x / length;
    const ny = y / length;
    const outward = Math.max(0, (hanger.velocityX - dx / step) * nx + (hanger.velocityY - dy / step) * ny);
    hanger.velocityX -= outward * nx;
    hanger.velocityY -= outward * ny;
    x = nx * drop;
    y = ny * drop;
  }
  hanger.letterX = x;
  hanger.letterY = y;
  positionTreeLetter(x, y - drop, -35 * x / drop);

  if (Math.hypot(target.x - hanger.x, target.y - hanger.y) < 0.2
    && Math.hypot(x, y - drop) < 0.45 && Math.hypot(hanger.velocityX, hanger.velocityY) < 2) {
    placeTreeLetter(target.x, target.y);
    positionTreeLetter(0, 0, 0);
    stopHangerSwing();
    return;
  }
  hanger.frame = requestAnimationFrame(swingTreeLetter);
}

function moveTreeHanger() {
  const target = hanger.drag ?? hanger.selected;
  if (reducedMotion.matches) {
    stopHangerSwing();
    placeTreeLetter(target.x, target.y);
    positionTreeLetter(0, 0, 0);
  } else if (!hanger.frame) {
    wishButton.classList.add("is-swinging");
    hanger.letterX = 0;
    hanger.letterY = hanger.drop;
    hanger.velocityX = 0;
    hanger.velocityY = 0;
    hanger.lastTime = performance.now();
    hanger.frame = requestAnimationFrame(swingTreeLetter);
  }
}

function paintTreeOutline(elapsed) {
  if (!outlineArtwork) return;
  const { width, height, neon, sections, bulbRadius, sweepTop, sweepBottom, strokeWidth, bulbStrokeWidth } = outlineArtwork;
  const animated = elapsed !== undefined;
  const tail = Math.max(26, (sweepBottom - sweepTop) * 0.17);
  outlineContext.clearRect(0, 0, width, height);

  outlineContext.globalAlpha = animated ? 0.76 : 1;
  outlineContext.strokeStyle = neon;
  outlineContext.lineWidth = strokeWidth;
  for (const { path } of sections) outlineContext.stroke(path);

  let sweepY = 0;
  if (animated) {
    const progress = (elapsed % 5400) / 5400;
    sweepY = sweepBottom + tail * 0.32 - (sweepBottom - sweepTop + tail * 1.4) * progress;
    const shimmer = outlineContext.createLinearGradient(0, sweepY - tail * 0.25, 0, sweepY + tail);
    shimmer.addColorStop(0, "#fff0c400");
    shimmer.addColorStop(0.19, "#fff8dd");
    shimmer.addColorStop(0.38, "#ffe3ade0");
    shimmer.addColorStop(1, "#ffb68c00");

    outlineContext.globalAlpha = 1;
    outlineContext.strokeStyle = shimmer;
    outlineContext.lineWidth = strokeWidth * 1.67;
    for (const { path } of sections) outlineContext.stroke(path);
  }

  outlineContext.globalAlpha = 1;
  outlineContext.strokeStyle = "#ffd4bf";
  outlineContext.lineWidth = bulbStrokeWidth;
  for (const { bulbs, bulbColor } of sections) {
    if (!bulbs) continue;
    outlineContext.fillStyle = bulbColor;
    outlineContext.fill(bulbs);
    outlineContext.stroke(bulbs);
  }

  if (animated) {
    for (const [tier, { ends }] of sections.entries()) {
      if (!ends) continue;
      for (const [side, { x, y }] of ends.entries()) {
        const index = tier * 2 + side;
        const period = 2650 + (index * 397) % 1850;
        const phase = ((elapsed + index * 653) % period) / period;
        const twinkle = Math.max(0, 1 - Math.abs(phase - 0.45) / 0.23);
        const passingLight = Math.max(0, 1 - Math.abs(y - sweepY) / (tail * 0.4));
        const light = Math.max(twinkle * twinkle, passingLight * 0.88);
        if (light > 0.15) paintBulbGlint(x, y, bulbRadius, light);
      }
    }
  }
  outlineContext.globalAlpha = 1;
}

function paintBulbGlint(x, y, bulbRadius, light) {
  const spread = bulbRadius * (2.4 + light * 1.1);
  const bloom = outlineContext.createRadialGradient(x, y, 0, x, y, spread);
  bloom.addColorStop(0, "#fff5cf");
  bloom.addColorStop(0.4, "#ffd58b76");
  bloom.addColorStop(1, "#ffbc7700");
  outlineContext.globalAlpha = light * 0.78;
  outlineContext.fillStyle = bloom;
  outlineContext.fillRect(x - spread, y - spread, spread * 2, spread * 2);

  const ray = bulbRadius * (0.9 + light * 1.3);
  const inner = ray * 0.23;
  outlineContext.beginPath();
  outlineContext.moveTo(x, y - ray);
  outlineContext.lineTo(x + inner, y - inner);
  outlineContext.lineTo(x + ray * 0.82, y);
  outlineContext.lineTo(x + inner, y + inner);
  outlineContext.lineTo(x, y + ray);
  outlineContext.lineTo(x - inner, y + inner);
  outlineContext.lineTo(x - ray * 0.82, y);
  outlineContext.lineTo(x - inner, y - inner);
  outlineContext.closePath();
  outlineContext.fillStyle = "#fff7db";
  outlineContext.fill();
}

function animateTreeOutline(time) {
  if (time - lastOutlinePaint >= 33) {
    paintTreeOutline(Math.max(0, time - outlineStart));
    lastOutlinePaint = time;
  }
  outlineFrame = requestAnimationFrame(animateTreeOutline);
}

function updateOutlineAnimation() {
  const shouldAnimate = outlineContext && tree.classList.contains("is-lit")
    && !reducedMotion.matches && !document.hidden;
  if (shouldAnimate && !outlineFrame) {
    outlineStart = performance.now();
    lastOutlinePaint = -Infinity;
    outlineFrame = requestAnimationFrame(animateTreeOutline);
  } else if (!shouldAnimate && outlineFrame) {
    cancelAnimationFrame(outlineFrame);
    outlineFrame = 0;
    paintTreeOutline();
  }
}

if (outlineContext) {
  drawTreeOutline();
  document.fonts?.ready.then(drawTreeOutline);
  window.addEventListener("resize", drawTreeOutline);
  const outlineObserver = new ResizeObserver(drawTreeOutline);
  outlineObserver.observe(treeOutline);
  outlineObserver.observe(treeRows);
  reducedMotion.addEventListener("change", updateOutlineAnimation);
  document.addEventListener("visibilitychange", updateOutlineAnimation);
}

star.disabled = false;
star.addEventListener("click", () => {
  const lit = tree.classList.toggle("is-lit");
  star.setAttribute("aria-pressed", String(lit));
  wishButton.inert = !lit;
  wishAnchor.inert = !lit;
  for (const giftButton of treeGifts) giftButton.inert = !lit;
  updateOutlineAnimation();
});

const layoutToggle = document.querySelector("#layout-toggle");
const layoutFrame = document.querySelector("#tree-layout-frame");
const layoutMove = layoutFrame.querySelector(".tree-layout-move");
const layoutResize = layoutFrame.querySelector(".tree-layout-resize");
const treeArt = tree.querySelector(".tree-art");
const treeCard = tree.parentElement;
const layoutStorageKey = "giang-sinh-tree-layout";
let layoutDrag;

function applyTreeLayout(x, y, scale) {
  const maxScale = 1.6;
  scale = Math.max(0.6, Math.min(maxScale, scale));
  const halfWidth = tree.offsetWidth * scale / 2;
  const halfHeight = tree.offsetHeight * scale / 2;
  const cardWidth = treeCard.clientWidth;
  const cardHeight = treeCard.clientHeight;
  const edgeFactor = Math.min(1, (maxScale - scale) / 0.25);
  const verticalAllowance = Math.min(40, Math.min(cardWidth, cardHeight) * 0.12);
  const roomX = Math.max(0, cardWidth / 2 - halfWidth) + 80 * edgeFactor;
  const roomY = Math.max(0, cardHeight / 2 - halfHeight) + verticalAllowance * edgeFactor;
  x = Math.max(-roomX, Math.min(roomX, x));
  y = Math.max(-roomY, Math.min(roomY, y));
  Object.assign(treeLayout, { x, y, scale });
  tree.style.setProperty("--tree-x", `${x}px`);
  tree.style.setProperty("--tree-y", `${y}px`);
  tree.style.setProperty("--tree-size", scale);
  treeCard.classList.toggle("has-tree-layout", !layoutFrame.hidden || x !== 0 || y !== 0 || scale !== 1);

  const centerX = cardWidth / 2 + x;
  const centerY = cardHeight / 2 + y;
  layoutFrame.style.left = `${Math.max(4, centerX - halfWidth)}px`;
  layoutFrame.style.top = `${Math.max(4, centerY - halfHeight)}px`;
  layoutFrame.style.right = `${Math.max(4, cardWidth - centerX - halfWidth)}px`;
  layoutFrame.style.bottom = `${Math.max(4, cardHeight - centerY - halfHeight)}px`;
}

function saveTreeLayout() {
  try {
    localStorage.setItem(layoutStorageKey, JSON.stringify(treeLayout));
  } catch {
    // The layout still works when browser storage is unavailable.
  }
}

function setLayoutEditing(editing) {
  layoutFrame.hidden = !editing;
  treeArt.inert = editing;
  layoutToggle.setAttribute("aria-pressed", String(editing));
  applyTreeLayout(treeLayout.x, treeLayout.y, treeLayout.scale);
  (editing ? layoutMove : layoutToggle).focus({ preventScroll: true });
}

layoutToggle.addEventListener("click", () => setLayoutEditing(layoutFrame.hidden));

layoutFrame.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || layoutDrag) return;
  layoutDrag = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    resize: event.target === layoutResize,
    width: tree.offsetWidth,
    height: tree.offsetHeight,
    ...treeLayout,
  };
  layoutFrame.setPointerCapture(event.pointerId);
});

layoutFrame.addEventListener("pointermove", (event) => {
  if (event.pointerId !== layoutDrag?.id) return;
  const { x, y, scale, width, height, resize, startX, startY } = layoutDrag;
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;
  if (resize) {
    const growth = 2 * (dx * width + dy * height) / (width * width + height * height);
    applyTreeLayout(x, y, scale + growth);
  } else {
    applyTreeLayout(x + dx, y + dy, scale);
  }
});

function finishLayoutDrag(event) {
  if (event.pointerId !== layoutDrag?.id) return;
  const sizeChanged = layoutDrag.scale !== treeLayout.scale;
  layoutDrag = undefined;
  if (sizeChanged) drawTreeOutline();
  saveTreeLayout();
}

for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  layoutFrame.addEventListener(type, finishLayoutDrag);
}

layoutFrame.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setLayoutEditing(false);
    return;
  }
  const stepX = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
  const stepY = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
  if (!stepX && !stepY) return;
  event.preventDefault();
  const { x, y, scale } = treeLayout;
  if (event.target === layoutResize) {
    applyTreeLayout(x, y, scale + (stepX + stepY) * 0.05);
    drawTreeOutline();
  } else {
    applyTreeLayout(x + stepX * 8, y + stepY * 8, scale);
  }
  saveTreeLayout();
});

try {
  const saved = JSON.parse(localStorage.getItem(layoutStorageKey));
  if (saved && [saved.x, saved.y, saved.scale].every(Number.isFinite)) {
    applyTreeLayout(saved.x, saved.y, saved.scale);
    drawTreeOutline();
  }
} catch {
  // Start centered when there is no usable saved layout.
}

const layoutObserver = new ResizeObserver(() => applyTreeLayout(treeLayout.x, treeLayout.y, treeLayout.scale));
layoutObserver.observe(treeCard);
layoutObserver.observe(tree);
layoutToggle.hidden = false;

function installImagePicker(button, input, getPreview, status) {
  let latestRequest = 0;
  button.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;

    const preview = getPreview();
    const request = ++latestRequest;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.alt = preview.querySelector("img")?.alt ?? "";
    image.src = url;
    status.textContent = "";
    try {
      await image.decode();
      if (request !== latestRequest) return;
      const previousImage = preview.firstElementChild;
      preview.replaceChildren(image);
      if (previousImage?.src.startsWith("blob:")) URL.revokeObjectURL(previousImage.src);
    } catch {
      if (request === latestRequest && preview === getPreview()) {
        status.textContent = "Không mở được ảnh này. Bạn thử chọn một ảnh khác nhé.";
      }
    } finally {
      if (!image.isConnected) URL.revokeObjectURL(url);
    }
  });
}

const chooseCardImage = document.querySelector("#choose-card-image");
const cardPhoto = document.querySelector("#card-photo");
const cardImageSize = document.querySelector("#card-image-size");
const cardImageZoom = document.querySelector("#card-image-zoom");
const cardImagePercent = document.querySelector("#card-image-percent");
chooseCardImage.hidden = false;
cardImageSize.hidden = false;
installImagePicker(chooseCardImage, document.querySelector("#card-image-file"), () => cardPhoto,
  document.querySelector("#card-image-status"));

function updateCardImageZoom() {
  const zoom = cardImageZoom.valueAsNumber;
  cardPhoto.style.setProperty("--card-image-scale", zoom / 100);
  cardImagePercent.value = `${zoom}%`;
  cardImageZoom.setAttribute("aria-valuetext", cardImagePercent.value);
}

cardImageZoom.addEventListener("input", updateCardImageZoom);

const gift = document.querySelector("#gift");
if (typeof gift.showModal === "function") {
  const giftBox = gift.querySelector(".gift-box");
  const giftStatus = document.querySelector("#gift-image-status");
  const boxes = [
    { button: document.querySelector("#open-gift"), photo: document.querySelector("#gift-photo"), color: "tree-gift--gold" },
    { button: document.querySelector("#open-pine-gift"), photo: document.querySelector("#pine-gift-photo"), color: "tree-gift--pine" },
  ];
  let currentBox = boxes[0];
  for (const box of boxes) {
    box.button.hidden = false;
    box.button.addEventListener("click", () => {
      currentBox.photo.hidden = true;
      giftBox.classList.remove(currentBox.color);
      currentBox = box;
      currentBox.photo.hidden = false;
      giftBox.classList.add(currentBox.color);
      giftStatus.textContent = "";
      gift.showModal();
    });
  }
  installImagePicker(document.querySelector("#choose-gift-image"), document.querySelector("#gift-image-file"),
    () => currentBox.photo, giftStatus);
}

const wish = document.querySelector("#wish");

if (typeof wish.showModal === "function") {
  const revealWish = document.querySelector("#reveal-wish");
  const closeEnvelope = document.querySelector("#close-envelope");
  const envelopeFlap = wish.querySelector(".wish-envelope-flap");
  const wishLetter = document.querySelector("#wish-letter");
  const letterPaper = wishLetter.querySelector(".wish-letter");
  const wishHeading = document.querySelector("#wish-title");
  const treeEnvelope = wishButton.querySelector(".tree-wish-envelope");
  let pull;
  let paperPull;

  async function dismissEnvelope() {
    if (!wish.open || wish.classList.contains("is-closing")) return;

    wish.style.setProperty("--closing-flap", getComputedStyle(envelopeFlap).transform);
    wish.style.setProperty("--closing-paper-opacity", getComputedStyle(letterPaper).opacity);
    wish.classList.add("is-closing");
    revealWish.hidden = true;
    closeEnvelope.disabled = true;
    const closing = closeEnvelope.getAnimations()
      .find(({ animationName }) => animationName === "wish-envelope-close");
    if (closing) await closing.finished.catch(() => {});
    if (wish.open && wish.classList.contains("is-closing")) wish.close();
  }

  function openEnvelope() {
    if (wish.open) return;
    wish.classList.remove("is-reading", "is-closing", "is-envelope-open", "is-paper-pulling");
    wish.style.removeProperty("--paper-pull");
    paperPull = undefined;
    wishLetter.inert = true;
    revealWish.hidden = true;
    revealWish.setAttribute("aria-expanded", "false");
    closeEnvelope.setAttribute("aria-label", "Mở phong thư");
    closeEnvelope.disabled = false;
    wishButton.focus({ preventScroll: true });
    wish.showModal();
  }

  function resetTreeLetter() {
    wishButton.classList.remove("is-pulling", "is-snapping");
    for (const property of ["--wish-drag-x", "--wish-drag-y", "--wish-drag-tilt",
      "--wish-thread-length", "--wish-thread-angle", "--wish-tension"]) {
      wishButton.style.removeProperty(property);
    }
  }

  async function detachTreeLetter() {
    pull = undefined;
    wishButton.classList.remove("is-pulling");
    wishButton.classList.add("is-detached", "is-snapping");
    wishAnchor.inert = true;
    const fall = treeEnvelope.getAnimations().find(({ animationName }) => animationName === "tree-wish-fall");
    if (fall) await fall.finished.catch(() => {});
    resetTreeLetter();
    if (hanger.selected) placeTreeLetter(hanger.selected.x, hanger.selected.y);
    openEnvelope();
  }

  wishButton.hidden = false;
  wishAnchor.hidden = !outlineContext;

  function visibleHangers() {
    const bounds = treeOutline.getBoundingClientRect();
    const card = treeCard.getBoundingClientRect();
    return hanger.points.filter((point) => {
      const x = bounds.left + point.x * treeLayout.scale;
      const y = bounds.top + point.y * treeLayout.scale;
      return x >= card.left && x <= card.right && y >= card.top && y <= card.bottom;
    });
  }

  wishAnchor.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || pull || !hanger.selected || wish.open) return;
    hanger.drag = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      initialX: hanger.x, initialY: hanger.y, x: hanger.x, y: hanger.y,
    };
    wishAnchor.setPointerCapture(event.pointerId);
  });

  wishAnchor.addEventListener("pointermove", (event) => {
    const drag = hanger.drag;
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.x = Math.max(0, Math.min(outlineArtwork.width, drag.initialX + dx / treeLayout.scale));
    drag.y = Math.max(0, Math.min(outlineArtwork.height, drag.initialY + dy / treeLayout.scale));
    moveTreeHanger();
  });

  function finishAnchorDrag(event) {
    const drag = hanger.drag;
    if (event.pointerId !== drag?.id) return;
    hanger.drag = undefined;
    if (!drag.moved) return;
    if (event.type === "pointerup") {
      let distance = Infinity;
      for (const point of visibleHangers()) {
        const candidate = Math.hypot(point.x - drag.x, point.y - drag.y);
        if (candidate >= distance) continue;
        distance = candidate;
        hanger.selected = point;
      }
    }
    moveTreeHanger();
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    wishAnchor.addEventListener(type, finishAnchorDrag);
  }

  wishAnchor.addEventListener("keydown", (event) => {
    if (!hanger.selected || hanger.drag || pull) return;
    const { tier, side } = hanger.selected;
    const directions = {
      ArrowLeft: { tier, side: 0 }, ArrowRight: { tier, side: 1 },
      ArrowUp: { tier: tier - 1, side }, ArrowDown: { tier: tier + 1, side },
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const point = visibleHangers().find((candidate) => candidate.tier === direction.tier && candidate.side === direction.side);
    if (!point || point === hanger.selected) return;
    hanger.selected = point;
    moveTreeHanger();
  });

  reducedMotion.addEventListener("change", () => {
    if (hanger.frame) moveTreeHanger();
  });

  wishButton.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || hanger.drag || wish.open || wishButton.classList.contains("is-detached")) return;
    const drop = parseFloat(wishButton.style.getPropertyValue("--wish-rest-drop")) || 16;
    const bounds = wishButton.getBoundingClientRect();
    const position = getComputedStyle(wishButton);
    pull = {
      id: event.pointerId, x: event.clientX, y: event.clientY, drop,
      baseX: parseFloat(position.getPropertyValue("--wish-drag-x")) || 0,
      baseY: parseFloat(position.getPropertyValue("--wish-drag-y")) || 0,
      scale: treeLayout.scale,
      leftRoom: Math.max(0, bounds.left - 4) / treeLayout.scale,
      rightRoom: Math.max(0, window.innerWidth - bounds.right - 4) / treeLayout.scale,
      breakAt: drop + (4 / 3) * Math.max(65, Math.min(106, window.innerHeight * 0.13)),
    };
    stopHangerSwing();
    wishButton.setPointerCapture(event.pointerId);
  });

  wishButton.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pull?.id) return;
    const deltaX = event.clientX - pull.x;
    const deltaY = event.clientY - pull.y;
    if (!wishButton.classList.contains("is-pulling") && Math.hypot(deltaX, deltaY) < 6) return;

    wishButton.classList.add("is-pulling");
    const x = Math.max(-pull.leftRoom, Math.min(pull.rightRoom, pull.baseX + deltaX * 0.82 / pull.scale));
    const y = pull.drop + pull.baseY + deltaY * 0.82 / pull.scale;
    const length = Math.hypot(x, y);
    const ratio = length > pull.breakAt ? pull.breakAt / length : 1;
    const tension = Math.max(0, (length * ratio - pull.drop) / (pull.breakAt - pull.drop));

    positionTreeLetter(x * ratio, y * ratio - pull.drop, Math.max(-12, Math.min(12, x * -0.28)));
    wishButton.style.setProperty("--wish-tension", tension);

    if (length >= pull.breakAt) detachTreeLetter();
  });

  function releaseTreeLetter(event) {
    if (event.pointerId !== pull?.id) return;
    pull = undefined;
    resetTreeLetter();
    if (hanger.selected && (hanger.x !== hanger.selected.x || hanger.y !== hanger.selected.y)) moveTreeHanger();
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    wishButton.addEventListener(type, releaseTreeLetter);
  }
  wish.addEventListener("close", () => {
    wishButton.classList.remove("is-detached");
    wishAnchor.inert = !tree.classList.contains("is-lit");
  });

  function readLetter() {
    if (!wish.classList.contains("is-envelope-open") || wish.classList.contains("is-reading")) return;
    paperPull = undefined;
    wish.classList.remove("is-paper-pulling");
    wish.classList.add("is-reading");
    wishLetter.inert = false;
    closeEnvelope.disabled = true;
    revealWish.setAttribute("aria-expanded", "true");
    wishHeading.focus({ preventScroll: true });
    revealWish.hidden = true;
  }

  revealWish.addEventListener("click", (event) => {
    if (event.detail === 0) readLetter();
  });
  revealWish.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    paperPull = { id: event.pointerId, startY: event.clientY };
    wish.classList.add("is-paper-pulling");
    revealWish.setPointerCapture(event.pointerId);
  });
  revealWish.addEventListener("pointermove", (event) => {
    if (event.pointerId !== paperPull?.id) return;
    const distance = Math.max(0, paperPull.startY - event.clientY);
    wish.style.setProperty("--paper-pull", `${-Math.min(distance, 48)}px`);
    if (distance >= 48) readLetter();
  });
  function releasePaper(event) {
    if (event.pointerId !== paperPull?.id) return;
    paperPull = undefined;
    wish.classList.remove("is-paper-pulling");
    wish.style.removeProperty("--paper-pull");
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    revealWish.addEventListener(event, releasePaper);
  }

  closeEnvelope.addEventListener("click", () => {
    if (wish.classList.contains("is-envelope-open")) {
      dismissEnvelope();
      return;
    }
    wish.classList.add("is-envelope-open");
    closeEnvelope.setAttribute("aria-label", "Đóng bao thư");
    revealWish.hidden = false;
    revealWish.focus({ preventScroll: true });
  });
  wish.addEventListener("cancel", (event) => {
    if (wish.classList.contains("is-reading")) return;
    event.preventDefault();
    dismissEnvelope();
  });

  wish.addEventListener("click", (event) => {
    if (event.target !== wish) return;
    if (!wish.classList.contains("is-reading")) {
      dismissEnvelope();
      return;
    }
    const bounds = wish.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom) wish.close();
  });
}

const editor = document.querySelector("#editor");

if (typeof editor.showModal === "function") {
  const editButton = document.querySelector("#open-editor");
  const editorForm = document.querySelector("#editor-form");
  const nameField = document.querySelector("#editor-name");
  const headingField = document.querySelector("#editor-heading");
  const messageField = document.querySelector("#editor-message");
  const wishTitle = document.querySelector("#wish-title");
  const wishMessage = document.querySelector("#wish-message");
  const recipientLabels = document.querySelectorAll("[data-recipient]");
  const storageKey = "giang-sinh-card";
  const measure = document.createElement("canvas").getContext("2d");
  const segmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("vi", { granularity: "grapheme" })
    : null;

  const defaultCard = {
    name: treeRows.lastElementChild.textContent,
    heading: wishTitle.textContent.trim(),
    message: wishMessage.textContent.trim(),
  };
  const defaultShortName = shortName(defaultCard.name);
  let card = defaultCard;
  let draftName = defaultCard.name;

  function normalizeName(value) {
    return value.normalize("NFC").trim().replace(/\s+/g, " ");
  }

  function shortName(name) {
    return name.split(" ").at(-1);
  }

  function defaultLetter(name) {
    const recipient = shortName(name);
    return {
      heading: defaultCard.heading.replace(defaultShortName, () => recipient),
      message: defaultCard.message.replace(defaultShortName, () => recipient),
    };
  }

  function renderCard() {
    const { name, heading, message } = card;
    for (const label of recipientLabels) label.textContent = `Gửi ${name}`;
    wishTitle.textContent = heading;
    wishMessage.textContent = message;
    document.title = `Giáng sinh an lành, ${name}!`;
    document.querySelector('meta[name="description"]').content = `Một tấm thiệp Giáng sinh dành riêng cho ${name}.`;
    tree.setAttribute("aria-label", `Cây thông kết từ tên ${name}`);

    const letters = segmenter
      ? Array.from(segmenter.segment(name), ({ segment }) => segment)
      : Array.from(name);
    const prefixes = [];
    let prefix = "";
    for (const letter of letters) {
      prefix += letter;
      if (letter !== " ") prefixes.push(prefix);
    }

    // Keep long names compact by spacing their prefixes across at most 16 rows.
    const rowCount = Math.min(prefixes.length, 16);
    const rows = Array.from({ length: rowCount }, (_, index) => {
      const row = document.createElement("li");
      const prefixIndex = Math.round(index * (prefixes.length - 1) / Math.max(1, rowCount - 1));
      row.textContent = prefixes[prefixIndex];
      return row;
    });
    treeRows.replaceChildren(...rows);
    tree.style.setProperty("--tree-aspect-height", Math.min(1.06, 0.36 + rowCount * 0.06));

    function fitRows() {
      if (card.name !== name) return;
      const heightLimit = 77 / rowCount;
      if (measure) measure.font = '600 100px "Playfair Display", Georgia, serif';
      const textWidth = measure ? measure.measureText(name).width / 100 : letters.length;
      const spacedWidth = textWidth + 0.13 * (letters.length - 1);
      const widthLimit = 84 / (spacedWidth * 1.16);
      treeRows.style.setProperty("--tree-font-limit", `${Math.min(heightLimit, widthLimit)}cqw`);
      drawTreeOutline();
    }

    fitRows();
    document.fonts?.load('600 100px "Playfair Display"', name).then(fitRows, () => {});
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (typeof saved?.name === "string") {
      const name = normalizeName(saved.name).slice(0, nameField.maxLength).trim();
      if (name) {
        const fallback = defaultLetter(name);
        card = {
          name,
          heading: typeof saved.heading === "string"
            ? saved.heading.trim().slice(0, headingField.maxLength) || fallback.heading
            : fallback.heading,
          message: typeof saved.message === "string"
            ? saved.message.trim().slice(0, messageField.maxLength) || fallback.message
            : fallback.message,
        };
      }
    }
  } catch {
    // Use the original card when browser storage is unavailable or unreadable.
  }

  if (card !== defaultCard) renderCard();

  editButton.hidden = false;
  editButton.addEventListener("click", () => {
    draftName = card.name;
    nameField.value = card.name;
    headingField.value = card.heading;
    messageField.value = card.message;
    for (const field of [nameField, headingField, messageField]) field.setCustomValidity("");
    editButton.focus({ preventScroll: true });
    editor.showModal();
  });

  for (const field of [nameField, headingField, messageField]) {
    field.addEventListener("input", () => field.setCustomValidity(""));
  }

  nameField.addEventListener("input", () => {
    const previous = defaultLetter(draftName);
    draftName = normalizeName(nameField.value) || defaultCard.name;
    const next = defaultLetter(draftName);
    if (headingField.value === previous.heading) headingField.value = next.heading;
    if (messageField.value === previous.message) messageField.value = next.message;
  });

  document.querySelector("#cancel-editor").addEventListener("click", () => editor.close());
  editorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    for (const field of [nameField, headingField, messageField]) {
      if (!field.value.trim()) field.setCustomValidity("Vui lòng nhập nội dung cho mục này.");
    }
    if (!editorForm.reportValidity()) return;

    card = {
      name: normalizeName(nameField.value),
      heading: headingField.value.trim(),
      message: messageField.value.trim(),
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(card));
    } catch {
      // Keep changes visible for the current session even without browser storage.
    }
    renderCard();
    editor.close();
  });
}

const musicToggle = document.querySelector("#music-toggle");
const AudioEngine = window.AudioContext || window.webkitAudioContext;

if (AudioEngine) {
  const melody = [
    [72, 0], [76, 0.5], [79, 1], [81, 1.75], [79, 2.5], [76, 3.2],
    [74, 4], [77, 4.5], [81, 5], [84, 5.75], [81, 6.5], [77, 7.2],
    [76, 8], [79, 8.5], [83, 9], [84, 9.75], [79, 10.5], [76, 11.2],
    [74, 12], [77, 12.5], [79, 13], [76, 13.75], [72, 14.5],
  ];
  const bass = [[48, 0], [53, 4], [52, 8], [55, 12], [48, 14.5]];
  const beat = 0.61;
  let audio;
  let output;
  let repeat;

  function playBell(note, time, volume, duration, shape) {
    const tone = audio.createOscillator();
    const envelope = audio.createGain();
    tone.type = shape;
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    tone.connect(envelope).connect(output);
    tone.start(time);
    tone.stop(time + duration + 0.02);
  }

  function playPhrase(startTime) {
    for (const [note, position] of melody) {
      playBell(note, startTime + position * beat, 0.13, 1.5, "triangle");
    }
    for (const [note, position] of bass) {
      playBell(note, startTime + position * beat, 0.15, 2.1, "sine");
    }

    const nextTime = startTime + 17 * beat;
    const delay = Math.max(0, (nextTime - audio.currentTime - 0.15) * 1000);
    repeat = setTimeout(() => playPhrase(Math.max(nextTime, audio.currentTime + 0.03)), delay);
  }

  musicToggle.hidden = false;
  musicToggle.addEventListener("click", async () => {
    if (musicToggle.getAttribute("aria-pressed") === "true") {
      clearTimeout(repeat);
      const fadingOutput = output;
      fadingOutput.gain.setTargetAtTime(0, audio.currentTime, 0.018);
      setTimeout(() => fadingOutput.disconnect(), 150);
      musicToggle.setAttribute("aria-pressed", "false");
      return;
    }

    musicToggle.disabled = true;
    try {
      audio ??= new AudioEngine();
      await audio.resume();
      output = audio.createGain();
      output.gain.value = 0.42;
      output.connect(audio.destination);
      playPhrase(audio.currentTime + 0.05);
      musicToggle.setAttribute("aria-pressed", "true");
    } catch {
      musicToggle.hidden = true;
    } finally {
      musicToggle.disabled = false;
    }
  });
}
