async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

function setRefreshStatus(message, isError = false) {
  const status = document.getElementById("refreshStatus");
  status.textContent = message;
  status.className = isError ? "status-banner status-warning" : "status-banner";
}

function setRefreshBusy(isBusy) {
  const button = document.getElementById("refreshButton");
  button.disabled = isBusy;
  button.textContent = isBusy ? "Refreshing..." : "Refresh State";
}

function renderSummary(summary) {
  const summaryGrid = document.getElementById("summaryGrid");
  const cards = [
    {
      label: "Next Car",
      value: summary.nextCarLabel,
      copy: `Queue depth ${summary.queueDepth}`,
    },
    {
      label: "Assigned Workers",
      value: String(summary.assignedWorkers),
      copy: `${summary.availableWorkers} still available`,
    },
    {
      label: "Price Multiplier",
      value: `${summary.priceMultiplier.toFixed(2)}x`,
      copy: summary.rushMode ? "Rush mode enabled" : "Standard pricing",
    },
    {
      label: "Troubleshoot",
      value: summary.nextCarId ?? "Idle",
      copy: "Live orchestration snapshot",
    },
  ];

  summaryGrid.innerHTML = cards
    .map(
      (card) => `
        <article class="metric-card">
          <div class="metric-label">${card.label}</div>
          <div class="metric-value">${card.value}</div>
          <div class="card-copy">${card.copy}</div>
        </article>
      `
    )
    .join("");
}

function renderQueue(queue, pricing) {
  const queuePanel = document.getElementById("queuePanel");
  queuePanel.innerHTML = pricing.pricedCars
    .map(
      (car) => `
        <article class="list-card">
          <h3>${car.customerName} - ${car.vehicleType}</h3>
          <p class="muted">${car.serviceLevel} wash - priority ${car.priorityScore.toFixed(1)} - $${car.adjustedPrice}</p>
          <div class="pill-row">
            ${car.priorityReasons.map((reason) => `<span class="pill">${reason}</span>`).join("")}
          </div>
        </article>
      `
    )
    .join("");
}

function renderStaffing(staffing) {
  const staffPanel = document.getElementById("staffPanel");
  const assignments = staffing.assignments.map(
    (assignment) => `
      <article class="list-card">
        <h3>${assignment.customerName}</h3>
        <p class="muted">${assignment.serviceLevel} service</p>
        <div class="pill-row">
          ${assignment.employees.map((employee) => `<span class="pill">${employee.name} - ${employee.role}</span>`).join("")}
        </div>
      </article>
    `
  );

  const gaps = staffing.unassignedCars.map(
    (item) => `
      <article class="list-card">
        <h3 class="status-warning">${item.carId}</h3>
        <p class="muted">${item.reason}</p>
      </article>
    `
  );

  staffPanel.innerHTML =
    [...assignments, ...gaps].join("") ||
    '<article class="list-card"><p class="muted">No staffing decisions yet.</p></article>';
}

function renderPricing(pricing) {
  const pricingPanel = document.getElementById("pricingPanel");
  pricingPanel.innerHTML = `
    <article class="list-card">
      <h3 class="${pricing.rushMode ? "status-warning" : "status-success"}">
        ${pricing.rushMode ? "Rush pricing active" : "Standard pricing"}
      </h3>
      <p class="muted">${pricing.reasoning}</p>
      <div class="pill-row">
        <span class="pill">Multiplier ${pricing.multiplier.toFixed(2)}x</span>
        <span class="pill">Cars tracked ${pricing.pricedCars.length}</span>
      </div>
    </article>
  `;
}

function renderLogs(state) {
  const logPanel = document.getElementById("logPanel");
  const logs = [
    ...state.logs,
    `Next car selected: ${state.summary.nextCarLabel}.`,
    `Generated at ${new Date(state.generatedAt).toLocaleString()}.`,
  ];

  logPanel.innerHTML = logs
    .map(
      (entry) => `
        <article class="list-card">
          <p>${entry}</p>
        </article>
      `
    )
    .join("");
}

async function refreshState() {
  setRefreshBusy(true);
  setRefreshStatus("Refreshing from server...");

  try {
    const state = await fetchJson(`/api/state?t=${Date.now()}`, {
      cache: "no-store",
    });
    document.getElementById("rushToggle").checked = Boolean(state.controls.forceRush);
    renderSummary(state.summary);
    renderQueue(state.queue, state.pricing);
    renderStaffing(state.staffing);
    renderPricing(state.pricing);
    renderLogs(state);
    setRefreshStatus(`Last refreshed at ${new Date(state.generatedAt).toLocaleTimeString()}.`);
  } catch (error) {
    setRefreshStatus(`Refresh failed: ${error.message}`, true);
    throw error;
  } finally {
    setRefreshBusy(false);
  }
}

async function updateControls() {
  const forceRush = document.getElementById("rushToggle").checked;
  setRefreshStatus("Applying control change...");

  try {
    const state = await fetchJson("/api/controls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ forceRush }),
    });

    renderSummary(state.summary);
    renderQueue(state.queue, state.pricing);
    renderStaffing(state.staffing);
    renderPricing(state.pricing);
    renderLogs(state);
    setRefreshStatus(`Controls applied at ${new Date(state.generatedAt).toLocaleTimeString()}.`);
  } catch (error) {
    setRefreshStatus(`Control update failed: ${error.message}`, true);
    throw error;
  }
}

document.getElementById("refreshButton").addEventListener("click", refreshState);
document.getElementById("rushToggle").addEventListener("change", updateControls);

refreshState().catch((error) => {
  document.body.innerHTML = `<main class="app-shell"><article class="panel"><h2>Load error</h2><p>${error.message}</p></article></main>`;
});
