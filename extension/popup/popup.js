// Toolbar popup: weekly tally, switches, share card, and the "Something broke?" routes.
(() => {
  const { settings: Settings, counter, settingsForm, shareCard, report, links } = AIOFF;
  const store = chrome.storage.local;
  const $ = (id) => document.getElementById(id);
  let stats = { aiOverview: 0, aiMode: 0, shorts: 0, headline: 0 };
  let image = null; // { blob, url } of the current share card

  function showPaused(paused) {
    document.body.toggleAttribute("data-paused", paused);
    $("status").textContent = paused ? "Paused" : "On";
  }

  // Meter: one wheel per digit, each a strip of 0-9 moved to its digit.
  function renderMeter(n) {
    const meter = $("meter");
    const ds = shareCard.digits(n);
    const firstReal = ds.search(/[1-9]/);
    if (meter.children.length !== ds.length) {
      meter.replaceChildren(
        ...[...ds].map((_, i) => {
          const wheel = document.createElement("span");
          wheel.className = "wheel";
          const strip = document.createElement("span");
          strip.className = "strip";
          strip.style.setProperty("--i", String(i));
          for (let k = 0; k <= 9; k++) {
            const digit = document.createElement("span");
            digit.textContent = String(k);
            strip.append(digit);
          }
          wheel.append(strip);
          return wheel;
        })
      );
    }
    // Two frames so a freshly built meter rolls up from zero.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        [...meter.children].forEach((wheel, i) => {
          wheel.classList.toggle("lead", firstReal === -1 ? i < ds.length - 1 : i < firstReal);
          wheel.firstChild.style.setProperty("--d", ds[i]);
        });
      })
    );
  }

  function renderStats(next) {
    stats = next;
    const noun = stats.headline === 1 ? "AI answer" : "AI answers";
    renderMeter(stats.headline);
    $("tally-tail").textContent = `${noun} this week`;
    $("tally-text").textContent = `Hid ${stats.headline} ${noun} this week`;
    // Keep each item on one line when the breakdown wraps.
    const parts = shareCard.breakdownText(stats).split(" · ");
    $("breakdown").replaceChildren(
      ...parts.flatMap((text, i) => {
        const span = document.createElement("span");
        span.textContent = text;
        return i ? [" · ", span] : [span];
      })
    );
    if (!$("share-panel").hidden) makeImage();
  }

  async function makeImage() {
    const canvas = document.createElement("canvas");
    shareCard.draw(canvas, stats);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (image) URL.revokeObjectURL(image.url);
    image = { blob, url: URL.createObjectURL(blob) };
    $("share-preview").src = image.url;
    $("share-preview").alt = `Share card: ${shareCard.shareText(stats)}`;
    $("download").href = image.url;
    return image;
  }

  function note(text) {
    $("share-note").textContent = text;
  }

  $("share").addEventListener("click", async () => {
    const panel = $("share-panel");
    const opening = panel.hidden;
    panel.hidden = !opening;
    $("share").setAttribute("aria-expanded", String(opening));
    note("");
    if (opening) await makeImage();
  });

  $("copy").addEventListener("click", async () => {
    try {
      const { blob } = image || (await makeImage());
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      note("Image copied. Paste it into a post or a chat.");
    } catch {
      note("This browser blocked copying. Use Download image instead.");
    }
  });

  // "Something broke?" routes. A route whose address is not set yet is hidden.
  function browserName() {
    const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
    const named = brands.find((b) => !/not.?a.?brand|chromium/i.test(b.brand)) || brands[0];
    return named ? `${named.brand} ${named.version}` : navigator.userAgent;
  }

  $("report-github").hidden = !links.NEW_ISSUE_URL;
  $("include-url-row").hidden = !links.NEW_ISSUE_URL;
  $("report-store").hidden = !links.STORE_SUPPORT_URL;
  $("broke").hidden = !links.NEW_ISSUE_URL && !links.STORE_SUPPORT_URL;

  $("report-github").addEventListener("click", async () => {
    let pageUrl = "";
    if ($("include-url").checked) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      pageUrl = (tab && tab.url) || "";
    }
    const version = chrome.runtime.getManifest().version;
    chrome.tabs.create({ url: report.issueUrl(links.NEW_ISSUE_URL, { version, browser: browserName(), pageUrl }) });
  });
  $("report-store").addEventListener("click", () => chrome.tabs.create({ url: links.STORE_SUPPORT_URL }));

  // Footer.
  $("open-options").addEventListener("click", () => chrome.runtime.openOptionsPage());
  for (const [id, url] of [["privacy", links.PRIVACY_URL], ["source", links.REPO_URL]]) {
    if (url) $(id).href = url;
    else $(id).hidden = true;
  }

  // Data.
  Settings.load(store).then((s) => {
    showPaused(s.paused);
    settingsForm.render($("form"), s, (key, value) => {
      if (key === "paused") showPaused(value);
      Settings.save(store, { [key]: value });
    });
  });
  counter.weekStats(store).then(renderStats);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes[counter.KEY]) counter.weekStats(store).then(renderStats);
    if (changes[Settings.KEY]) {
      Settings.load(store).then((s) => {
        showPaused(s.paused);
        settingsForm.update($("form"), s);
      });
    }
  });
})();
