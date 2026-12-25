
/* ==========================================
   CLIENT MANAGEMENT SYSTEM
   Vanilla JavaScript + LocalStorage
========================================== */

const KEY = "clientFlowDatabase";

let db = JSON.parse(localStorage.getItem(KEY)) || {
    clients: [],
    leads: [],
    projects: [],
    tasks: [],
    payments: []
};

let toastTimer;

function saveData() {
    localStorage.setItem(KEY, JSON.stringify(db));
    renderAll();
}

function makeId(prefix) {
    return prefix + Date.now().toString().slice(-8);
}

function today() {
    return new Date().toISOString().slice(0,10);
}

function fmt(date) {
    return date ? new Date(date+"T00:00:00").toLocaleDateString() : "-";
}

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g,c => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[c]);
}

function slug(value) {
    return String(value).toLowerCase().replace(/\s+/g,"-");
}

function notify(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"),2800);
}

function getClient(id) {
    return db.clients.find(c => c.id === id);
}

function clientName(id) {
    return getClient(id)?.name || "Deleted Client";
}

function getProject(id) {
    return db.projects.find(p => p.id === id);
}

function projectName(id) {
    return getProject(id)?.name || "Deleted Project";
}

function paymentStatus(p) {
    if(p.paid >= p.amount) return "Paid";
    if(p.paid > 0) return "Partial";
    return "Unpaid";
}

// ==========================================
// NAVIGATION
// ==========================================

function navigate(page) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.getElementById(page)?.classList.add("active");

    document.querySelectorAll(".nav-link[data-page]").forEach(link => {
        link.classList.toggle("active",link.dataset.page === page);
    });

    const titles = {
        dashboard:"Dashboard",
        clients:"Client Management",
        leads:"Lead Management",
        projects:"Project Management",
        tasks:"Task Management",
        payments:"Payment Management",
        settings:"Data Backup"
    };

    document.getElementById("pageTitle").textContent = titles[page] || page;
    document.getElementById("sidebar").classList.remove("open");
    renderAll();
}

document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    link.addEventListener("click",e => {
        e.preventDefault();
        navigate(link.dataset.page);
    });
});

document.getElementById("menuBtn").onclick = () =>
    document.getElementById("sidebar").classList.toggle("open");

// ==========================================
// MODALS
// ==========================================

function openModal(id) {
    document.getElementById(id).classList.add("show");
}

function closeModal(id) {
    document.getElementById(id).classList.remove("show");
}

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click",e => {
        if(e.target === modal) modal.classList.remove("show");
    });
});

// ==========================================
// CLIENT MANAGEMENT
// ==========================================

function openClientModal(id = null) {
    document.getElementById("clientForm").reset();
    document.getElementById("editClientId").value = "";
    document.getElementById("clientId").disabled = false;

    document.getElementById("clientModalTitle").textContent =
        id ? "Edit Client" : "Add New Client";

    if(id) {
        const c = getClient(id);
        if(!c) return;

        document.getElementById("editClientId").value = id;
        document.getElementById("clientId").value = c.id;
        document.getElementById("clientId").disabled = true;
        document.getElementById("clientName").value = c.name;
        document.getElementById("company").value = c.company;
        document.getElementById("clientEmail").value = c.email;
        document.getElementById("clientPhone").value = c.phone;
        document.getElementById("clientAddress").value = c.address;
        document.getElementById("clientType").value = c.type;
        document.getElementById("clientStatus").value = c.status;
    }

    openModal("clientModal");
}

