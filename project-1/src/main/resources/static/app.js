const state = {
    mode: "login",
    token: localStorage.getItem("stockwise_token") || "",
    email: localStorage.getItem("stockwise_email") || "",
    products: [],
    lowStock: [],
    categories: [],
    suppliers: []
};

const el = (id) => document.getElementById(id);

function showMessage(targetId, text, type) {
    const box = el(targetId);
    box.textContent = text;
    box.className = `message ${type}`;
}

function clearMessage(targetId) {
    const box = el(targetId);
    box.textContent = "";
    box.className = "message hidden";
}

function setAuthMode(mode) {
    state.mode = mode;
    el("tab-login").classList.toggle("active", mode === "login");
    el("tab-register").classList.toggle("active", mode === "register");
    el("auth-submit-btn").textContent = mode === "login" ? "Login" : "Create Account";
    clearMessage("auth-message");
}

function setLoggedIn(token, email) {
    state.token = token;
    state.email = email;
    localStorage.setItem("stockwise_token", token);
    localStorage.setItem("stockwise_email", email);
    renderView();
}

function logout(reason) {
    state.token = "";
    state.email = "";
    localStorage.removeItem("stockwise_token");
    localStorage.removeItem("stockwise_email");
    renderView();
    if (reason) {
        showMessage("auth-message", reason, "error");
    }
}

async function apiRequest(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    if (state.token) {
        headers["Authorization"] = `Bearer ${state.token}`;
    }

    const response = await fetch(path, { ...options, headers });
    const text = await response.text();

    if (response.status === 401 || response.status === 403) {
        if (!path.startsWith("/sec/")) {
            logout("Session expired or unauthorized. Please log in again.");
            throw new Error("Unauthorized");
        }
    }

    let data = text;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        // Keep plain text response as-is
    }

    if (!response.ok) {
        const message = typeof data === "string" && data ? data : `Request failed (${response.status})`;
        throw new Error(message);
    }

    return data;
}

function renderView() {
    const authenticated = Boolean(state.token);
    el("auth-view").classList.toggle("hidden", authenticated);
    el("app-view").classList.toggle("hidden", !authenticated);

    if (authenticated) {
        el("user-email").textContent = state.email;
        clearMessage("app-message");
        loadAllData();
    }
}

async function loadAllData() {
    try {
        const [products, lowStock, categories, suppliers] = await Promise.all([
            apiRequest("/products"),
            apiRequest("/products/low-stock"),
            apiRequest("/categories"),
            apiRequest("/suppliers")
        ]);

        state.products = products || [];
        state.lowStock = lowStock || [];
        state.categories = categories || [];
        state.suppliers = suppliers || [];

        renderStats();
        renderDatalists();
        renderProducts();
        renderLowStock();
        renderCategories();
        renderSuppliers();
    } catch (err) {
        if (err.message !== "Unauthorized") {
            showMessage("app-message", err.message, "error");
        }
    }
}

function renderStats() {
    el("stat-products").textContent = state.products.length;
    el("stat-low-stock").textContent = state.lowStock.length;
    el("stat-categories").textContent = state.categories.length;
    el("stat-suppliers").textContent = state.suppliers.length;
}

function renderDatalists() {
    const catList = el("category-options");
    catList.replaceChildren();
    state.categories.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.name || "";
        catList.appendChild(opt);
    });

    const supList = el("supplier-options");
    supList.replaceChildren();
    state.suppliers.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.name || "";
        supList.appendChild(opt);
    });
}

function createCell(text) {
    const td = document.createElement("td");
    td.textContent = text ?? "";
    return td;
}

function createEmptyRow(colspan, text) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = colspan;
    td.textContent = text;
    td.style.color = "#6b7280";
    tr.appendChild(td);
    return tr;
}

function createActionButtons(onEdit, onDelete) {
    const td = document.createElement("td");
    td.className = "actions-cell";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", onEdit);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger btn-sm";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", onDelete);

    td.append(editBtn, deleteBtn);
    return td;
}

