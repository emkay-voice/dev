// Emkay Dev's pages under code/ and blocks/: the language and the texts.
//
// A page loads texts.js and this, then calls Page.start({title, description,
// render}). Every element with data-t="key" gets TEXTS[lang][key] (texts may
// hold <b>, <code>, <kbd> and links: they are ours, from texts.js),
// data-t-alt its alt text; render(t, lang) does the rest of the page's own.
// The language: ?lang=, then the one picked before (shared with emkay.ai and
// Emkay Blocks), then the browser's; English for any text a language lacks.
const Page = (() => {
  const LANGS = Object.keys(TEXTS);
  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    let saved = null;
    try { saved = localStorage.getItem("emkay-site-lang"); } catch {}
    for (const want of [q, saved, ...(navigator.languages || [navigator.language])]) {
      if (!want) continue;
      // Norwegian as "no" or "nn" reads the Bokmål texts
      const w = want.toLowerCase().replace(/^(no|nn)(?=-|$)/, "nb");
      const hit = LANGS.find((l) => l.toLowerCase() === w) || LANGS.find((l) => l.split("-")[0] === w.split("-")[0]);
      if (hit) return hit;
    }
    return "en";
  }
  let lang = pickLang();
  const t = (key) => TEXTS[lang][key] ?? TEXTS.en[key];
  let opts = {};

  function render() {
    document.documentElement.lang = lang;
    if (opts.title) document.title = t(opts.title);
    const meta = document.querySelector('meta[name="description"]');
    if (meta && opts.description) meta.content = t(opts.description);
    document.querySelectorAll("[data-t]").forEach((el) => { el.innerHTML = t(el.dataset.t); });
    document.querySelectorAll("[data-t-alt]").forEach((el) => { el.alt = t(el.dataset.tAlt); });
    opts.render?.(t, lang);
  }

  // a <code class="copy"> copies itself when clicked
  document.addEventListener("click", async (e) => {
    const el = e.target.closest(".copy");
    if (!el) return;
    try { await navigator.clipboard.writeText(el.textContent); el.classList.add("done"); setTimeout(() => el.classList.remove("done"), 1500); } catch {}
  });

  function start(o = {}) {
    opts = o;
    const picker = document.getElementById("lang");
    if (picker) {
      for (const l of LANGS) picker.append(new Option(TEXTS[l]._name, l));
      picker.value = lang;
      picker.onchange = () => {
        lang = picker.value;
        try { localStorage.setItem("emkay-site-lang", lang); } catch {}
        render();
      };
    }
    render();
  }

  return { start, t: (key) => t(key), get lang() { return lang; } };
})();