document.getElementById("clientForm").onsubmit = e => {
    e.preventDefault();

    const editId = document.getElementById("editClientId").value;

    const c = {
        id:document.getElementById("clientId").value.trim(),
        name:document.getElementById("clientName").value.trim(),
        company:document.getElementById("company").value.trim(),
        email:document.getElementById("clientEmail").value.trim(),
        phone:document.getElementById("clientPhone").value.trim(),
        address:document.getElementById("clientAddress").value.trim(),
        type:document.getElementById("clientType").value,
        status:document.getElementById("clientStatus").value,
        createdAt:editId ? getClient(editId).createdAt : today()
    };

    if(!c.id || !c.name || !c.email || !c.phone) {
        notify("Please complete required fields.");
        return;
    }

    const duplicate = db.clients.some(x =>
        x.id.toLowerCase() === c.id.toLowerCase() ||
        x.email.toLowerCase() === c.email.toLowerCase()
    );

    if(duplicate && !editId) {
        notify("Client ID or email already exists!");
        return;
    }

    if(editId) Object.assign(getClient(editId),c);
    else db.clients.push(c);

    saveData();
    closeModal("clientModal");
    notify(editId ? "Client updated!" : "Client added successfully!");
};

function deleteClient(id) {
    if(db.projects.some(p => p.clientId === id && p.status !== "Completed")) {
        notify("Complete or remove active projects before deleting this client.");
        return;
    }

    if(!confirm("Delete this client?")) return;

    db.clients = db.clients.filter(c => c.id !== id);
    saveData();
    notify("Client deleted.");
}

function renderClients() {
    const q = document.getElementById("clientSearch").value.toLowerCase();
    const filter = document.getElementById("clientFilter").value;

    const list = db.clients.filter(c =>
        [c.id,c.name,c.company,c.email,c.phone]
        .some(v => String(v || "").toLowerCase().includes(q)) &&
        (!filter || c.status === filter)
    );

    document.getElementById("clientsTable").innerHTML =
        list.length ? list.map(c => `
        <tr>
            <td>${esc(c.id)}</td>
            <td><strong>${esc(c.name)}</strong></td>
            <td>${esc(c.company || "-")}</td>
            <td>${esc(c.email)}</td>
            <td>${esc(c.phone)}</td>
            <td><span class="badge ${slug(c.status)}">${c.status}</span></td>
            <td>
                <button class="action-btn edit-btn" onclick="openClientModal('${esc(c.id)}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" onclick="deleteClient('${esc(c.id)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>`).join("") :
        `<tr><td colspan="7" class="empty-row">No clients found.</td></tr>`;
}

document.getElementById("clientSearch").oninput = renderClients;
document.getElementById("clientFilter").onchange = renderClients;

// ==========================================
// LEAD MANAGEMENT
// ==========================================

function openLeadModal() {
    document.getElementById("leadForm").reset();
    openModal("leadModal");
}

document.getElementById("leadForm").onsubmit = e => {
    e.preventDefault();

    const lead = {
        id:makeId("LEAD"),
        name:document.getElementById("leadName").value.trim(),
        company:document.getElementById("leadCompany").value.trim(),
        email:document.getElementById("leadEmail").value.trim(),
        source:document.getElementById("leadSource").value,
        value:Number(document.getElementById("leadValue").value),
        status:document.getElementById("leadStatus").value,
        date:today()
    };

    if(!lead.name || lead.value < 0 || !Number.isFinite(lead.value)) {
        notify("Enter valid lead information.");
        return;
    }

    db.leads.push(lead);
    saveData();
    closeModal("leadModal");
    notify("Lead added successfully!");
};

function updateLead(id,status) {
    const lead = db.leads.find(l => l.id === id);
    if(!lead) return;

    if(status === "Converted") {
        if(!confirm("Convert this lead into a registered client?")) return;

        if(!lead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
            notify("A valid email is required to convert this lead.");
            return;
        }

        if(db.clients.some(c => c.email.toLowerCase() === lead.email.toLowerCase())) {
            notify("A client with this email already exists.");
            return;
        }

        db.clients.push({
            id:makeId("CLI"),
            name:lead.name,
            company:lead.company,
            email:lead.email,
            phone:"",
            address:"",
            type:"Business",
            status:"Active",
            createdAt:today()
        });
    } else {
        if(!confirm(`Change lead status to ${status}?`)) return;
    }

    lead.status = status;
    saveData();
    notify(status === "Converted" ? "Lead converted into client!" : "Lead updated.");
}

