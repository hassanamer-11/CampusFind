/* Rendering */
function updateHeaderAndStats() {
  const user = getSession();
  const items = getItems();
  const claims = getClaims();

  document.getElementById("userLabel").textContent = user ? `${user.name} (${user.role})` : "Guest";
  document.getElementById("btnAuthAction").textContent = user ? "Sign Out" : "Sign In";


  document.getElementById("statTotal").textContent = items.length;
  document.getElementById("statLost").textContent = items.filter((i) => i.type === "Lost" && i.status === "Active").length;
  document.getElementById("statFound").textContent = items.filter((i) => i.type === "Found" && i.status === "Active").length;
  document.getElementById("statPending").textContent = items.filter((i) => i.status === "Claim Pending" || i.status === "Under Verification").length;
  document.getElementById("statClaimed").textContent = items.filter((i) => i.status === "Claimed").length;
}

function getFilteredItems() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const type = document.getElementById("filterType").value;
  const category = document.getElementById("filterCategory").value;
  const location = document.getElementById("filterLocation").value;
  const status = document.getElementById("filterStatus").value;

  return getItems().filter((item) => {
    if (type !== "all" && item.type !== type) return false;
    if (category !== "all" && item.category !== category) return false;
    if (location !== "all" && item.location !== location) return false;
    if (status !== "all" && item.status !== status) return false;
    if (q) {
      const hay = `${item.id} ${item.title} ${item.description} ${item.location} ${item.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderBrowse() {
  const items = getFilteredItems();
  const grid = document.getElementById("itemsGrid");
  const empty = document.getElementById("emptyBrowse");

  if (!items.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  grid.innerHTML = items.map((item) => {
    const typeClass = item.type === "Lost" ? "badge-lost" : "badge-found";
    const sClass = statusBadgeClass(item.status);
    const thumb = item.image
      ? `<img src="${item.image}" alt="${escapeHtml(item.title)}" />`
      : `<span aria-hidden="true">${CATEGORY_ICONS[item.category] || "📦"}</span>`;
    return `
      <article class="item-card">
        <div class="item-thumb">${thumb}</div>
        <div class="item-body">
          <div class="badge-row">
            <span class="badge ${typeClass}">${escapeHtml(item.type)}</span>
            <span class="badge ${sClass}">${escapeHtml(item.status)}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p class="item-meta">${escapeHtml(item.category)} &bull; ${escapeHtml(item.location)} &bull; ${escapeHtml(item.date)}</p>
          <p class="item-desc">${escapeHtml(item.description)}</p>
          <div class="item-footer">
            <span class="item-id">${escapeHtml(item.id)}</span>
            <button class="btn btn-outline btn-sm" data-open-item="${escapeHtml(item.id)}">View Details</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderMyActivity() {
  const user = getSession();
  const signedOut = document.getElementById("myActivitySignedOut");
  const content = document.getElementById("myActivityContent");

  if (!user) {
    signedOut.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }
  signedOut.classList.add("hidden");
  content.classList.remove("hidden");

  const myItems = getItems().filter((i) => i.reporterId === user.id);
  const myClaims = getClaims().filter((c) => c.claimantId === user.id);
  const allItemsById = Object.fromEntries(getItems().map((i) => [i.id, i]));

  const reportsEl = document.getElementById("myReportsList");
  reportsEl.innerHTML = myItems.length
    ? myItems.map((i) => `
        <div class="mini-card">
          <div>
            <h4>${escapeHtml(i.title)}</h4>
            <p>${escapeHtml(i.type)} &bull; ${escapeHtml(i.location)} &bull; ${escapeHtml(i.date)}</p>
          </div>
          <span class="badge ${statusBadgeClass(i.status)}">${escapeHtml(i.status)}</span>
        </div>
      `).join("")
    : `<p class="muted">You have not reported any items yet.</p>`;

  const claimsEl = document.getElementById("myClaimsList");
  claimsEl.innerHTML = myClaims.length
    ? myClaims.map((c) => {
        const it = allItemsById[c.itemId];
        return `
          <div class="mini-card">
            <div>
              <h4>${escapeHtml(it ? it.title : c.itemId)}</h4>
              <p>Proof: ${escapeHtml(c.proof)}</p>
              <p>Submitted: ${escapeHtml(c.createdAt)}</p>
            </div>
            <span class="badge ${statusBadgeClass(c.status === "Pending" ? "Claim Pending" : c.status)}">${escapeHtml(c.status)}</span>
          </div>
        `;
      }).join("")
    : `<p class="muted">You have not submitted any ownership claims yet.</p>`;
}

function renderAll() {
  updateHeaderAndStats();
  renderBrowse();
  renderMyActivity();
}

/* View Switching */
function switchView(viewName) {
  const user = getSession();
  if (viewName === "admin" && (!user || user.role !== "admin")) {
    showToast("Admin access required. Sign in with an Admin account.");
    return;
  }
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(`view-${viewName}`).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });
  renderAll();
}

/* Modal helpers */
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }

