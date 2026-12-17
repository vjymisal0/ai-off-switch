// The weekly share card: text for it, and a 1200x630 image drawn locally on a canvas.
// Nothing is uploaded; the popup turns the canvas into a file the user saves or copies.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.shareCard = (() => {
  const WIDTH = 1200;
  const HEIGHT = 630;
  const DISPLAY = 'Bahnschrift, "DIN Alternate", "DIN 2014", "Roboto Condensed", "Arial Narrow", sans-serif';
  const BODY = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
  const C = {
    plate: "#E4E6E1",
    ink: "#1A1E23",
    muted: "#555D66",
    rule: "#C2C6BE",
    wheel: "#22272D",
    digit: "#F3F4F0",
    digitDim: "#6B737C",
    lamp: "#E09A1A",
  };

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function shareText(stats) {
    return `I hid ${plural(stats.headline, "AI answer", "AI answers")} from Google this week.`;
  }

  function breakdownText(stats) {
    return [
      plural(stats.aiOverview, "AI Overview", "AI Overviews"),
      plural(stats.aiMode, "AI Mode link", "AI Mode links"),
      plural(stats.shorts, "Shorts shelf", "Shorts shelves"),
    ].join(" · ");
  }

  /** The counter as meter wheels: at least four digits, more when needed. */
  function digits(n) {
    return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(4, "0");
  }

  function wrap(ctx, text, maxWidth) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(canvas, stats) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    const left = 80;

    ctx.fillStyle = C.plate;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Meter wheels.
    const ds = digits(stats.headline);
    const firstReal = ds.search(/[1-9]/);
    const wheelW = ds.length > 6 ? 100 : 136;
    const wheelH = 196;
    const top = 70;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(wheelH * 0.74)}px ${DISPLAY}`;
    [...ds].forEach((d, i) => {
      const x = left + i * (wheelW + 10);
      roundRect(ctx, x, top, wheelW, wheelH, 10);
      ctx.fillStyle = C.wheel;
      ctx.fill();
      const leading = firstReal === -1 ? i < ds.length - 1 : i < firstReal;
      ctx.fillStyle = leading ? C.digitDim : C.digit;
      ctx.fillText(d, x + wheelW / 2, top + wheelH / 2 + 4);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x, top + wheelH / 2 - 1, wheelW, 2);
    });

    // Sentence and breakdown.
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.font = `600 50px ${BODY}`;
    let y = top + wheelH + 86;
    for (const line of wrap(ctx, shareText(stats), WIDTH - left * 2)) {
      ctx.fillText(line, left, y);
      y += 62;
    }
    ctx.fillStyle = C.muted;
    ctx.font = `400 30px ${BODY}`;
    ctx.fillText(breakdownText(stats), left, y + 4);

    // Footer: pilot lamp and name.
    ctx.fillStyle = C.rule;
    ctx.fillRect(left, HEIGHT - 98, WIDTH - left * 2, 2);
    ctx.fillStyle = C.lamp;
    ctx.beginPath();
    ctx.arc(left + 11, HEIGHT - 50, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.font = `600 32px ${DISPLAY}`;
    ctx.textBaseline = "middle";
    ctx.fillText("AI Off Switch — free & open source", left + 36, HEIGHT - 48);
  }

  return { WIDTH, HEIGHT, shareText, breakdownText, digits, draw };
})();