function deleteLead(id) {
    if(!confirm("Delete this lead?")) return;
    db.leads = db.leads.filter(l => l.id !== id);
    saveData();
    notify("Lead deleted.");
}

function renderLeads() {
    const q = document.getElementById("leadSearch").value.toLowerCase();
    const filter = document.getElementById("leadFilter").value;

    const list = db.leads.filter(l =>
        [l.id,l.name,l.company,l.email,l.source]
        .some(v => String(v || "").toLowerCase().includes(q)) &&
        (!filter || l.status === filter)
    );

    document.getElementById("leadsTable").innerHTML =
        list.length ? list.map(l => `
        <tr>
            <td>${esc(l.id)}</td>
            <td>${esc(l.name)}</td>
            <td>${esc(l.company || "-")}</td>
            <td>${esc(l.email || "-")}</td>
            <td>${esc(l.source)}</td>
            <td>${l.value.toFixed(2)}</td>
            <td>
                <select class="status-select" aria-label="Lead status"
                    onchange="updateLead('${esc(l.id)}',this.value)">
                    ${["New","Contacted","Qualified","Converted","Lost"].map(s =>
                        `<option ${s===l.status?"selected":""}>${s}</option>`
                    ).join("")}
                </select>
            </td>
            <td>
                <button class="action-btn delete-btn" onclick="deleteLead('${esc(l.id)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>`).join("") :
        `<tr><td colspan="8" class="empty-row">No leads found.</td></tr>`;
}

document.getElementById("leadSearch").oninput = renderLeads;
document.getElementById("leadFilter").onchange = renderLeads;

// ==========================================
// PROJECT MANAGEMENT
// ==========================================

function openProjectModal() {
    if(!db.clients.length) {
        notify("Register a client first.");
        return;
    }

    document.getElementById("projectForm").reset();

    document.getElementById("projectClient").innerHTML =
        db.clients.filter(c => c.status === "Active").map(c =>
            `<option value="${esc(c.id)}">${esc(c.name)} - ${esc(c.company)}</option>`
        ).join("");

    document.getElementById("projectStart").value = today();
    document.getElementById("projectStart").max = "";
    document.getElementById("projectDeadline").min = today();

    openModal("projectModal");
}

document.getElementById("projectForm").onsubmit = e => {
    e.preventDefault();

    const start = document.getElementById("projectStart").value;
    const deadline = document.getElementById("projectDeadline").value;
    const budget = Number(document.getElementById("projectBudget").value);
    const progress = Number(document.getElementById("projectProgress").value);

    if(!start || !deadline || deadline < start ||
       !Number.isFinite(budget) || budget < 0 ||
       !Number.isInteger(progress) || progress < 0 || progress > 100) {
        notify("Check project dates, budget and progress.");
        return;
    }

    const status = document.getElementById("projectStatus").value;

    db.projects.push({
        id:makeId("PRJ"),
        name:document.getElementById("projectName").value.trim(),
        clientId:document.getElementById("projectClient").value,
        budget,
        start,
        deadline,
        progress:status === "Completed" ? 100 : progress,
        status
    });

    saveData();
    closeModal("projectModal");
    notify("Project created successfully!");
};

function updateProject(id,status) {
    const p = getProject(id);
    if(!p) return;

    if(!confirm(`Change project status to ${status}?`)) return;

    p.status = status;

    if(status === "Completed") p.progress = 100;

    saveData();
    notify("Project updated.");
}

function deleteProject(id) {
    if(db.tasks.some(t => t.projectId === id)) {
        notify("Delete associated tasks first.");
        return;
    }

    if(!confirm("Delete this project?")) return;

    db.projects = db.projects.filter(p => p.id !== id);
    saveData();
    notify("Project deleted.");
}

