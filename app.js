const STORAGE_KEY = "kucc-library-books-v1";
const HISTORY_KEY = "kucc-library-loans-v1";
const todayIso = () => new Date().toISOString().slice(0, 10);

const state = {
  books: loadBooks(),
  history: loadHistory(),
  search: "",
  location: "",
  status: "",
  sort: "id",
};

const els = {
  totalBooks: document.querySelector("#totalBooks"),
  totalCopies: document.querySelector("#totalCopies"),
  borrowedBooks: document.querySelector("#borrowedBooks"),
  overdueBooks: document.querySelector("#overdueBooks"),
  searchInput: document.querySelector("#searchInput"),
  locationFilter: document.querySelector("#locationFilter"),
  statusFilter: document.querySelector("#statusFilter"),
  sortSelect: document.querySelector("#sortSelect"),
  booksTable: document.querySelector("#booksTable"),
  emptyState: document.querySelector("#emptyState"),
  addBookBtn: document.querySelector("#addBookBtn"),
  exportCsvBtn: document.querySelector("#exportCsvBtn"),
  exportHistoryBtn: document.querySelector("#exportHistoryBtn"),
  bookDialog: document.querySelector("#bookDialog"),
  bookForm: document.querySelector("#bookForm"),
  dialogTitle: document.querySelector("#dialogTitle"),
  bookId: document.querySelector("#bookId"),
  titleInput: document.querySelector("#titleInput"),
  volumeInput: document.querySelector("#volumeInput"),
  authorInput: document.querySelector("#authorInput"),
  publisherInput: document.querySelector("#publisherInput"),
  copiesInput: document.querySelector("#copiesInput"),
  locationInput: document.querySelector("#locationInput"),
  statusInput: document.querySelector("#statusInput"),
  notesInput: document.querySelector("#notesInput"),
  saveBookBtn: document.querySelector("#saveBookBtn"),
  borrowDialog: document.querySelector("#borrowDialog"),
  borrowBookId: document.querySelector("#borrowBookId"),
  borrowBookTitle: document.querySelector("#borrowBookTitle"),
  borrowerInput: document.querySelector("#borrowerInput"),
  borrowerContactInput: document.querySelector("#borrowerContactInput"),
  borrowerGroupInput: document.querySelector("#borrowerGroupInput"),
  borrowedAtInput: document.querySelector("#borrowedAtInput"),
  dueAtInput: document.querySelector("#dueAtInput"),
  confirmBorrowBtn: document.querySelector("#confirmBorrowBtn"),
};

function loadBooks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return window.KUCC_LIBRARY_DATA.books;
}

function loadHistory() {
  const saved = localStorage.getItem(HISTORY_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.books));
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
}

function isOverdue(book) {
  return book.status === "borrowed" && book.dueAt && book.dueAt < todayIso();
}