let authMode = "login";
function setAuthMode(mode) {
  authMode = mode;
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("registerNameGroup").classList.toggle("hidden", mode !== "register");
  document.getElementById("registerRollGroup").classList.toggle("hidden", mode !== "register");
  document.getElementById("authModalTitle").textContent = mode === "login" ? "Sign In to CampusFind" : "Create Student Account";
  document.getElementById("authSubmitBtn").textContent = mode === "login" ? "Sign In" : "Register Account";
  document.getElementById("authError").classList.add("hidden");
}

function openItemDetail(itemId) {
  const item = getItems().find((i) => i.id === itemId);
  if (!item) return;

  const typeBadge = document.getElementById("detailTypeBadge");
  typeBadge.textContent = item.type;
  typeBadge.className = `badge ${item.type === "Lost" ? "badge-lost" : "badge-found"}`;

  const statusBadge = document.getElementById("detailStatusBadge");
  statusBadge.textContent = item.status;
  statusBadge.className = `badge ${statusBadgeClass(item.status)}`;

  document.getElementById("detailTitle").textContent = item.title;

  const user = getSession();
  const canClaim = item.status === "Active" || item.status === "Claim Pending" || item.status === "Under Verification";
  const imgHtml = item.image ? `<img class="detail-img" src="${item.image}" alt="${escapeHtml(item.title)}" />` : "";

  const historyHtml = (item.history || []).map((h) => `<li><strong>${escapeHtml(h.at)}</strong> — ${escapeHtml(h.action)}</li>`).join("");

  const claimSection = canClaim
    ? `
      <form id="claimForm" data-item-id="${escapeHtml(item.id)}" style="margin-top: 0.75rem;">
        <div class="form-group">
          <label for="claimProof">Submit Ownership Claim / Found Note ${item.clue ? `<span class="muted">(${escapeHtml(item.clue)})</span>` : ""}</label>
          <textarea id="claimProof" rows="2" required placeholder="Provide identifying proof or contact details to help verify ownership..."></textarea>
        </div>
        <div class="form-group">
          <label for="claimContact">Your Contact Number / Email</label>
          <input type="text" id="claimContact" required value="${user ? escapeHtml(user.email) : ""}" placeholder="e.g., 0300-XXXXXXX" />
        </div>
        <button type="submit" class="btn btn-primary">${user ? "Submit Claim Request" : "Sign In to Submit Claim"}</button>
      </form>
    `
    : `<p class="muted"><em>This item is currently <strong>${escapeHtml(item.status)}</strong> and no longer accepting new claims.</em></p>`;

  document.getElementById("detailBody").innerHTML = `
    ${imgHtml}
    <div class="detail-grid">
      <div><strong>Report ID:</strong> ${escapeHtml(item.id)}</div>
      <div><strong>Category:</strong> ${escapeHtml(item.category)}</div>
      <div><strong>Location:</strong> ${escapeHtml(item.location)}</div>
      <div><strong>Date:</strong> ${escapeHtml(item.date)}</div>
      <div><strong>Reported By:</strong> ${escapeHtml(item.reporterName || "Campus User")}</div>
      <div><strong>Contact:</strong> ${escapeHtml(item.contact)}</div>
    </div>
    <p>${escapeHtml(item.description)}</p>
    ${claimSection}
    <div class="history-log">
      <h4>Lifecycle History</h4>
      <ul>${historyHtml}</ul>
    </div>
  `;

  openModal("detailModal");

  const claimForm = document.getElementById("claimForm");
  if (claimForm) {
    claimForm.addEventListener("submit", handleClaimSubmit);
  }
}

