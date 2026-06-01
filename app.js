const STORAGE_KEY = "tinyInvoiceStudio:v1";

const today = new Date();
const plusDays = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const createId = () =>
  crypto.randomUUID?.() || `invoice-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const blankInvoice = () => ({
  id: createId(),
  invoiceNumber: `TIS-${today.getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
  currency: "USD",
  issueDate: today.toISOString().slice(0, 10),
  dueDate: plusDays(14),
  sender: "Your Name\nhello@example.com\n123 Studio Lane",
  client: "Client Name\nclient@example.com\n456 Client Street",
  taxRate: 0,
  discount: 0,
  notes: "Thank you for your business. Payment is due by the date listed above.",
  items: [{ id: createId(), description: "Design and development", quantity: 1, rate: 750 }],
  updatedAt: new Date().toISOString(),
});

let state = loadState();
let activeInvoice = state.invoices[state.activeId] || Object.values(state.invoices)[0] || blankInvoice();
state.invoices[activeInvoice.id] = activeInvoice;
state.activeId = activeInvoice.id;

const form = document.querySelector("#invoice-form");
const itemsList = document.querySelector("#items-list");
const preview = document.querySelector("#invoice-preview");
const draftsList = document.querySelector("#drafts-list");
const saveState = document.querySelector("#save-state");
const importInput = document.querySelector("#import-file");

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.invoices && saved.activeId) return saved;
  } catch (error) {
    console.warn("Could not load saved invoices", error);
  }
  const invoice = blankInvoice();
  return { activeId: invoice.id, invoices: { [invoice.id]: invoice } };
}

function persist(message = "Auto-saved locally") {
  activeInvoice.updatedAt = new Date().toISOString();
  state.invoices[activeInvoice.id] = activeInvoice;
  state.activeId = activeInvoice.id;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  saveState.textContent = message;
  window.setTimeout(() => {
    saveState.textContent = "Auto-saved locally";
  }, 1600);
}

function money(value) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: activeInvoice.currency || "USD",
  }).format(Number.isFinite(value) ? value : 0);
}

function numberValue(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function totals() {
  const subtotal = activeInvoice.items.reduce(
    (sum, item) => sum + numberValue(item.quantity) * numberValue(item.rate),
    0,
  );
  const discount = Math.min(numberValue(activeInvoice.discount), subtotal);
  const taxable = Math.max(subtotal - discount, 0);
  const tax = taxable * (numberValue(activeInvoice.taxRate) / 100);
  return { subtotal, discount, tax, total: taxable + tax };
}

function hydrateForm() {
  for (const element of form.elements) {
    if (!element.name || element.name === "items") continue;
    element.value = activeInvoice[element.name] ?? "";
  }
  renderItems();
  renderPreview();
  renderDrafts();
}

function renderItems() {
  itemsList.innerHTML = "";
  activeInvoice.items.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "item-row";
    row.dataset.itemId = item.id;
    row.innerHTML = `
      <input aria-label="Description ${index + 1}" data-field="description" value="${escapeHtml(item.description)}" />
      <input aria-label="Quantity ${index + 1}" data-field="quantity" type="number" min="0" step="0.01" value="${item.quantity}" />
      <input aria-label="Rate ${index + 1}" data-field="rate" type="number" min="0" step="0.01" value="${item.rate}" />
      <output>${money(numberValue(item.quantity) * numberValue(item.rate))}</output>
      <button class="icon-button" type="button" data-action="remove-item" title="Remove item">
        <i data-lucide="x" aria-hidden="true"></i>
        <span class="sr-only">Remove item</span>
      </button>
    `;
    itemsList.append(row);
  });
  refreshIcons();
}

