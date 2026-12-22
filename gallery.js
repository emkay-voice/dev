// See my skill: the cards, shared by the front page (the newest few) and
// gallery/ (all of them, to search and sort). The data is gallery/skills.json,
// made by tools/build_gallery.mjs every six hours.
//
//   const g = await Gallery.load(base)       {built, skills: [...]}
//   Gallery.card(skill, t, lang)              a <div class="card gal">
//   const b = await Gallery.loadBlocks(base)  [...] – the blocks gallery, gallery/blocks.json
//   Gallery.blockCard(block, t, lang)         a <div class="card gal"> for a shared block
window.Gallery = (() => {
  /** skill.json is per locale (en-us, da-dk ...): the page's language, else English, else any. */
  function pick(o, lang) {
    if (!o) return "";
    const keys = Object.keys(o);
    const l = lang.toLowerCase();
    const k = keys.find((x) => x === l) || keys.find((x) => x.split("-")[0] === l.split("-")[0])
      || keys.find((x) => x.startsWith("en")) || keys[0];
    return k ? o[k] : "";
  }

  async function load(base = "") {
    try {
      const r = await fetch(base + "gallery/skills.json");
      return r.ok ? await r.json() : { skills: [] };
    } catch { return { skills: [] }; }
  }

  async function loadBlocks(base = "") {
    try {
      const r = await fetch(base + "gallery/blocks.json");
      return r.ok ? (await r.json()).blocks || [] : [];
    } catch { return []; }
  }

  /** What a search matches: names, descriptions, examples, owner and repository, in every language. */
  function haystack(s) {
    const all = (o) => Object.values(o || {}).flat().join(" ");
    return [s.repo, s.owner, s.title, s.about, all(s.name), all(s.description), all(s.examples)].join(" ").toLowerCase();
  }

  /** The address that tries a skill in an Emkay of its own (a profile, emkay-voice/emkay#344). */
  function tryLink(s, lang) {
    const want = encodeURIComponent(EMKAY_LANG(lang));
    if (s.profile) return `https://app.emkay.ai/?setup=${encodeURIComponent(s.profile)}&lang=${want}`;
    const id = `try-${s.repo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 41).replace(/-$/, "");
    const profile = { id, name: pick(s.name, lang) || s.title || s.repo, skills: { add: [`github:${s.repo}`] } };
    const bytes = new TextEncoder().encode(JSON.stringify(profile));
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `https://app.emkay.ai/?lang=${want}#setup=${b64}`;
  }
  /** "da" -> "da-DK": the language Emkay speaks when tried from here */
  function EMKAY_LANG(lang) {
    const map = { en: "en-US", da: "da-DK", de: "de-DE", nl: "nl-NL", fr: "fr-FR", es: "es-ES", it: "it-IT", ca: "ca-ES",
                  gl: "gl-ES", eu: "eu-ES", sv: "sv-SE", nb: "nb-NO", "pt-br": "pt-BR", "pt-pt": "pt-PT" };
    const l = String(lang || "en").toLowerCase();
    return map[l] || map[l.split("-")[0]] || "en-US";
  }

  function card(s, t, lang) {
    const el = document.createElement("div");
    el.className = "card gal";
    el.innerHTML = `<h3></h3><p class="who"><img alt="" loading="lazy"><span></span><span class="tag"></span></p>
      <p class="about"></p><p class="ex"></p><p class="meta small"></p>
      <div class="btns"><a class="open small" target="_blank" rel="noopener"></a><a class="open small ghost" target="_blank" rel="noopener"></a></div>`;
    el.querySelector("h3").textContent = pick(s.name, lang) || s.title;
    el.querySelector(".who img").src = s.avatar + (s.avatar.includes("?") ? "&" : "?") + "s=44";
    el.querySelector(".who span").textContent = s.owner;
    el.querySelector(".tag").textContent = t("gal_untested");
    el.querySelector(".about").textContent = pick(s.description, lang) || s.about;
    const ex = pick(s.examples, lang);
    el.querySelector(".ex").textContent = ex && ex.length ? `“${ex[0]}”` : "";
    const when = new Date(s.updated).toLocaleDateString(lang, { year: "numeric", month: "short", day: "numeric" });
    el.querySelector(".meta").textContent = t("gal_meta").replace("{langs}", s.langs.length).replace("{when}", when)
      + (s.stars ? ` · ★ ${s.stars}` : "");
    const [tryIt, code] = el.querySelectorAll(".btns a");
    // tried in an Emkay of its own, never installed in the visitor's own
    // (emkay-voice/emkay#344): the repository's own .emkay/profile.json, else
    // a profile made here with the skill straight from GitHub
    tryIt.href = tryLink(s, lang);
    tryIt.textContent = t("gal_try");
    // your own copy in Emkay Code, no account (code.emkay.ai, emkay-voice/code#5)
    code.href = `https://code.emkay.ai/?skill=github:${s.repo}&name=${encodeURIComponent(pick(s.name, lang) || s.title || "")}&lang=${encodeURIComponent(lang)}`;
    code.textContent = t("gal_code");
    code.title = t("gal_code_hint").replace(/<[^>]+>/g, "");
    // made in Emkay Blocks: open it as blocks again
    if (s.blocks) {
      const asBlocks = document.createElement("a");
      // the Blocks tab you have (emkay-voice/blocks#21): not loaded again, its Emkay kept
      asBlocks.className = "open small ghost"; asBlocks.target = "emkay-blocks";
      asBlocks.href = `https://blocks.emkay.ai/#open=${encodeURIComponent(s.repo)}&lang=${encodeURIComponent(lang)}`;
      asBlocks.textContent = t("gal_blocks_open");
      el.querySelector(".btns").append(asBlocks);
    }
    return el;
  }

  const escaped = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  /** A little colour in the Python, as in Emkay Blocks. */
  function coloured(py) {
    const parts = /("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(#.*)|\b(from|import|class|def|if|else|elif|return|for|while|in|not|and|or|is|with|as|try|except|None|True|False|pass|lambda)\b/g;
    let out = "", at = 0;
    for (const m of py.matchAll(parts)) {
      out += escaped(py.slice(at, m.index)) + `<span class="${m[1] ? "s" : m[2] ? "c" : "k"}">${escaped(m[0])}</span>`;
      at = m.index + m[0].length;
    }
    return out + escaped(py.slice(at));
  }

  /**
   * A block's Python in a window of its own, wide enough to read: its lines are never broken, a long one is
   * scrolled to. Esc, ✕ or a click beside it closes it.
   */
  function showPython(b, t, use) {
    const box = document.createElement("dialog");
    box.className = "pybox";
    box.innerHTML = `<header><h3></h3><button type="button" class="x">✕</button></header>
      <p class="about"></p><pre class="py" tabindex="0"></pre><div class="btns"></div>`;
    box.querySelector("h3").textContent = `${b.name}(${b.inputs.map((i) => i.name).join(", ")})${b.kind === "value" ? " →" : ""}`;
    box.querySelector(".about").textContent = b.description;
    box.querySelector(".py").innerHTML = coloured(b.code + (b.packages.length ? `\n\n# ${b.packages.join(", ")}` : ""));
    box.querySelector(".x").setAttribute("aria-label", t("gal_close"));
    box.querySelector(".x").onclick = () => box.close();
    box.querySelector(".btns").append(use.cloneNode(true));
    box.onclick = (e) => { if (e.target === box) box.close(); };
    box.onclose = () => box.remove();
    document.body.append(box);
    box.showModal();
  }

  /** A shared block: its name, what it does, where it is from, and all of its Python one click away. */
  function blockCard(b, t, lang) {
    const el = document.createElement("div");
    el.className = "card gal";
    el.innerHTML = `<div class="icon">🧩</div><h3></h3><p class="who"><img alt="" loading="lazy"><span></span></p>
      <p class="sig"></p><p class="about"></p><p class="small from"></p><div class="btns"></div>`;
    el.querySelector("h3").textContent = b.name;
    el.querySelector(".who img").src = b.avatar + (b.avatar.includes("?") ? "&" : "?") + "s=44";
    el.querySelector(".who span").textContent = b.owner;
    el.querySelector(".sig").textContent = `${b.name}(${b.inputs.map((i) => i.name).join(", ")})${b.kind === "value" ? " →" : ""}`;
    el.querySelector(".about").textContent = b.description;
    el.querySelector(".from").textContent = t(b.from.includes("#") ? "gal_bl_skill" : "gal_bl_file").replace("{repo}", b.repo);
    const btns = el.querySelector(".btns");
    const use = document.createElement("a");
    use.className = "open small"; use.target = "emkay-blocks";
    use.href = `https://blocks.emkay.ai/#block=${encodeURIComponent(b.from)}&lang=${encodeURIComponent(lang)}`;
    use.textContent = t("gal_bl_use");
    const code = document.createElement("button");
    code.type = "button"; code.className = "open small ghost"; code.textContent = t("gal_bl_code");
    code.onclick = () => showPython(b, t, use);
    btns.append(use, code);
    return el;
  }

  return { load, loadBlocks, card, blockCard, pick, haystack, tryLink };
})();