function renderProjects() {
    const q = document.getElementById("projectSearch").value.toLowerCase();
    const filter = document.getElementById("projectFilter").value;

    const list = db.projects.filter(p =>
        (p.name.toLowerCase().includes(q) ||
         p.id.toLowerCase().includes(q) ||
         clientName(p.clientId).toLowerCase().includes(q)) &&
        (!filter || p.status === filter)
    );

    document.getElementById("projectsTable").innerHTML =
        list.length ? list.map(p => `
        <tr>
            <td>${esc(p.id)}</td>
            <td><strong>${esc(p.name)}</strong></td>
            <td>${esc(clientName(p.clientId))}</td>
            <td>${p.budget.toFixed(2)}</td>
            <td>${fmt(p.deadline)}</td>
            <td>
                <div class="progress-info">
                    <span>${p.progress}%</span>
                    <progress value="${p.progress}" max="100"></progress>
                </div>
            </td>
            <td>
                <select class="status-select"
                    onchange="updateProject('${esc(p.id)}',this.value)">
                    ${["Planning","In Progress","Completed","On Hold"].map(s =>
                        `<option ${s===p.status?"selected":""}>${s}</option>`
                    ).join("")}
                </select>
            </td>
            <td>
                <button class="action-btn delete-btn" onclick="deleteProject('${esc(p.id)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>`).join("") :
        `<tr><td colspan="8" class="empty-row">No projects found.</td></tr>`;
}

document.getElementById("projectSearch").oninput = renderProjects;
document.getElementById("projectFilter").onchange = renderProjects;

// ==========================================
// TASK MANAGEMENT
// ==========================================

function openTaskModal() {
    if(!db.projects.length) {
        notify("Create a project first.");
        return;
    }

    document.getElementById("taskForm").reset();

    document.getElementById("taskProject").innerHTML =
        db.projects.map(p =>
            `<option value="${esc(p.id)}">${esc(p.name)}</option>`
        ).join("");

    document.getElementById("taskDeadline").min = today();

    openModal("taskModal");
}

document.getElementById("taskForm").onsubmit = e => {
    e.preventDefault();

    const deadline = document.getElementById("taskDeadline").value;

    if(!deadline) {
        notify("Select a task deadline.");
        return;
    }

    db.tasks.push({
        id:makeId("TASK"),
        name:document.getElementById("taskName").value.trim(),
        projectId:document.getElementById("taskProject").value,
        assignee:document.getElementById("taskAssignee").value.trim(),
        deadline,
        priority:document.getElementById("taskPriority").value,
        status:document.getElementById("taskStatus").value
    });

    saveData();
    closeModal("taskModal");
    notify("Task created successfully!");
};

function updateTask(id,status) {
    const task = db.tasks.find(t => t.id === id);
    if(!task) return;

    task.status = status;
    saveData();
    notify("Task status updated.");
}

function deleteTask(id) {
    if(!confirm("Delete this task?")) return;

    db.tasks = db.tasks.filter(t => t.id !== id);
    saveData();
    notify("Task deleted.");
}

function renderTasks() {
    const q = document.getElementById("taskSearch").value.toLowerCase();
    const filter = document.getElementById("taskFilter").value;

    const list = db.tasks.filter(t =>
        [t.id,t.name,t.assignee,projectName(t.projectId)]
        .some(v => v.toLowerCase().includes(q)) &&
        (!filter || t.status === filter)
    );

    document.getElementById("tasksTable").innerHTML =
        list.length ? list.map(t => `
        <tr>
            <td>${esc(t.id)}</td>
            <td>${esc(t.name)}</td>
            <td>${esc(projectName(t.projectId))}</td>
            <td>${esc(t.assignee)}</td>
            <td>${fmt(t.deadline)}</td>
            <td><span class="badge ${slug(t.priority)}">${t.priority}</span></td>
            <td>
                <select class="status-select"
                    onchange="updateTask('${esc(t.id)}',this.value)">
                    ${["Pending","In Progress","Completed"].map(s =>
                        `<option ${s===t.status?"selected":""}>${s}</option>`
                    ).join("")}
                </select>
            </td>
            <td>
                <button class="action-btn delete-btn" onclick="deleteTask('${esc(t.id)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>`).join("") :
        `<tr><td colspan="8" class="empty-row">No tasks found.</td></tr>`;
}