function renderPreview() {
  const summary = totals();
  const rows = activeInvoice.items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.description || "Untitled item")}</td>
        <td>${numberValue(item.quantity)}</td>
        <td>${money(numberValue(item.rate))}</td>
        <td>${money(numberValue(item.quantity) * numberValue(item.rate))}</td>
      </tr>
    `,
    )
    .join("");

  preview.innerHTML = `
    <div class="invoice-top">
      <div>
        <h2 class="invoice-title">Invoice</h2>
      </div>
      <div class="invoice-meta">
        <div><span>Invoice</span><strong>${escapeHtml(activeInvoice.invoiceNumber)}</strong></div>
        <div><span>Issued</span><strong>${escapeHtml(activeInvoice.issueDate)}</strong></div>
        <div><span>Due</span><strong>${escapeHtml(activeInvoice.dueDate)}</strong></div>
      </div>
    </div>

    <div class="invoice-addresses">
      <section>
        <h3>From</h3>
        <p>${escapeHtml(activeInvoice.sender)}</p>
      </section>
      <section>
        <h3>Bill To</h3>
        <p>${escapeHtml(activeInvoice.client)}</p>
      </section>
    </div>

    <table class="preview-table">
      <thead>
        <tr>
          <th scope="col">Description</th>
          <th scope="col">Qty</th>
          <th scope="col">Rate</th>
          <th scope="col">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div><span>Subtotal</span><strong>${money(summary.subtotal)}</strong></div>
      <div><span>Discount</span><strong>${money(summary.discount)}</strong></div>
      <div><span>Tax (${numberValue(activeInvoice.taxRate)}%)</span><strong>${money(summary.tax)}</strong></div>
      <div class="grand-total"><span>Total</span><strong>${money(summary.total)}</strong></div>
    </div>

    <section class="invoice-notes">
      <h3>Notes</h3>
      <p>${escapeHtml(activeInvoice.notes)}</p>
    </section>
  `;
}

function renderDrafts() {
  const invoices = Object.values(state.invoices).sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  );
  draftsList.innerHTML = invoices
    .map((invoice) => {
      const isActive = invoice.id === activeInvoice.id ? "Current" : "Open";
      return `
        <button class="draft-card" type="button" data-draft-id="${invoice.id}">
          <span>
            <strong>${escapeHtml(invoice.invoiceNumber || "Untitled invoice")}</strong>
            <span>${escapeHtml((invoice.client || "No client").split("\n")[0])}</span>
          </span>
          <span>${isActive}</span>
        </button>
      `;
    })
    .join("");
}

function updateFromForm(event) {
  const target = event.target;
  if (!target.name) return;
  activeInvoice[target.name] = target.type === "number" ? numberValue(target.value) : target.value;
  persist();
  renderPreview();
  renderDrafts();
}

function updateItem(event) {
  const target = event.target;
  const row = target.closest(".item-row");
  if (!row || !target.dataset.field) return;
  const item = activeInvoice.items.find((entry) => entry.id === row.dataset.itemId);
  if (!item) return;
  item[target.dataset.field] =
    target.dataset.field === "description" ? target.value : numberValue(target.value);
  persist();
  row.querySelector("output").textContent = money(numberValue(item.quantity) * numberValue(item.rate));
  renderPreview();
}

function addItem() {
  activeInvoice.items.push({ id: createId(), description: "", quantity: 1, rate: 0 });
  persist("Item added");
  renderItems();
  renderPreview();
}

function removeItem(row) {
  if (activeInvoice.items.length === 1) return;
  activeInvoice.items = activeInvoice.items.filter((item) => item.id !== row.dataset.itemId);
  persist("Item removed");
  renderItems();
  renderPreview();
}

function newInvoice() {
  activeInvoice = blankInvoice();
  state.invoices[activeInvoice.id] = activeInvoice;
  persist("New invoice created");
  hydrateForm();
}

function exportInvoice() {
  const blob = new Blob([JSON.stringify(activeInvoice, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${activeInvoice.invoiceNumber || "invoice"}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function importInvoice(file) {
  if (!file) return;
  const data = JSON.parse(await file.text());
  activeInvoice = { ...blankInvoice(), ...data, id: data.id || createId() };
  state.invoices[activeInvoice.id] = activeInvoice;
  persist("Invoice imported");
  hydrateForm();
  importInput.value = "";
}

function clearDrafts() {
  state = { activeId: activeInvoice.id, invoices: { [activeInvoice.id]: activeInvoice } };
  persist("Drafts cleared");
  renderDrafts();
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

form.addEventListener("input", updateFromForm);
itemsList.addEventListener("input", updateItem);
itemsList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='remove-item']");
  if (button) removeItem(button.closest(".item-row"));
});

document.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "add-item") addItem();
  if (action === "new") newInvoice();
  if (action === "save") persist("Draft saved");
  if (action === "export") exportInvoice();
  if (action === "print") window.print();
  if (action === "clear-drafts") clearDrafts();
});

draftsList.addEventListener("click", (event) => {
  const draftId = event.target.closest("[data-draft-id]")?.dataset.draftId;
  if (!draftId) return;
  activeInvoice = state.invoices[draftId];
  state.activeId = draftId;
  persist("Draft opened");
  hydrateForm();
});

importInput.addEventListener("change", (event) => {
  importInvoice(event.target.files[0]).catch(() => {
    saveState.textContent = "Import failed";
  });
});

hydrateForm();
persist();
refreshIcons();
