// The step-by-step guide to Emkay Code in the browser, with screenshots from
// vscode.dev (img/code/, English VS Code as people see it): code/#browser
// shows all of it, code/start/ (behind code.emkay.ai) the first three steps.
// Texts are guide_<n>_h and guide_<n> in texts.js.
const Guide = {
  SHOTS: ["1-profile", "2-trust", "3-new-windows", "4-welcome", "5-templates", "6-name", "7-start", "8-answer", "9-save"],

  /** Fill <ol> with steps first…last (1-based), images from base (e.g. "../"). */
  render(list, t, base, first = 1, last = Guide.SHOTS.length) {
    list.innerHTML = "";
    for (let n = first; n <= last; n++) {
      const src = `${base}img/code/${Guide.SHOTS[n - 1]}.webp`;
      const li = document.createElement("li");
      li.innerHTML = `<div><h3></h3><p></p></div>
        <a class="shot" href="${src}" target="_blank" rel="noopener"><img src="${src}" loading="lazy" alt=""></a>`;
      li.querySelector("h3").textContent = t(`guide_${n}_h`);
      li.querySelector("p").innerHTML = t(`guide_${n}`);   // ours, from texts.js: <b>, <kbd>, <i>
      li.querySelector("img").alt = t(`guide_${n}_h`);
      list.append(li);
    }
  },
};