function statusLabel(status) {
  return {
    available: "可借",
    borrowed: "已借出",
    unavailable: "不可外借",
  }[status] || status;
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function filteredBooks() {
  const query = normalize(state.search);
  return state.books
    .filter((book) => {
      const haystack = [book.id, book.title, book.volume, book.author, book.publisher, book.location]
        .map(normalize)
        .join(" ");
      return !query || haystack.includes(query);
    })
    .filter((book) => !state.location || book.location === state.location)
    .filter((book) => !state.status || book.status === state.status)
    .sort((a, b) => normalize(a[state.sort]).localeCompare(normalize(b[state.sort]), "zh-Hans-CN"));
}

function renderSummary() {
  els.totalBooks.textContent = state.books.length;
  els.totalCopies.textContent = state.books.reduce((sum, book) => sum + Number(book.copies || 0), 0);
  els.borrowedBooks.textContent = state.books.filter((book) => book.status === "borrowed").length;
  els.overdueBooks.textContent = state.books.filter(isOverdue).length;
}

function renderLocationOptions() {
  const current = els.locationFilter.value;
  const locations = [...new Set(state.books.map((book) => book.location).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "zh-Hans-CN", { numeric: true }),
  );
  els.locationFilter.innerHTML = '<option value="">全部位置</option>';
  for (const location of locations) {
    const option = document.createElement("option");
    option.value = location;
    option.textContent = location;
    els.locationFilter.append(option);
  }
  els.locationFilter.value = locations.includes(current) ? current : "";
  state.location = els.locationFilter.value;
}

function renderTable() {
  const books = filteredBooks();
  els.booksTable.innerHTML = "";
  els.emptyState.hidden = books.length > 0;

  for (const book of books) {
    const tr = document.createElement("tr");
    const borrower = book.status === "borrowed" ? `${book.borrower || "未填写"}${book.dueAt ? ` / ${book.dueAt}` : ""}` : "";
    tr.innerHTML = `
      <td>${escapeHtml(book.id)}</td>
      <td class="book-title">${escapeHtml(book.title)}${book.volume ? `<span class="book-volume">${escapeHtml(book.volume)}</span>` : ""}</td>
      <td>${escapeHtml(book.author) || '<span class="muted">未填写</span>'}</td>
      <td>${escapeHtml(book.publisher)}</td>
      <td>${Number(book.copies || 1)}</td>
      <td>${escapeHtml(book.location) || '<span class="muted">未定</span>'}</td>
      <td><span class="status ${book.status}">${isOverdue(book) ? "逾期" : statusLabel(book.status)}</span></td>
      <td>${escapeHtml(borrower) || '<span class="muted">-</span>'}</td>
      <td><div class="row-actions">${actionButtons(book)}</div></td>
    `;
    els.booksTable.append(tr);
  }
}

function actionButtons(book) {
  const borrowAction =
    book.status === "borrowed"
      ? `<button class="secondary" data-action="return" data-id="${book.id}" type="button">归还</button>`
      : `<button class="secondary" data-action="borrow" data-id="${book.id}" type="button">借出</button>`;
  return `
    ${borrowAction}
    <button class="secondary" data-action="edit" data-id="${book.id}" type="button">编辑</button>
    <button class="secondary" data-action="toggle" data-id="${book.id}" type="button">${book.status === "unavailable" ? "设为可借" : "不可外借"}</button>
  `;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function render() {
  renderSummary();
  renderLocationOptions();
  renderTable();
}

function openBookDialog(book = null) {
  els.dialogTitle.textContent = book ? "编辑图书" : "新增图书";
  els.bookId.value = book?.id || "";
  els.titleInput.value = book?.title || "";
  els.volumeInput.value = book?.volume || "";
  els.authorInput.value = book?.author || "";
  els.publisherInput.value = book?.publisher || "";
  els.copiesInput.value = book?.copies || 1;
  els.locationInput.value = book?.location || "";
  els.statusInput.value = book?.status || "available";
  els.notesInput.value = book?.notes || "";
  els.bookDialog.showModal();
  els.titleInput.focus();
}

function saveBookFromDialog() {
  if (!els.bookForm.reportValidity()) {
    return;
  }
  const id = els.bookId.value || nextId();
  const existing = state.books.find((book) => book.id === id);
  const nextBook = {
    ...(existing || {}),
    id,
    title: els.titleInput.value.trim(),
    volume: els.volumeInput.value.trim(),
    author: els.authorInput.value.trim(),
    publisher: els.publisherInput.value.trim(),
    copies: Number(els.copiesInput.value || 1),
    location: els.locationInput.value.trim(),
    status: els.statusInput.value,
    notes: els.notesInput.value.trim(),
    borrower: existing?.borrower || "",
    borrowerContact: existing?.borrowerContact || "",
    borrowerGroup: existing?.borrowerGroup || "",
    borrowedAt: existing?.borrowedAt || "",
    dueAt: existing?.dueAt || "",
  };

  if (nextBook.status !== "borrowed") {
    nextBook.borrower = "";
    nextBook.borrowerContact = "";
    nextBook.borrowerGroup = "";
    nextBook.borrowedAt = "";
    nextBook.dueAt = "";
  }

  if (existing) {
    state.books = state.books.map((book) => (book.id === id ? nextBook : book));
  } else {
    state.books.push(nextBook);
  }
  saveBooks();
  els.bookDialog.close();
  render();
}

function nextId() {
  const max = state.books.reduce((highest, book) => {
    const match = String(book.id).match(/KUCC-(\d+)/);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `KUCC-${String(max + 1).padStart(4, "0")}`;
}

function openBorrowDialog(book) {
  els.borrowBookId.value = book.id;
  els.borrowBookTitle.textContent = `${book.id} / ${book.title}${book.volume ? ` - ${book.volume}` : ""}`;
  els.borrowerInput.value = book.borrower || "";
  els.borrowerContactInput.value = book.borrowerContact || "";
  els.borrowerGroupInput.value = book.borrowerGroup || "";
  els.borrowedAtInput.value = book.borrowedAt || todayIso();
  const due = new Date();
  due.setDate(due.getDate() + 30);
  els.dueAtInput.value = book.dueAt || due.toISOString().slice(0, 10);
  els.borrowDialog.showModal();
  els.borrowerInput.focus();
}

function confirmBorrow() {
  if (!els.borrowerInput.reportValidity() || !els.borrowedAtInput.reportValidity() || !els.dueAtInput.reportValidity()) {
    return;
  }
  const id = els.borrowBookId.value;
  const loan = {
    id: `LOAN-${Date.now()}`,
    bookId: id,
    bookTitle: state.books.find((book) => book.id === id)?.title || "",
    bookVolume: state.books.find((book) => book.id === id)?.volume || "",
    borrower: els.borrowerInput.value.trim(),
    borrowerContact: els.borrowerContactInput.value.trim(),
    borrowerGroup: els.borrowerGroupInput.value.trim(),
    borrowedAt: els.borrowedAtInput.value,
    dueAt: els.dueAtInput.value,
    returnedAt: "",
    status: "borrowed",
  };
  state.books = state.books.map((book) =>
    book.id === id
      ? {
          ...book,
          status: "borrowed",
          borrower: loan.borrower,
          borrowerContact: loan.borrowerContact,
          borrowerGroup: loan.borrowerGroup,
          borrowedAt: loan.borrowedAt,
          dueAt: loan.dueAt,
        }
      : book,
  );
  state.history.push(loan);
  saveBooks();
  saveHistory();
  els.borrowDialog.close();
  render();
}

function returnBook(id) {
  state.books = state.books.map((book) =>
    book.id === id
      ? {
          ...book,
          status: "available",
          borrower: "",
          borrowerContact: "",
          borrowerGroup: "",
          borrowedAt: "",
          dueAt: "",
        }
      : book,
  );
  const openLoan = [...state.history].reverse().find((loan) => loan.bookId === id && loan.status === "borrowed");
  if (openLoan) {
    openLoan.status = "returned";
    openLoan.returnedAt = todayIso();
  }
  saveBooks();
  saveHistory();
  render();
}

function toggleAvailability(id) {
  state.books = state.books.map((book) => {
    if (book.id !== id) return book;
    if (book.status === "unavailable") return { ...book, status: "available" };
    return { ...book, status: "unavailable", borrower: "", borrowerContact: "", borrowerGroup: "", borrowedAt: "", dueAt: "" };
  });
  saveBooks();
  render();
}

function downloadCsv(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell || "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportCsv() {
  const headers = [
    "编号",
    "书名",
    "卷",
    "作者",
    "出版社",
    "保有数",
    "位置",
    "状态",
    "借阅人",
    "联系方式",
    "团契/小组",
    "借出日期",
    "应还日期",
    "备注",
  ];
  const rows = state.books.map((book) => [
    book.id,
    book.title,
    book.volume,
    book.author,
    book.publisher,
    book.copies,
    book.location,
    statusLabel(book.status),
    book.borrower,
    book.borrowerContact,
    book.borrowerGroup,
    book.borrowedAt,
    book.dueAt,
    book.notes,
  ]);
  downloadCsv(`kucc-library-${todayIso()}.csv`, headers, rows);
}

function exportHistoryCsv() {
  const headers = [
    "借阅编号",
    "图书编号",
    "书名",
    "卷",
    "借阅人",
    "联系方式",
    "团契/小组",
    "借出日期",
    "应还日期",
    "归还日期",
    "状态",
  ];
  const rows = state.history.map((loan) => [
    loan.id,
    loan.bookId,
    loan.bookTitle,
    loan.bookVolume,
    loan.borrower,
    loan.borrowerContact,
    loan.borrowerGroup,
    loan.borrowedAt,
    loan.dueAt,
    loan.returnedAt,
    loan.status === "returned" ? "已归还" : "借阅中",
  ]);
  downloadCsv(`kucc-loan-history-${todayIso()}.csv`, headers, rows);
}

els.searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderTable();
});

els.locationFilter.addEventListener("change", (event) => {
  state.location = event.target.value;
  renderTable();
});

els.statusFilter.addEventListener("change", (event) => {
  state.status = event.target.value;
  renderTable();
});

els.sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderTable();
});

els.addBookBtn.addEventListener("click", () => openBookDialog());
els.saveBookBtn.addEventListener("click", saveBookFromDialog);
els.confirmBorrowBtn.addEventListener("click", confirmBorrow);
els.exportCsvBtn.addEventListener("click", exportCsv);
els.exportHistoryBtn.addEventListener("click", exportHistoryCsv);

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-close-dialog]");
  if (!button) return;
  document.querySelector(`#${button.dataset.closeDialog}`)?.close();
});

els.booksTable.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const book = state.books.find((item) => item.id === button.dataset.id);
  if (!book) return;

  if (button.dataset.action === "borrow") openBorrowDialog(book);
  if (button.dataset.action === "return") returnBook(book.id);
  if (button.dataset.action === "edit") openBookDialog(book);
  if (button.dataset.action === "toggle") toggleAvailability(book.id);
});

render();