document.getElementById("taskSearch").oninput = renderTasks;
document.getElementById("taskFilter").onchange = renderTasks;

// ==========================================
// PAYMENT MANAGEMENT
// ==========================================

function openPaymentModal() {
    if(!db.clients.length) {
        notify("Register a client first.");
        return;
    }

    document.getElementById("paymentForm").reset();

    document.getElementById("paymentClient").innerHTML =
        db.clients.map(c =>
            `<option value="${esc(c.id)}">${esc(c.name)}</option>`
        ).join("");

    document.getElementById("paymentDate").value = today();
    document.getElementById("paymentPaid").value = 0;

    openModal("paymentModal");
}

document.getElementById("paymentForm").onsubmit = e => {
    e.preventDefault();

    const amount = Number(document.getElementById("paymentAmount").value);
    const paid = Number(document.getElementById("paymentPaid").value);

    if(!Number.isFinite(amount) || !Number.isFinite(paid) ||
       amount <= 0 || paid < 0 || paid > amount) {
        notify("Invalid invoice amount or payment.");
        return;
    }

    db.payments.push({
        id:makeId("INV"),
        clientId:document.getElementById("paymentClient").value,
        description:document.getElementById("paymentDescription").value.trim(),
        amount,
        paid,
        date:document.getElementById("paymentDate").value
    });

    saveData();
    closeModal("paymentModal");
    notify("Invoice created successfully!");
};

function updatePayment(id) {
    const p = db.payments.find(x => x.id === id);
    if(!p) return;

    const input = prompt(
        `Invoice Amount: ${p.amount}\nAlready Paid: ${p.paid}\nEnter additional payment:`
    );

    if(input === null) return;

    const value = Number(input);

    if(!Number.isFinite(value) || value <= 0 || p.paid + value > p.amount) {
        notify("Invalid payment amount.");
        return;
    }

    p.paid += value;
    saveData();
    notify("Payment recorded.");
}

function deletePayment(id) {
    if(!confirm("Delete this invoice?")) return;

    db.payments = db.payments.filter(p => p.id !== id);
    saveData();
    notify("Invoice deleted.");
}

function renderPayments() {
    const q = document.getElementById("paymentSearch").value.toLowerCase();
    const filter = document.getElementById("paymentFilter").value;

    const list = db.payments.filter(p =>
        (p.id.toLowerCase().includes(q) ||
         clientName(p.clientId).toLowerCase().includes(q)) &&
        (!filter || paymentStatus(p) === filter)
    );

    document.getElementById("paymentsTable").innerHTML =
        list.length ? list.map(p => {
            const status = paymentStatus(p);

            return `
            <tr>
                <td>${esc(p.id)}</td>
                <td>${esc(clientName(p.clientId))}</td>
                <td>${esc(p.description)}</td>
                <td>${p.amount.toFixed(2)}</td>
                <td>${p.paid.toFixed(2)}</td>
                <td>${(p.amount-p.paid).toFixed(2)}</td>
                <td><span class="badge ${slug(status)}">${status}</span></td>
                <td>
                    ${status !== "Paid" ? `
                    <button class="action-btn done-btn" onclick="updatePayment('${esc(p.id)}')">
                        <i class="fas fa-money-bill"></i>
                    </button>` : ""}
                    <button class="action-btn delete-btn" onclick="deletePayment('${esc(p.id)}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>`;
        }).join("") :
        `<tr><td colspan="8" class="empty-row">No invoices found.</td></tr>`;
}