function renderProducts() {
    const tbody = el("products-tbody");
    tbody.replaceChildren();

    if (state.products.length === 0) {
        tbody.appendChild(createEmptyRow(9, "No products found. Add one above."));
        return;
    }

    state.products.forEach((p) => {
        const tr = document.createElement("tr");
        const isLow = (p.quantity ?? 0) <= (p.reorderLevel ?? 0);

        const statusTd = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `badge ${isLow ? "badge-low" : "badge-ok"}`;
        badge.textContent = isLow ? "Low Stock" : "In Stock";
        statusTd.appendChild(badge);

        const priceText = p.unitPrice != null ? `$${Number(p.unitPrice).toFixed(2)}` : "$0.00";

        tr.append(
            createCell(p.id),
            createCell(p.name),
            createCell(p.categoryName || "-"),
            createCell(p.supplierName || "-"),
            createCell(p.quantity),
            createCell(p.reorderLevel),
            createCell(priceText),
            statusTd,
            createActionButtons(
                () => startEditProduct(p),
                () => deleteEntity(`/products/${p.id}`, "Product deleted")
            )
        );
        tbody.appendChild(tr);
    });
}

function renderLowStock() {
    const tbody = el("low-stock-tbody");
    tbody.replaceChildren();

    if (state.lowStock.length === 0) {
        tbody.appendChild(createEmptyRow(7, "No low-stock products right now."));
        return;
    }

    state.lowStock.forEach((p) => {
        const tr = document.createElement("tr");
        const priceText = p.unitPrice != null ? `$${Number(p.unitPrice).toFixed(2)}` : "$0.00";
        tr.append(
            createCell(p.id),
            createCell(p.name),
            createCell(p.categoryName || "-"),
            createCell(p.supplierName || "-"),
            createCell(p.quantity),
            createCell(p.reorderLevel),
            createCell(priceText)
        );
        tbody.appendChild(tr);
    });
}

function renderCategories() {
    const tbody = el("categories-tbody");
    tbody.replaceChildren();

    if (state.categories.length === 0) {
        tbody.appendChild(createEmptyRow(4, "No categories found. Add one above."));
        return;
    }

    state.categories.forEach((c) => {
        const tr = document.createElement("tr");
        tr.append(
            createCell(c.id),
            createCell(c.name),
            createCell(c.description || "-"),
            createActionButtons(
                () => startEditCategory(c),
                () => deleteEntity(`/categories/${c.id}`, "Category deleted")
            )
        );
        tbody.appendChild(tr);
    });
}

function renderSuppliers() {
    const tbody = el("suppliers-tbody");
    tbody.replaceChildren();

    if (state.suppliers.length === 0) {
        tbody.appendChild(createEmptyRow(5, "No suppliers found. Add one above."));
        return;
    }

    state.suppliers.forEach((s) => {
        const tr = document.createElement("tr");
        tr.append(
            createCell(s.id),
            createCell(s.name),
            createCell(s.email || "-"),
            createCell(s.phone || "-"),
            createActionButtons(
                () => startEditSupplier(s),
                () => deleteEntity(`/suppliers/${s.id}`, "Supplier deleted")
            )
        );
        tbody.appendChild(tr);
    });
}

function startEditProduct(p) {
    el("product-id").value = p.id;
    el("product-name").value = p.name || "";
    el("product-description").value = p.description || "";
    el("product-quantity").value = p.quantity ?? 0;
    el("product-price").value = p.unitPrice ?? 0;
    el("product-category").value = p.categoryName || "";
    el("product-supplier").value = p.supplierName || "";
    el("product-reorder").value = p.reorderLevel ?? 10;
    el("product-form-title").textContent = `Edit Product #${p.id}`;
    el("product-save-btn").textContent = "Update Product";
    el("product-cancel-btn").classList.remove("hidden");
}

function resetProductForm() {
    el("product-form").reset();
    el("product-id").value = "";
    el("product-quantity").value = 0;
    el("product-price").value = "0.00";
    el("product-reorder").value = 10;
    el("product-form-title").textContent = "Add Product";
    el("product-save-btn").textContent = "Save Product";
    el("product-cancel-btn").classList.add("hidden");
}

function startEditCategory(c) {
    el("category-id").value = c.id;
    el("category-name").value = c.name || "";
    el("category-description").value = c.description || "";
    el("category-form-title").textContent = `Edit Category #${c.id}`;
    el("category-save-btn").textContent = "Update Category";
    el("category-cancel-btn").classList.remove("hidden");
}

