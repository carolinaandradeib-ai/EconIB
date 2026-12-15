
/* tiny helpers */

function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return [...(root || document).querySelectorAll(sel)]; }

function noti(msg, isError) {
  const t = $("#noti");
  t.textContent = msg;
  t.className = "noti show" + (isError ? " error" : "");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => (t.className = "noti"), 2200);
}

// AI help (Claude): I used Claude to help me get this fetch + async/await wrapper
// right, especially the error handling. I understood it and reused it everywhere.
// what it does: sends a request to my flask API and gives back the answer. if something
// went wrong it shows the error as a noti and returns null so the calling code can stop.
// Almost every add/edit/delete goes through this one function so error handling lives in one place.
async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,   
  });
  const data = await res.json().catch(() => ({}));    
  if (!res.ok) {                                       
    noti((data.errors || ["Something went wrong"]).join(" "), true);
    return null;
  }
  return data;
}

function showErrors(boxId, errors) {
  const box = $("#" + boxId);
  if (!box) return;
  box.textContent = errors.join(" ");
  box.classList.add("show");
}

/*  modals (the pop up forms)  */

document.addEventListener("click", (e) => {
  const opener = e.target.closest("[data-open-modal]");
  if (opener) $("#" + opener.dataset.openModal).classList.add("open");

  if (e.target.closest("[data-close-modal]") ||
      e.target.classList.contains("modal-overlay")) {
    $all(".modal-overlay.open").forEach((m) => m.classList.remove("open"));
  }
});

const filterState = { subtopic: "", level: "", country: "", text: "" };

function applyFilters() {
  let visible = 0;
  $all(".filterable").forEach((el) => {
    const okSubtopic = !filterState.subtopic || el.dataset.subtopic === filterState.subtopic;
    const lvl = el.dataset.level || "Both";
    const okLevel = !filterState.level || lvl === filterState.level || lvl === "Both";
    const okCountry = !filterState.country || el.dataset.country === filterState.country;
    const okText = !filterState.text || (el.dataset.text || "").includes(filterState.text);
    const show = okSubtopic && okLevel && okCountry && okText;
    el.classList.toggle("hidden", !show);
    if (show) visible++;
  });
  const count = $("#visible-count");
  if (count) count.textContent = visible;
  const empty = $("#no-results");
  if (empty) empty.classList.toggle("hidden", visible > 0);  
}

document.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-filter]");
  if (!pill) return;
  filterState[pill.dataset.filter] = pill.dataset.value;
  $all(`[data-filter="${pill.dataset.filter}"]`).forEach((p) =>
    p.classList.toggle("active", p === pill));  
  applyFilters();
});


const searchBox = $("#search");
if (searchBox) searchBox.addEventListener("input", () => {
  filterState.text = searchBox.value.trim().toLowerCase();
  applyFilters();
});

/*  click a diagram to show its explanation (SC-09)  */

document.addEventListener("click", (e) => {
  const card = e.target.closest("[data-diagram-toggle]");
  if (!card || e.target.closest("button")) return;   
  card.classList.toggle("open");                    
});

/*  save / unsave to library  */

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-toggle-library]");
  if (!btn) return;
  const data = await api("POST", "/api/library/toggle",
    { type: btn.dataset.toggleLibrary, id: btn.dataset.id });
  if (data) {
    noti(data.saved ? "Saved to your Library 🔖" : "Removed from Library");
    setTimeout(() => location.reload(), 450);   
  }
});

/*  make a flashcard  */

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-make-flashcard]");
  if (!btn || btn.disabled) return;
  const data = await api("POST", "/api/flashcards",
    { source_type: btn.dataset.makeFlashcard, source_id: btn.dataset.id });
  if (data) {
    noti("Flashcard created — due today 🗂️");
    setTimeout(() => location.reload(), 450);
  }
});

/*  delete anything  */

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-delete]");
  if (!btn) return;
  if (!confirm("Delete this item? This cannot be undone.")) return;   // ask first!
  const data = await api("DELETE", `/api/${btn.dataset.delete}/${btn.dataset.id}`);
  if (data) { noti("Deleted"); setTimeout(() => location.reload(), 400); }
});

/*  private notes on examples  */

document.addEventListener("click", async (e) => {
  const toggle = e.target.closest("[data-toggle-notes]");
  if (toggle) $("#notes-" + toggle.dataset.toggleNotes).classList.toggle("hidden");

  const add = e.target.closest("[data-add-note]");
  if (add) {
    const input = $("#note-input-" + add.dataset.addNote);
    const data = await api("POST", `/api/examples/${add.dataset.addNote}/notes`,
      { text: input.value });
    if (data) { noti("Private note added 💬"); setTimeout(() => location.reload(), 450); }
  }
});

