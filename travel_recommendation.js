const DATA_URL = "travel_recommendation_api.json";

let cachedTravelData = null;

async function fetchTravelData() {
  if (cachedTravelData) {
    return cachedTravelData;
  }
  const response = await fetch(DATA_URL);
  if (!response.ok) {
    throw new Error(`Failed to load travel data: ${response.status}`);
  }
  cachedTravelData = await response.json();
  return cachedTravelData;
}

function getLocalTimeString(timeZone) {
  if (!timeZone) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date());
  } catch {
    return "";
  }
}

function renderRecommendations(items, queryLabel) {
  const container = document.getElementById("resultsContainer");
  if (!container) return;

  container.innerHTML = "";

  if (!items || items.length === 0) {
    container.innerHTML = `
      <div class="results-header">
        No destinations matched "<strong>${queryLabel}</strong>". Try searching for
        <strong>beach</strong>, <strong>temple</strong>, or <strong>country</strong>
        (or Australia, Japan, Brazil).
      </div>
    `;
    return;
  }

  const header = document.createElement("div");
  header.className = "results-header";
  header.innerHTML = `Showing <strong>${items.length}</strong> recommendation(s) for "<strong>${queryLabel}</strong>"`;
  container.appendChild(header);

  items.forEach((place) => {
    const localTime = getLocalTimeString(place.timeZone);
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img src="${place.imageUrl}" alt="${place.name}" loading="eager" />
      <div class="card-body">
        <h3>${place.name}</h3>
        ${localTime ? `<span class="local-time">Local Time: ${localTime}</span>` : ""}
        <p>${place.description}</p>
        <a href="contact.html" class="visit-btn">Plan This Trip</a>
      </div>
    `;
    container.appendChild(card);
  });
}

async function handleSearch(forcedTerm) {
  const input = document.getElementById("searchInput");
  const rawQuery = typeof forcedTerm === "string" ? forcedTerm : (input ? input.value : "");
  const query = rawQuery.trim().toLowerCase();

  if (input && typeof forcedTerm === "string") {
    input.value = forcedTerm;
  }

  if (!query) {
    renderRecommendations([], "");
    return;
  }

  try {
    const data = await fetchTravelData();
    let matches = [];

    if (query.includes("beach")) {
      matches = data.beaches || [];
    } else if (query.includes("temple")) {
      matches = data.temples || [];
    } else if (query.includes("country") || query.includes("countries")) {
      matches = (data.countries || []).flatMap((country) => country.cities || []);
    } else {
      const countryHits = (data.countries || [])
        .filter((c) => c.name.toLowerCase().includes(query))
        .flatMap((c) => c.cities || []);
      const cityHits = (data.countries || [])
        .flatMap((c) => c.cities || [])
        .filter((city) => city.name.toLowerCase().includes(query));
      const templeHits = (data.temples || []).filter((t) =>
        t.name.toLowerCase().includes(query)
      );
      const beachHits = (data.beaches || []).filter((b) =>
        b.name.toLowerCase().includes(query)
      );

      const seen = new Set();
      [...countryHits, ...cityHits, ...templeHits, ...beachHits].forEach((item) => {
        if (!seen.has(item.name)) {
          seen.add(item.name);
          matches.push(item);
        }
      });
    }

    renderRecommendations(matches, rawQuery.trim());
  } catch (error) {
    const container = document.getElementById("resultsContainer");
    if (container) {
      container.innerHTML = `<div class="results-header">Unable to load destination data right now.</div>`;
    }
    console.error(error);
  }
}

function clearResults() {
  const input = document.getElementById("searchInput");
  const container = document.getElementById("resultsContainer");
  if (input) input.value = "";
  if (container) container.innerHTML = "";
}

document.addEventListener("DOMContentLoaded", () => {
  const searchBtn = document.getElementById("btnSearch");
  const clearBtn = document.getElementById("btnClear");
  const searchInput = document.getElementById("searchInput");

  if (searchBtn) {
    searchBtn.addEventListener("click", () => handleSearch());
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", clearResults);
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSearch();
      }
    });
  }

  document.querySelectorAll(".tag-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleSearch(btn.dataset.term || ""));
  });

  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("contactName").value.trim();
      const status = document.getElementById("formStatus");
      if (status) {
        status.textContent = `Thank you, ${name || "traveler"}! Your message has been received and our team will reply by email shortly.`;
      }
      contactForm.reset();
    });
  }
});
