// Rendu SVG du graphique comparatif d'adoption
// Gère uniquement la géométrie SVG, les axes, le tracé progressif et l'anticollision des badges.

const AdoptionChart = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const VIEWBOX_W = 960;
  const VIEWBOX_H = 480;
  const MARGIN = { top: 38, right: 175, bottom: 54, left: 64 };
  const PLOT_W = VIEWBOX_W - MARGIN.left - MARGIN.right;
  const PLOT_H = VIEWBOX_H - MARGIN.top - MARGIN.bottom;
  const MAX_Y = 65;

  let svgEl = null;
  let dataRef = null;
  let curveElements = [];
  let badgeElements = [];
  let placedLabels = [];

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  function scaleX(years) {
    const maxYears = dataRef ? dataRef.max_years : 65;
    return MARGIN.left + (years / maxYears) * PLOT_W;
  }

  function scaleY(percent) {
    return MARGIN.top + PLOT_H - (percent / MAX_Y) * PLOT_H;
  }

  // Tronque la courbe au premier franchissement du seuil (interpolation linéaire).
  // Les points au-delà du seuil sont ignorés à l'affichage ; les données brutes restent dans data.js.
  function getCrossedPoints(points, threshold) {
    for (let i = 0; i < points.length; i++) {
      if (points[i].adoption >= threshold) {
        if (i === 0) return [points[0]];
        const prev = points[i - 1];
        const curr = points[i];
        if (curr.adoption === threshold) return points.slice(0, i + 1);
        const ratio = (threshold - prev.adoption) / (curr.adoption - prev.adoption);
        const crossOffset = prev.year_offset + ratio * (curr.year_offset - prev.year_offset);
        return points.slice(0, i).concat([{ year_offset: crossOffset, adoption: threshold }]);
      }
    }
    return points.slice();
  }

  function buildSmoothPath(points) {
    if (!points.length) return "";
    const coords = points.map((p) => ({
      x: scaleX(p.year_offset),
      y: scaleY(p.adoption)
    }));
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const dx = (p1.x - p0.x) * 0.42;
      const c1x = (p0.x + dx).toFixed(1);
      const c1y = p0.y.toFixed(1);
      const c2x = (p1.x - dx).toFixed(1);
      const c2y = p1.y.toFixed(1);
      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  }

  function init(svgElement, adoptionData) {
    svgEl = svgElement;
    dataRef = adoptionData;
    svgEl.setAttribute("viewBox", `0 0 ${VIEWBOX_W} ${VIEWBOX_H}`);
    renderAxes();
  }

  function renderAxes() {
    if (!svgEl || !dataRef) return;
    svgEl.innerHTML = "";
    curveElements = [];
    badgeElements = [];
    placedLabels = [];

    const gridGroup = el("g", { class: "chart-grid" });

    // Grille horizontale
    [0, 25, 50].forEach((pct) => {
      const y = scaleY(pct);
      const isThreshold = pct === dataRef.threshold_percent;
      gridGroup.appendChild(
        el("line", {
          x1: MARGIN.left,
          y1: y,
          x2: VIEWBOX_W - MARGIN.right,
          y2: y,
          stroke: isThreshold ? "#E4632E" : "rgba(18, 118, 118, 0.2)",
          "stroke-width": isThreshold ? 2.5 : 1,
          "stroke-dasharray": isThreshold ? "8 5" : "none"
        })
      );
      gridGroup.appendChild(
        el(
          "text",
          {
            x: MARGIN.left - 12,
            y: y + 5,
            "text-anchor": "end",
            fill: isThreshold ? "#B8431A" : "#0D1617",
            "font-family": "Oswald, sans-serif",
            "font-size": isThreshold ? "16" : "14",
            "font-weight": isThreshold ? "700" : "500"
          },
          `${pct} %`
        )
      );
    });

    // Libellé du seuil porté par le tick d'axe « 50 % » (orange) : un libellé
    // supplémentaire dans la zone serait recouvert par les badges de fin de courbe.

    // Grille verticale (années)
    for (let yr = 0; yr <= dataRef.max_years; yr += 10) {
      const x = scaleX(yr);
      gridGroup.appendChild(
        el("line", {
          x1: x,
          y1: MARGIN.top,
          x2: x,
          y2: VIEWBOX_H - MARGIN.bottom,
          stroke: "rgba(18, 118, 118, 0.14)",
          "stroke-width": 1
        })
      );
      gridGroup.appendChild(
        el(
          "text",
          {
            x: x,
            y: VIEWBOX_H - MARGIN.bottom + 22,
            "text-anchor": "middle",
            fill: "#0D1617",
            "font-family": "Inter, sans-serif",
            "font-size": "13",
            "font-weight": "600"
          },
          yr === 0 ? "0" : `${yr} ans`
        )
      );
    }

    // Axes principaux
    gridGroup.appendChild(
      el("line", {
        x1: MARGIN.left,
        y1: MARGIN.top,
        x2: MARGIN.left,
        y2: VIEWBOX_H - MARGIN.bottom,
        stroke: "#0D1617",
        "stroke-width": 2
      })
    );
    gridGroup.appendChild(
      el("line", {
        x1: MARGIN.left,
        y1: VIEWBOX_H - MARGIN.bottom,
        x2: VIEWBOX_W - MARGIN.right,
        y2: VIEWBOX_H - MARGIN.bottom,
        stroke: "#0D1617",
        "stroke-width": 2
      })
    );

    // Titre axe X
    gridGroup.appendChild(
      el(
        "text",
        {
          x: MARGIN.left + PLOT_W / 2,
          y: VIEWBOX_H - 10,
          "text-anchor": "middle",
          fill: "#0B4E4E",
          "font-family": "Oswald, sans-serif",
          "font-size": "14",
          "font-weight": "700",
          "letter-spacing": "0.06em"
        },
        "ANNÉES ÉCOULÉES DEPUIS LE LANCEMENT COMMERCIAL"
      )
    );

    svgEl.appendChild(gridGroup);

    // Préparer les groupes de courbes et badges (cachés au départ)
    const curvesLayer = el("g", { class: "chart-curves" });
    const badgesLayer = el("g", { class: "chart-badges" });

    dataRef.technologies.forEach((tech) => {
      const pts = getCrossedPoints(tech.points, dataRef.threshold_percent);
      const pathD = buildSmoothPath(pts);
      const pathNode = el("path", {
        d: pathD,
        fill: "none",
        stroke: tech.color,
        "stroke-width": tech.stroke_width || 3.5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0"
      });
      curvesLayer.appendChild(pathNode);
      const totalLen = pathNode.getTotalLength();
      pathNode.setAttribute("stroke-dasharray", totalLen);
      pathNode.setAttribute("stroke-dashoffset", totalLen);
      curveElements.push({ node: pathNode, totalLen, tech, endPoint: pts[pts.length - 1] });

      const badgeGroup = el("g", { opacity: "0" });
      badgesLayer.appendChild(badgeGroup);
      badgeElements.push(badgeGroup);
    });

    svgEl.appendChild(curvesLayer);
    svgEl.appendChild(badgesLayer);
  }

  function resolveLabelY(targetX, targetY) {
    // Évite les chevauchements quand plusieurs courbes finissent près de l'axe gauche
    let candidateY = targetY;
    const minVerticalGap = 28;
    const xProximity = 165;

    for (let attempt = 0; attempt < 10; attempt++) {
      const collision = placedLabels.some(
        (pos) =>
          Math.abs(pos.x - targetX) < xProximity &&
          Math.abs(pos.y - candidateY) < minVerticalGap
      );
      if (!collision) break;
      // Alterne au-dessus et en dessous pour rester dans la zone utile
      const step = Math.ceil((attempt + 1) / 2) * minVerticalGap;
      candidateY = attempt % 2 === 0 ? targetY - step : targetY + step;
      if (candidateY < MARGIN.top + 16) candidateY = targetY + step;
      if (candidateY > VIEWBOX_H - MARGIN.bottom - 16) candidateY = targetY - step;
    }

    placedLabels.push({ x: targetX, y: candidateY });
    return candidateY;
  }

  function drawCurve(index, progress, instant = false) {
    const item = curveElements[index];
    if (!item) return;

    // Atténuer légèrement les courbes précédentes pour faire ressortir la courbe active
    curveElements.forEach((c, i) => {
      if (i < index) {
        c.node.setAttribute("opacity", "0.55");
      } else if (i === index) {
        c.node.setAttribute("opacity", "1");
      }
    });

    const p = instant ? 1 : Math.max(0, Math.min(1, progress));
    const offset = item.totalLen * (1 - p);
    item.node.setAttribute("stroke-dashoffset", offset.toFixed(2));
  }

  function freezeBadge(index) {
    const item = curveElements[index];
    const badgeGroup = badgeElements[index];
    if (!item || !badgeGroup) return;

    if (badgeGroup.childNodes.length > 0) {
      badgeGroup.setAttribute("opacity", "1");
      return;
    }

    const tech = item.tech;
    const lastPt = item.endPoint || tech.points[tech.points.length - 1];
    const ptX = scaleX(lastPt.year_offset);
    const ptY = scaleY(lastPt.adoption);

    // Point final sur la courbe
    badgeGroup.appendChild(
      el("circle", {
        cx: ptX,
        cy: ptY,
        r: tech.id === "genai" ? 6.5 : 5,
        fill: tech.id === "genai" ? "#E3A535" : tech.color,
        stroke: "#0D1617",
        "stroke-width": 2
      })
    );

    const labelX = ptX + 14;
    const labelY = resolveLabelY(labelX, ptY);

    // Trait de rappel discret si l'étiquette a été décalée verticalement
    if (Math.abs(labelY - ptY) > 4) {
      badgeGroup.appendChild(
        el("line", {
          x1: ptX,
          y1: ptY,
          x2: labelX - 4,
          y2: labelY,
          stroke: tech.color,
          "stroke-width": 1.2,
          "stroke-dasharray": "3 2"
        })
      );
    }

    const labelText = `${tech.name} : ${tech.badge_label}`;
    const isHero = tech.id === "genai";
    const textWidth = labelText.length * 7.8 + 18;

    badgeGroup.appendChild(
      el("rect", {
        x: labelX - 6,
        y: labelY - 13,
        width: textWidth,
        height: 24,
        rx: 5,
        fill: isHero ? "#E3A535" : "#FAF8F2",
        stroke: isHero ? "#0D1617" : tech.color,
        "stroke-width": isHero ? 2 : 1.5
      })
    );

    badgeGroup.appendChild(
      el(
        "text",
        {
          x: labelX + 3,
          y: labelY + 4,
          fill: isHero ? "#0D1617" : tech.color,
          "font-family": "Oswald, sans-serif",
          "font-size": "14",
          "font-weight": "700",
          "letter-spacing": "0.02em"
        },
        labelText
      )
    );

    badgeGroup.setAttribute("opacity", "1");
  }

  function setCompletedCount(count) {
    renderAxes();
    for (let i = 0; i < count; i++) {
      drawCurve(i, 1, true);
      freezeBadge(i);
    }
    if (count > 0 && count <= curveElements.length) {
      curveElements.forEach((c, i) => {
        if (i < count - 1) c.node.setAttribute("opacity", "0.55");
        if (i === count - 1) c.node.setAttribute("opacity", "1");
      });
    }
  }

  function reset() {
    renderAxes();
  }

  return {
    init,
    renderAxes,
    drawCurve,
    freezeBadge,
    setCompletedCount,
    reset
  };
})();