/*  definitions page (add / edit form)  */

function setupDefinitionForm(section) {
  document.addEventListener("click", (e) => {
    const edit = e.target.closest("[data-edit-def]");
    if (!edit) return;
    $("#def-modal-title").textContent = "Edit Definition";
    $("#def-id").value = edit.dataset.editDef;
    $("#def-term").value = edit.dataset.term;
    $("#def-definition").value = edit.dataset.definition;
    $("#def-subtopic").value = edit.dataset.subtopic;
    $("#def-level").value = edit.dataset.level;
    $("#modal-def").classList.add("open");
  });

  $("#def-save").addEventListener("click", async () => {
    const id = $("#def-id").value;
    const body = {
      term: $("#def-term").value, definition: $("#def-definition").value,
      subtopic: $("#def-subtopic").value, level: $("#def-level").value,
      section,
    };
    const data = id ? await api("PUT", "/api/definitions/" + id, body)
                    : await api("POST", "/api/definitions", body);
    if (data) { noti(id ? "Definition updated" : "Definition added 📖"); location.reload(); }
  });
}

/*  diagrams page (add form)  */

function setupDiagramForm(section) {
  $("#dia-save").addEventListener("click", async () => {
    const body = {
      title: $("#dia-title").value, image: $("#dia-image").value,
      explanation: $("#dia-explanation").value,
      subtopic: $("#dia-subtopic").value, level: $("#dia-level").value,
      section,
    };
    const data = await api("POST", "/api/diagrams", body);
    if (data) { noti("Diagram added 📈"); location.reload(); }
  });
}

/*  examples page (add / edit form)  */

function setupExampleForm(section) {
  document.addEventListener("click", (e) => {
    const edit = e.target.closest("[data-edit-rwe]");
    if (!edit) return;
    const item = JSON.parse(edit.dataset.editRwe);   // the whole example was stored as json
    $("#rwe-modal-title").textContent = "Edit Real World Example";
    $("#rwe-save").textContent = "Save Changes";
    $("#rwe-id").value = item.id;
    $("#rwe-title").value = item.title;
    $("#rwe-description").value = item.description;
    $("#rwe-subtopic").value = item.subtopic;
    $("#rwe-country").value = item.country;
    $("#rwe-data").value = item.data_context || "";
    $("#rwe-diagram").value = item.linked_diagram_id || "";

    $all("#rwe-defs input").forEach((cb) =>
      cb.checked = (item.linked_definition_ids || []).includes(cb.value));
    $("#modal-rwe").classList.add("open");
  });

  $("#rwe-save").addEventListener("click", async () => {
    const id = $("#rwe-id").value;
    const body = {
      title: $("#rwe-title").value, description: $("#rwe-description").value,
      subtopic: $("#rwe-subtopic").value, country: $("#rwe-country").value,
      data_context: $("#rwe-data").value,
      linked_diagram_id: $("#rwe-diagram").value,

      linked_definition_ids: $all("#rwe-defs input:checked").map((cb) => cb.value),
      section,
    };
    const data = id ? await api("PUT", "/api/examples/" + id, body)
                    : await api("POST", "/api/examples", body);
    if (data) { noti(id ? "Example updated" : "Example added 🌐"); location.reload(); }
  });
}



function setupKitForm(definitions, diagrams, examples) {
  const sectionSel = $("#kit-section");


  function makeOption(value,label){
    const opt= document.createElement("option");
    opt.value=value;
    opt.textContent=label
    return opt;
  }
  function fillSelect(select,items,labelkey){
    select.replaceChildren(makeOption("","- None -"));
    items.forEach((it)=> select.append(makeOption(it.id,it[labelkey])));
  }
  function refreshKitOptions() {
    const sec = sectionSel.value;
    $("#kit-subtopic").replaceChildren(...SUBTOPICS_ALL[sec].map((st) => makeOption(st, st)));

    const defsBox = $("#kit-defs");
    defsBox.replaceChildren();
    definitions.filter((d) => d.section === sec).forEach((d) => {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = d.id;
      label.append(box, " " + d.term);
      defsBox.append(label);
    });

    fillSelect($("#kit-diagram"), diagrams.filter((d) => d.section === sec), "title");
    fillSelect($("#kit-rwe"), examples.filter((x) => x.section === sec), "title");
  }
  sectionSel.addEventListener("change", refreshKitOptions);
  refreshKitOptions();

  $("#kit-save").addEventListener("click", async () => {
    const body = {
      title: $("#kit-title").value,
      section: sectionSel.value,
      subtopic: $("#kit-subtopic").value,
      definition_ids: $all("#kit-defs input:checked").map((cb) => cb.value),
      diagram_id: $("#kit-diagram").value,
      rwe_id: $("#kit-rwe").value,
    };
 
    const res = await fetch("/api/kits", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));   // safe even if the reply isn't JSON
    if (!res.ok) { showErrors("kit-errors", data.errors || ["Something went wrong"]); return; }
    noti("Study Kit created 📦");
    location.reload();
  });
}



