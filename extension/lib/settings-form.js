// Builds the on/off switches shared by the popup and the options page.
// Uses DOM calls only (no innerHTML), so it works in any extension page and in tests.
globalThis.AIOFF = globalThis.AIOFF || {};
AIOFF.settingsForm = (() => {
  const GROUPS = [
    {
      title: "",
      items: [["paused", "Pause everywhere", "Turns off every switch below until you turn this off."]],
    },
    {
      title: "Google Search",
      items: [
        ["googleHideOverview", "Hide AI Overview", "Removes the AI summary above the results."],
        ["googleAiModeOff", "Turn off AI Mode", "Hides the AI Mode tab and opens web results instead."],
        ["googleWebOnly", "Web results only", "Plain searches open the Web tab: links, no widgets."],
      ],
    },
    {
      title: "YouTube",
      items: [["youtubeHideShorts", "Hide Shorts", "Removes Shorts shelves and the Shorts menu entry."]],
    },
  ];

  /** Render one labelled switch per setting into `container`; calls onChange(key, checked). */
  function render(container, settings, onChange) {
    const doc = container.ownerDocument;
    const make = (tag, className, text) => {
      const el = doc.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    };
    const markPaused = (paused) => container.toggleAttribute("data-paused", paused);

    container.replaceChildren();
    container.classList.add("switches");
    markPaused(Boolean(settings.paused));

    for (const group of GROUPS) {
      const box = group.title ? make("fieldset", "switch-group") : make("div", "switch-master");
      if (group.title) box.append(make("legend", "", group.title));
      for (const [key, label, hint] of group.items) {
        const row = make("div", "switch-row");
        const lbl = make("label", "switch");
        const input = make("input");
        input.type = "checkbox";
        input.name = key;
        input.setAttribute("role", "switch");
        input.checked = Boolean(settings[key]);
        const hintEl = make("p", "switch-hint", hint);
        hintEl.id = `aioff-hint-${key}`;
        input.setAttribute("aria-describedby", hintEl.id);
        input.addEventListener("change", () => {
          if (key === "paused") markPaused(input.checked);
          onChange(key, input.checked);
        });
        lbl.append(make("span", "switch-name", label), input);
        row.append(lbl, hintEl);
        box.append(row);
      }
      container.append(box);
    }
  }

  /** Set the switches in an already rendered form to match `settings`. */
  function update(container, settings) {
    for (const input of container.querySelectorAll("input[role=switch]")) {
      input.checked = Boolean(settings[input.name]);
    }
    container.toggleAttribute("data-paused", Boolean(settings.paused));
  }

  return { render, update };
})();