document.getElementById("paymentSearch").oninput = renderPayments;
document.getElementById("paymentFilter").onchange = renderPayments;

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
    const activeLeads = db.leads.filter(l =>
        !["Converted","Lost"].includes(l.status)
    ).length;

    const activeProjects = db.projects.filter(p =>
        p.status === "In Progress" || p.status === "Planning"
    ).length;

    const pendingTasks = db.tasks.filter(t =>
        t.status !== "Completed"
    ).length;

    const outstanding = db.payments.reduce(
        (sum,p) => sum + p.amount - p.paid,0
    );

    document.getElementById("totalClients").textContent = db.clients.length;
    document.getElementById("totalLeads").textContent = activeLeads;
    document.getElementById("activeProjects").textContent = activeProjects;
    document.getElementById("pendingTasks").textContent = pendingTasks;
    document.getElementById("outstandingAmount").textContent = outstanding.toFixed(2);

    const recent = [...db.clients].reverse().slice(0,5);

    document.getElementById("recentClients").innerHTML =
        recent.length ? recent.map(c => `
        <tr>
            <td>${esc(c.name)}</td>
            <td>${esc(c.company || "-")}</td>
            <td>${esc(c.email)}</td>
            <td><span class="badge ${slug(c.status)}">${c.status}</span></td>
        </tr>`).join("") :
        `<tr><td colspan="4" class="empty-row">No clients registered yet.</td></tr>`;
}

// ==========================================
// CSV EXPORT
// ==========================================

function exportCSV() {
    const rows = [
        ["Invoice ID","Client","Description","Amount","Paid","Due","Date","Status"],
        ...db.payments.map(p => [
            p.id,clientName(p.clientId),p.description,
            p.amount,p.paid,p.amount-p.paid,p.date,paymentStatus(p)
        ])
    ];

    const csv = rows.map(row =>
        row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")
    ).join("\r\n");

    download("\uFEFF"+csv,"client-payments.csv","text/csv;charset=utf-8;");
    notify("CSV exported successfully.");
}

// ==========================================
// JSON BACKUP
// ==========================================

function download(content,name,type) {
    const blob = new Blob([content],{type});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = name;
    a.click();

    setTimeout(() => URL.revokeObjectURL(url),1000);
}

function exportBackup() {
    const backup = {
        ...db,
        backupDate:new Date().toISOString(),
        application:"Client Management System"
    };

    download(JSON.stringify(backup,null,2),"clientflow-backup.json","application/json");
    notify("Backup downloaded.");
}

function restoreBackup() {
    const file = document.getElementById("restoreFile").files[0];

    if(!file) {
        notify("Select a JSON backup file.");
        return;
    }

    const reader = new FileReader();

    reader.onload = e => {
        try {
            const data = JSON.parse(e.target.result);
            const keys = ["clients","leads","projects","tasks","payments"];

            if(!data || !keys.every(k => Array.isArray(data[k]))) {
                throw Error("Invalid backup");
            }

            const idsValid = (items,field="id") =>
                items.every(x => typeof x[field] === "string");

            if(!keys.every(k => idsValid(data[k]))) {
                throw Error("Invalid records");
            }

            if(!confirm("Restore backup? Current data will be replaced.")) return;

            db = Object.fromEntries(keys.map(k => [k,data[k]]));

            saveData();
            notify("Backup restored successfully!");

        } catch {
            notify("Invalid or corrupted backup file.");
        }
    };

    reader.readAsText(file);
}

// ==========================================
// CLEAR DATABASE
// ==========================================

function clearData() {
    if(!confirm("Delete all client management data?")) return;
    if(!confirm("This cannot be undone. Continue?")) return;

    db = {
        clients:[],
        leads:[],
        projects:[],
        tasks:[],
        payments:[]
    };

    saveData();
    notify("All data cleared.");
}

// ==========================================
// DARK MODE
// ==========================================

document.getElementById("themeBtn").onclick = () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    localStorage.setItem("clientFlowTheme",dark ? "dark" : "light");

    document.querySelector("#themeBtn i").className =
        dark ? "fas fa-sun" : "fas fa-moon";
};

if(localStorage.getItem("clientFlowTheme") === "dark") {
    document.body.classList.add("dark");
    document.querySelector("#themeBtn i").className = "fas fa-sun";
}

// ==========================================
// RENDER ALL
// ==========================================

function renderAll() {
    renderDashboard();
    renderClients();
    renderLeads();
    renderProjects();
    renderTasks();
    renderPayments();
}

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-US",{
        weekday:"long",year:"numeric",month:"long",day:"numeric"
    });

renderAll();