function setupCalculator() {
  let level = "SL";   // start on SL


  function render() {
    $("#btn-sl").classList.toggle("active", level === "SL");
    $("#btn-hl").classList.toggle("active", level === "HL");
    $("#calc-rows").innerHTML = COMPONENTS[level].map(([key, name, max, weight]) => `
      <div class="card calc-row">
        <div class="info">
          <h3>${name}</h3>
          <p>Weight: ${Math.round(weight * 100)}% · Max marks: ${max}</p>
        </div>
        <div>
          <input type="number" min="0" max="${max}" value="0" data-mark="${key}">
          <span class="max">/ ${max}</span>
        </div>
      </div>`).join("");
    $all("[data-mark]").forEach((inp) => inp.addEventListener("input", update));
    update();
  }

  async function update() {
    const marks = {};
    $all("[data-mark]").forEach((inp) => marks[inp.dataset.mark] = inp.value);
    const data = await api("POST", "/api/grade", { level, marks });
    if (!data) return;
    $("#grade-circle").textContent = data.grade;
    $("#grade-title").textContent = "Estimated Grade: " + data.grade;
    $("#grade-detail").textContent =
      `Weighted overall: ${data.overall}% · boundary for a ${data.grade}: ${data.boundary}%+`;
  }

  $("#btn-sl").addEventListener("click", () => { level = "SL"; render(); });
  $("#btn-hl").addEventListener("click", () => { level = "HL"; render(); });
  render();
}

/*  notes page  */

function setupNotes() {
  $("#note-save").addEventListener("click", async () => {
    const data = await api("POST", "/api/notes",
      { title: $("#note-title").value, content: $("#note-content").value });
    if (data) { noti("Note created 📝"); location.reload(); }
  });


  $all("[data-note-id]").forEach((ta) => {
    ta.addEventListener("blur", async () => {
      const data = await api("PUT", "/api/notes/" + ta.dataset.noteId,
        { content: ta.value });
      if (data) noti("Note saved ✓");
    });
  });
}

/*  flashcard review  */

function setupFlashcards() {
  let queue = [], index = 0, done = 0;   

  const card = $("#fc-card");

  function showCard() {
    if (index >= queue.length) {
      $("#fc-stage").innerHTML = `
        <div class="card fc-done">
          <div class="big">🎉</div>
          <h2>Review complete!</h2>
          <p style="color:var(--ink-soft);margin-top:6px">
            You reviewed ${done} card${done === 1 ? "" : "s"}. The Leitner system has
            scheduled each one based on how well you knew it.</p>
        </div>`;
      return;
    }
    const c = queue[index];
    $("#fc-progress").textContent = `Card ${index + 1} of ${queue.length} · Leitner box ${c.box}`;
    $("#fc-tag").textContent = c.tag || "";
    $("#fc-front").textContent = c.front;
    $("#fc-back").textContent = c.back;
    const img = $("#fc-image");
    if (c.image) { img.src = "/static/diagrams/" + c.image; img.classList.remove("hidden"); }
    else img.classList.add("hidden");
    card.classList.remove("revealed");          
    $("#fc-buttons").classList.remove("show");
    $("#fc-hint").classList.remove("hidden");
  }


  card.addEventListener("click", () => {
    card.classList.add("revealed");
    $("#fc-buttons").classList.add("show");
    $("#fc-hint").classList.add("hidden");
  });


  let busy = false;
  const rateButtons = $all("[data-rate]");
  rateButtons.forEach((btn)=>btn.addEventListener("click", async()=>{
    if (busy) return;
    busy=true;
    rateButtons.forEach((b)=>(b.disabled = true));
    const c = queue[index];
    const data= await api("POST",`/api/flashcards/${c.id}/review`,
      {rating: btn.dataset.rate});
    rateButtons.forEach((b)=>(b.disabled=false));
    busy=false;
    if(!data) return;
    done++;
    index++;
    showCard();
  }))

  api("GET", "/api/flashcards/due").then((cards) => {
    queue = cards || [];
    showCard();
  });
}