function resetCategoryForm() {
    el("category-form").reset();
    el("category-id").value = "";
    el("category-form-title").textContent = "Add Category";
    el("category-save-btn").textContent = "Save Category";
    el("category-cancel-btn").classList.add("hidden");
}

function startEditSupplier(s) {
    el("supplier-id").value = s.id;
    el("supplier-name").value = s.name || "";
    el("supplier-email").value = s.email || "";
    el("supplier-phone").value = s.phone || "";
    el("supplier-form-title").textContent = `Edit Supplier #${s.id}`;
    el("supplier-save-btn").textContent = "Update Supplier";
    el("supplier-cancel-btn").classList.remove("hidden");
}

function resetSupplierForm() {
    el("supplier-form").reset();
    el("supplier-id").value = "";
    el("supplier-form-title").textContent = "Add Supplier";
    el("supplier-save-btn").textContent = "Save Supplier";
    el("supplier-cancel-btn").classList.add("hidden");
}

async function deleteEntity(path, successMessage) {
    try {
        await apiRequest(path, { method: "DELETE" });
        showMessage("app-message", successMessage, "success");
        await loadAllData();
    } catch (err) {
        showMessage("app-message", err.message, "error");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    el("tab-login").addEventListener("click", () => setAuthMode("login"));
    el("tab-register").addEventListener("click", () => setAuthMode("register"));
    el("logout-btn").addEventListener("click", () => logout(""));

    el("auth-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        clearMessage("auth-message");
        const email = el("auth-email").value.trim();
        const password = el("auth-password").value;

        try {
            if (state.mode === "register") {
                const msg = await apiRequest("/sec/register", {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                });
                setAuthMode("login");
                showMessage("auth-message", `${msg}. Please log in.`, "success");
            } else {
                const res = await apiRequest("/sec/login", {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                });
                setLoggedIn(res.token, email);
            }
        } catch (err) {
            showMessage("auth-message", err.message, "error");
        }
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.section;
            document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
            document.querySelectorAll(".panel-section").forEach((sec) => {
                sec.classList.toggle("hidden", sec.id !== `section-${target}`);
            });
        });
    });

    el("product-cancel-btn").addEventListener("click", resetProductForm);
    el("category-cancel-btn").addEventListener("click", resetCategoryForm);
    el("supplier-cancel-btn").addEventListener("click", resetSupplierForm);

    el("refresh-products-btn").addEventListener("click", loadAllData);
    el("refresh-low-stock-btn").addEventListener("click", loadAllData);

    el("product-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = el("product-id").value;
        const payload = {
            name: el("product-name").value.trim(),
            description: el("product-description").value.trim(),
            quantity: Number(el("product-quantity").value),
            unitPrice: Number(el("product-price").value),
            categoryName: el("product-category").value.trim(),
            supplierName: el("product-supplier").value.trim(),
            reorderLevel: Number(el("product-reorder").value)
        };

        try {
            await apiRequest(id ? `/products/${id}` : "/products", {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });
            resetProductForm();
            showMessage("app-message", id ? "Product updated" : "Product created", "success");
            await loadAllData();
        } catch (err) {
            showMessage("app-message", err.message, "error");
        }
    });

    el("category-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = el("category-id").value;
        const payload = {
            name: el("category-name").value.trim(),
            description: el("category-description").value.trim()
        };

        try {
            await apiRequest(id ? `/categories/${id}` : "/categories", {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });
            resetCategoryForm();
            showMessage("app-message", id ? "Category updated" : "Category created", "success");
            await loadAllData();
        } catch (err) {
            showMessage("app-message", err.message, "error");
        }
    });

    el("supplier-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = el("supplier-id").value;
        const payload = {
            name: el("supplier-name").value.trim(),
            email: el("supplier-email").value.trim(),
            phone: el("supplier-phone").value.trim()
        };

        try {
            await apiRequest(id ? `/suppliers/${id}` : "/suppliers", {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });
            resetSupplierForm();
            showMessage("app-message", id ? "Supplier updated" : "Supplier created", "success");
            await loadAllData();
        } catch (err) {
            showMessage("app-message", err.message, "error");
        }
    });

    renderView();
});