function handleClaimSubmit(e) {
  e.preventDefault();
  const user = getSession();
  if (!user) {
    closeModal("detailModal");
    setAuthMode("login");
    openModal("authModal");
    showToast("Please sign in first to submit a claim.");
    return;
  }

  const itemId = e.currentTarget.dataset.itemId;
  const proof = document.getElementById("claimProof").value.trim();
  const contact = document.getElementById("claimContact").value.trim();
  if (!proof || !contact) return;

  const claims = getClaims();
  const newClaim = {
    id: `CL-${Date.now().toString().slice(-4)}`,
    itemId,
    claimantId: user.id,
    claimantName: user.name,
    proof,
    contact,
    status: "Pending",
    createdAt: nowStamp()
  };
  claims.unshift(newClaim);
  saveJSON(STORAGE_KEYS.CLAIMS, claims);

  const items = getItems();
  const item = items.find((i) => i.id === itemId);
  if (item && item.status === "Active") {
    item.status = "Claim Pending";
    item.history = item.history || [];
    item.history.push({ at: nowStamp(), action: `Claim submitted by ${user.name} — status changed to Claim Pending` });
    saveJSON(STORAGE_KEYS.ITEMS, items);
  }

  closeModal("detailModal");
  renderAll();
  showToast("Claim submitted for verification.");
}

