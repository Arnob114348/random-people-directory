// Simple centralized state
const state = {
  people: [], // full list fetched from API
  status: "idle", // 'idle' | 'loading' | 'error' | 'success'
  errorMessage: "",
  searchTerm: "",
};

// DOM references
const els = {
  count: document.getElementById("count"),
  gender: document.getElementById("gender"),
  search: document.getElementById("search"),
  fetchBtn: document.getElementById("fetchBtn"),
  status: document.getElementById("status"),
  results: document.getElementById("results"),
  modalOverlay: document.getElementById("modalOverlay"),
  modalContent: document.getElementById("modalContent"),
};

// API call
async function fetchPeople() {
  const count = els.count.value;
  const gender = els.gender.value;

  state.status = "loading";
  state.errorMessage = "";
  render();

  const params = new URLSearchParams({ results: count, nat: "us,gb,au,ca" });
  if (gender) {
    params.set("gender", gender);
  }

  try {
    const res = await fetch(`https://randomuser.me/api/?${params.toString()}`);

    if (!res.ok) {
      throw new Error(`Request failed with status ${res.status}`);
    }

    const data = await res.json();

    if (!data.results || data.results.length === 0) {
      throw new Error("No results returned");
    }

    state.people = data.results;
    state.status = "success";
  } catch (err) {
    state.status = "error";
    state.errorMessage = err.message || "Something went wrong";
  }
  render();
}

// Derived data (filtered by search term)
function getFilteredPeople() {
  const term = state.searchTerm.trim().toLowerCase();
  if (!term) {
    return state.people;
  }
  return state.people.filter((p) => {
    const fullName = `${p.name.first} ${p.name.last}`.toLowerCase();
    return fullName.includes(term);
  });
}

// Rendering
function render() {
  renderStatus();
  renderResults();
  els.fetchBtn.disabled = state.status === "loading";
}

function renderStatus() {
  els.status.innerHTML = "";
  els.status.className = "status";

  if (state.status === "loading") {
    els.status.classList.add("loading");
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    els.status.appendChild(spinner);
    els.status.appendChild(document.createTextNode("Fetching people…"));
    return;
  }

  if (state.status === "error") {
    els.status.classList.add("error");
    els.status.appendChild(
      document.createTextNode(`Error: ${state.errorMessage}`)
    );
    const retryBtn = document.createElement("button");
    retryBtn.className = "retry-btn";
    retryBtn.id = "retryBtn";
    retryBtn.textContent = "Retry";
    els.status.appendChild(retryBtn);
    return;
  }

  if (state.status === "success") {
    const filtered = getFilteredPeople();
    if (filtered.length === 0) {
      els.status.classList.add("empty");
      els.status.textContent = "No people match your search.";
    } else {
      els.status.textContent = `Showing ${filtered.length} of ${state.people.length} people`;
    }
  }
}

function renderResults() {
  els.results.innerHTML = "";

  if (state.status !== "success") {
    return;
  }

  const filtered = getFilteredPeople();

  filtered.forEach((person) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.uuid = person.login.uuid;

    const img = document.createElement("img");
    img.src = person.picture.medium;
    img.alt = `${person.name.first} ${person.name.last}`;
    card.appendChild(img);

    const info = document.createElement("div");
    info.className = "info";

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = `${person.name.first} ${person.name.last}`;
    info.appendChild(name);

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `${person.location.city}, ${person.location.country}`;
    info.appendChild(meta);

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = person.gender;
    info.appendChild(badge);

    card.appendChild(info);
    els.results.appendChild(card);
  });
}

// Modal (person detail)
function openModal(person) {
  els.modalContent.innerHTML = "";

  const closeBtn = document.createElement("button");
  closeBtn.className = "close-btn";
  closeBtn.id = "closeModalBtn";
  closeBtn.textContent = "×";
  els.modalContent.appendChild(closeBtn);

  const img = document.createElement("img");
  img.src = person.picture.large;
  img.alt = `${person.name.first} ${person.name.last}`;
  els.modalContent.appendChild(img);

  const h2 = document.createElement("h2");
  h2.textContent = `${person.name.first} ${person.name.last}`;
  els.modalContent.appendChild(h2);

  const metaLine = document.createElement("div");
  metaLine.className = "modal-meta";
  metaLine.textContent = `${person.location.city}, ${person.location.state}, ${person.location.country}`;
  els.modalContent.appendChild(metaLine);

  const dl = document.createElement("dl");
  const fields = [
    ["Email", person.email],
    ["Phone", person.phone],
    ["Age", String(person.dob.age)],
    ["Username", person.login.username],
  ];

  fields.forEach(([label, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    dl.appendChild(dt);
    dl.appendChild(dd);
  });

  els.modalContent.appendChild(dl);

  els.modalOverlay.classList.remove("hidden");
}

function closeModal() {
  els.modalOverlay.classList.add("hidden");
}

// Event delegation
els.fetchBtn.addEventListener("click", fetchPeople);

els.search.addEventListener("input", (e) => {
  state.searchTerm = e.target.value;
  render();
});

// Delegated click handler for status area (retry button) and results (cards)
els.status.addEventListener("click", (e) => {
  if (e.target.id === "retryBtn") {
    fetchPeople();
  }
});

els.results.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) {
    return;
  }
  const person = state.people.find((p) => p.login.uuid === card.dataset.uuid);
  if (person) {
    openModal(person);
  }
});

els.modalOverlay.addEventListener("click", (e) => {
  if (e.target.id === "closeModalBtn" || e.target === els.modalOverlay) {
    closeModal();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
  }
});

// Initial load
fetchPeople();