/* Event Bindings */
initDB().then(() => {
  document.getElementById("repDate").valueAsDate = new Date();
  renderAll();

  // Navigation tabs
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Filters
  ["searchInput", "filterType", "filterCategory", "filterLocation", "filterStatus"].forEach((id) => {
    document.getElementById(id).addEventListener("input", renderBrowse);
  });

  // Delegated clicks for cards & admin tables
  document.body.addEventListener("click", (e) => {
    const closeTarget = e.target.closest("[data-close]");
    if (closeTarget) { closeModal(closeTarget.dataset.close); return; }

    const openItemBtn = e.target.closest("[data-open-item]");
    if (openItemBtn) { openItemDetail(openItemBtn.dataset.openItem); return; }

    const claimActBtn = e.target.closest("[data-claim-action]");
    if (claimActBtn) { handleClaimAction(claimActBtn.dataset.claimId, claimActBtn.dataset.claimAction); return; }

    const itemActBtn = e.target.closest("[data-item-action]");
    if (itemActBtn) { handleItemAction(itemActBtn.dataset.itemId, itemActBtn.dataset.itemAction); return; }
  });

  // Auth triggers
  document.getElementById("btnAuthAction").addEventListener("click", () => {
    if (getSession()) {
      setSession(null);
      switchView("browse");
      showToast("Signed out successfully.");
    } else {
      setAuthMode("login");
      openModal("authModal");
    }
  });
  document.getElementById("btnActivitySignIn").addEventListener("click", () => {
    setAuthMode("login");
    openModal("authModal");
  });
  document.getElementById("tabLogin").addEventListener("click", () => setAuthMode("login"));
  document.getElementById("tabRegister").addEventListener("click", () => setAuthMode("register"));

  document.getElementById("btnDemoStudent").addEventListener("click", () => {
    const user = getUsers().find((u) => u.email === "javeria@nutech.edu.pk");
    if (user) { setSession(user); closeModal("authModal"); renderAll(); showToast(`Signed in as ${user.name}.`); }
  });

  document.getElementById("authForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const errEl = document.getElementById("authError");
    const email = document.getElementById("authEmail").value.trim().toLowerCase();
    const password = document.getElementById("authPassword").value;
    const users = getUsers();

    if (!isStudentEmail(email)) {
      errEl.textContent = "Use your student email, like studentid@nutech.edu.pk. Admins use the admin portal.";
      errEl.classList.remove("hidden");
      return;
    }

    if (authMode === "login") {
      const match = users.find((u) => u.email.toLowerCase() === email && u.password === password);
      if (!match) {
        errEl.textContent = "Invalid email or password. Try the demo buttons below.";
        errEl.classList.remove("hidden");
        return;
      }
      setSession(match);
      closeModal("authModal");
      renderAll();
      showToast(`Welcome back, ${match.name}!`);
    } else {
      const name = document.getElementById("authName").value.trim();
      const roll = document.getElementById("authRoll").value.trim();
      if (!name || !roll || password.length < 6) {
        errEl.textContent = "Fill all fields. Password must be at least 6 characters.";
        errEl.classList.remove("hidden");
        return;
      }
      if (users.some((u) => u.email.toLowerCase() === email)) {
        errEl.textContent = "An account with this email already exists.";
        errEl.classList.remove("hidden");
        return;
      }
      const newUser = {
        id: `U-${Date.now().toString().slice(-4)}`,
        name,
        roll,
        email,
        password,
        role: "student"
      };
      users.push(newUser);
      saveJSON(STORAGE_KEYS.USERS, users);
      setSession(newUser);
      closeModal("authModal");
      renderAll();
      showToast("Account created and signed in!");
    }
  });

  // Report Modal
  document.getElementById("btnOpenReport").addEventListener("click", () => {
    if (!getSession()) {
      setAuthMode("login");
      openModal("authModal");
      showToast("Sign in to report a lost or found item.");
      return;
    }
    document.getElementById("reportError").classList.add("hidden");
    openModal("reportModal");
  });

  document.getElementById("reportForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const user = getSession();
    if (!user) return;

    const title = document.getElementById("repTitle").value.trim();
    const type = document.getElementById("repType").value;
    const category = document.getElementById("repCategory").value;
    const location = document.getElementById("repLocation").value;
    const date = document.getElementById("repDate").value;
    const description = document.getElementById("repDescription").value.trim();
    const contact = document.getElementById("repContact").value.trim();
    const clue = document.getElementById("repClue").value.trim();
    const fileInput = document.getElementById("repImage");

    if (!title || !description || !contact || !date) {
      const err = document.getElementById("reportError");
      err.textContent = "Please complete all required fields.";
      err.classList.remove("hidden");
      return;
    }

    const saveItem = (imageData) => {
      const items = getItems();
      const newId = `LF-${Math.floor(1000 + Math.random() * 9000)}`;
      items.unshift({
        id: newId,
        title,
        type,
        category,
        location,
        date,
        description,
        contact,
        clue,
        status: "Active",
        reporterId: user.id,
        reporterName: user.name,
        image: imageData || "",
        history: [{ at: nowStamp(), action: `Reported by ${user.name} and published as Active` }]
      });
      saveJSON(STORAGE_KEYS.ITEMS, items);
      e.target.reset();
      document.getElementById("repDate").valueAsDate = new Date();
      closeModal("reportModal");
      switchView("browse");
      showToast(`Report ${newId} published successfully!`);
    };

    const file = fileInput.files && fileInput.files[0];
    if (file) {
      shrink(file).then(saveItem).catch(() => showToast("That file isn't a readable image."));
    } else {
      saveItem("");
    }
  });

});

document.querySelectorAll("[data-report]").forEach(b=>b.onclick=()=>{document.getElementById("repType").value=b.dataset.report;document.getElementById("btnOpenReport").click();});
repImage.onchange=()=>{const f=repImage.files[0];preview.classList.toggle("hidden",!f);if(f)preview.src=URL.createObjectURL(f);};
reportForm.addEventListener("reset",()=>preview.classList.add("hidden"));
