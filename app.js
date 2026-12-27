 
/* =========================================================
   RED CORPORATION 2.0 — NIGHT CITY DATABASE
   Sistema principal: autenticação, banco de dados e módulos
========================================================= */

// =========================================================
// 1. CONFIGURAÇÃO DO SUPABASE
// =========================================================

const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";

let supabaseClient = null;

// =========================================================
// 2. ESTADO DO SISTEMA
// =========================================================

const state = {
  user: null,
  cloud: false,
  authMode: "login",
  currentPage: "dashboard",
  editingId: null,
  editingType: null,
  records: {
    characters: [],
    campaigns: [],
    library: [],
    weapons: [],
    cyberware: [],
    vehicles: []
  }
};

const TYPES = {
  characters: {
    title: "Personagem",
    plural: "Personagens",
    fields: [
      ["name", "Nome", "text", true],
      ["role", "Classe / Função", "text"],
      ["level", "Nível / NEX", "text"],
      ["stats", "Atributos", "text"],
      ["description", "História / Descrição", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  campaigns: {
    title: "Campanha",
    plural: "Campanhas",
    fields: [
      ["name", "Nome da campanha", "text", true],
      ["system", "Sistema", "text"],
      ["status", "Status", "select", false, ["Em andamento", "Concluída", "Pausada"]],
      ["description", "Descrição", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  library: {
    title: "Documento",
    plural: "Biblioteca",
    fields: [
      ["name", "Título", "text", true],
      ["category", "Categoria", "text"],
      ["content", "Conteúdo", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  weapons: {
    title: "Item do arsenal",
    plural: "Arsenal",
    fields: [
      ["name", "Nome do item", "text", true],
      ["category", "Categoria", "select", false, ["Arma de fogo", "Corpo a corpo", "Explosivo", "Equipamento"]],
      ["damage", "Dano", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  cyberware: {
    title: "Implante",
    plural: "Cyberware",
    fields: [
      ["name", "Nome do implante", "text", true],
      ["category", "Categoria", "select", false, ["Neural", "Óptico", "Esquelético", "Arma integrada", "Outro"]],
      ["humanity", "Custo de humanidade", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  vehicles: {
    title: "Veículo",
    plural: "Veículos",
    fields: [
      ["name", "Nome do veículo", "text", true],
      ["manufacturer", "Fabricante", "text"],
      ["type", "Tipo", "text"],
      ["speed", "Velocidade", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"]
    ]
  }
};

// =========================================================
// 3. ELEMENTOS E FUNÇÕES AUXILIARES
// =========================================================

const $ = selector => document.querySelector(selector);

const $$ = selector => document.querySelectorAll(selector);

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function toast(message) {
  const element = $("#toast");

  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

function setAuthMessage(message) {
  const element = $("#auth-message");

  if (element) {
    element.textContent = message;
  }
}

function generateId() {
  return crypto.randomUUID();
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("pt-BR");
}

// =========================================================
// 4. AUTENTICAÇÃO
// =========================================================

function initializeSupabase() {
  if (!window.supabase) {
    throw new Error("Biblioteca do Supabase não foi carregada.");
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
}

function toggleAuthMode() {
  state.authMode =
    state.authMode === "login" ? "register" : "login";

  const button = $("#auth-submit");
  const toggle = $("#auth-toggle");
  const password = $("#auth-password");

  if (state.authMode === "register") {
    button.textContent = "CRIAR CONTA";
    toggle.textContent = "Já possui conta? Entrar";
    password.autocomplete = "new-password";

    setAuthMessage("Preencha os campos para criar sua conta.");
  } else {
    button.textContent = "ENTRAR NO SISTEMA";
    toggle.textContent = "Não tem conta? Criar cadastro";
    password.autocomplete = "current-password";

    setAuthMessage("Acesso protegido. Seus registros são privados.");
  }
}

async function authSubmit(event) {
  event.preventDefault();

  if (!supabaseClient) {
    setAuthMessage("Erro: Supabase não inicializado.");
    return;
  }

  const email = $("#auth-email").value.trim();
  const password = $("#auth-password").value;

  const button = $("#auth-submit");

  button.disabled = true;
  button.textContent = "CONECTANDO...";

  try {
    let result;

    if (state.authMode === "register") {
      result = await supabaseClient.auth.signUp({
        email,
        password
      });

      if (result.error) throw result.error;

      if (result.data.session) {
        state.user = result.data.session.user;
        await afterLogin();
      } else {
        setAuthMessage(
          "Cadastro realizado! Verifique seu e-mail para confirmar a conta."
        );
      }

    } else {
      result = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (result.error) throw result.error;

      state.user = result.data.user;

      await afterLogin();
    }

  } catch (error) {
    console.error("Erro de autenticação:", error);
    setAuthMessage(error.message || "Não foi possível autenticar.");
  } finally {
    button.disabled = false;

    button.textContent =
      state.authMode === "register"
        ? "CRIAR CONTA"
        : "ENTRAR NO SISTEMA";
  }
}

async function logout() {
  if (supabaseClient) {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      toast("Erro ao encerrar sessão.");
      return;
    }
  }

  state.user = null;
  state.cloud = false;

  showAuth();
}

function showAuth() {
  $("#auth-screen")?.classList.remove("hidden");
  $("#app")?.classList.add("hidden");
}

function showApp() {
  $("#auth-screen")?.classList.add("hidden");
  $("#app")?.classList.remove("hidden");

  if (state.user) {
    $("#user-email").textContent = state.user.email;
    $("#user-label").textContent =
      state.user.email.split("@")[0];
  }

  $("#connection-status").textContent =
    state.cloud ? "SUPABASE CONECTADO" : "SISTEMA LOCAL";

  $("#today-label").textContent =
    new Date().toLocaleDateString("pt-BR");

  renderAll();
}

async function afterLogin() {
  state.cloud = true;

  await loadCloud();

  showApp();

  toast("Bem-vindo à RED CORPORATION.");
}

// =========================================================
// 5. BANCO DE DADOS E SINCRONIZAÇÃO
// =========================================================

async function loadCloud() {
  if (!state.user || !supabaseClient) return;

  const { data, error } = await supabaseClient
    .from("user_records")
    .select("*")
    .eq("user_id", state.user.id);

  if (error) {
    console.error("Erro ao carregar registros:", error);
    toast("Não foi possível carregar os registros.");
    return;
  }

  Object.keys(state.records).forEach(type => {
    state.records[type] = [];
  });

  (data || []).forEach(row => {
    if (state.records[row.record_type]) {
      state.records[row.record_type].push({
        id: row.id,
        ...row.payload
      });
    }
  });

  renderAll();
}

async function persist(type, record) {
  if (!state.user || !supabaseClient) {
    throw new Error("Usuário não autenticado.");
  }

  const { error } = await supabaseClient
    .from("user_records")
    .upsert({
      id: record.id,
      user_id: state.user.id,
      record_type: type,
      payload: record,
      updated_at: new Date().toISOString()
    });

  if (error) {
    console.error("Erro ao salvar:", error);
    throw error;
  }
}

async function deleteCloud(type, id) {
  if (!state.user || !supabaseClient) {
    throw new Error("Usuário não autenticado.");
  }

  const { error } = await supabaseClient
    .from("user_records")
    .delete()
    .eq("id", id)
    .eq("user_id", state.user.id)
    .eq("record_type", type);

  if (error) throw error;
}

// =========================================================
// 6. NAVEGAÇÃO
// =========================================================

const PAGE_NAMES = {
  dashboard: "Central de operações",
  characters: "Personagens",
  campaigns: "Campanhas",
  library: "Biblioteca",
  weapons: "Arsenal",
  cyberware: "Cyberware",
  vehicles: "Veículos",
  dice: "Dados & Testes"
};

function navigate(page) {
  if (!PAGE_NAMES[page]) return;

  state.currentPage = page;

  $$(".nav-item[data-page]").forEach(item => {
    item.classList.toggle(
      "active",
      item.dataset.page === page
    );
  });

  $$(".page").forEach(section => {
    section.classList.remove("active");
  });

  $(`#page-${page}`)?.classList.add("active");

  $("#page-title").textContent = PAGE_NAMES[page];

  $("#breadcrumb").textContent =
    `NIGHT CITY / ${PAGE_NAMES[page].toUpperCase()}`;

  renderAll();
}

// =========================================================
// 7. RENDERIZAÇÃO DO SISTEMA
// =========================================================

function renderAll() {
  renderDashboard();

  Object.keys(TYPES).forEach(type => {
    renderList(type);
  });
}

function renderDashboard() {
  const counts = {
    characters: state.records.characters.length,
    campaigns: state.records.campaigns.length,
    weapons: state.records.weapons.length,
    cyberware: state.records.cyberware.length
  };

  $("#stat-characters").textContent = counts.characters;
  $("#stat-campaigns").textContent = counts.campaigns;
  $("#stat-weapons").textContent = counts.weapons;
  $("#stat-cyberware").textContent = counts.cyberware;

  const recent = [];

  Object.entries(state.records).forEach(([type, records]) => {
    records.forEach(record => {
      recent.push({
        ...record,
        type,
        title: TYPES[type].title
      });
    });
  });

  const container = $("#recent-list");

  if (!container) return;

  if (!recent.length) {
    container.innerHTML =
      '<p class="empty">Nenhuma atividade registrada ainda.</p>';
    return;
  }

  container.innerHTML = recent
    .slice(-6)
    .reverse()
    .map(record => `
      <div class="recent-item">
        <strong>${escapeHtml(record.name)}</strong>
        <span>${escapeHtml(record.title)}</span>
      </div>
    `)
    .join("");
}

function renderList(type) {
  const container = $(`#list-${type}`);

  if (!container) return;

  const search = $(`#search-${type}`)
    ?.value.toLowerCase() || "";

  const filter = $(`#filter-${type}`)
    ?.value || "";

  let records = state.records[type] || [];

  records = records.filter(record => {
    const text = JSON.stringify(record).toLowerCase();

    const matchesSearch = text.includes(search);

    const matchesFilter =
      !filter ||
      record.category === filter;

    return matchesSearch && matchesFilter;
  });

  const count = $(`#count-${type}`);

  if (count) {
    count.textContent = `${records.length} registros`;
  }

  if (!records.length) {
    container.innerHTML =
      '<p class="empty">Nenhum registro encontrado.</p>';
    return;
  }

  container.innerHTML = records.map(record => `
    <article class="record-card">
      <div class="record-card-head">
        <span class="eyebrow">${escapeHtml(TYPES[type].title)}</span>
        <span class="record-category">
          ${escapeHtml(record.category || record.role || "")}
        </span>
      </div>

      <h3>${escapeHtml(record.name || "Sem nome")}</h3>

      <p>${escapeHtml(
        record.description ||
        record.content ||
        record.notes ||
        "Nenhuma descrição disponível."
      )}</p>

      <div class="record-actions">
        <button class="btn outline"
          data-edit="${record.id}"
          data-type="${type}">
          EDITAR
        </button>

        <button class="btn outline"
          data-delete="${record.id}"
          data-type="${type}">
          EXCLUIR
        </button>
      </div>
    </article>
  `).join("");
}

// =========================================================
// 8. FORMULÁRIOS DE CADASTRO
// =========================================================

function fieldMarkup(field, value = "") {
  const [name, label, type, required, options] = field;

  const requiredAttr = required ? "required" : "";

  if (type === "textarea") {
    return `
      <label>
        ${escapeHtml(label)}
        <textarea
          name="${name}"
          ${requiredAttr}
          rows="4"
        >${escapeHtml(value)}</textarea>
      </label>
    `;
  }

  if (type === "select") {
    return `
      <label>
        ${escapeHtml(label)}
        <select name="${name}" ${requiredAttr}>
          <option value="">Selecione...</option>
          ${(options || []).map(option => `
            <option
              value="${escapeHtml(option)}"
              ${value === option ? "selected" : ""}
            >${escapeHtml(option)}</option>
          `).join("")}
        </select>
      </label>
    `;
  }

  return `
    <label>
      ${escapeHtml(label)}
      <input
        type="${type}"
        name="${name}"
        value="${escapeHtml(value)}"
        ${requiredAttr}
      >
    </label>
  `;
}

function openEditor(type, id = null) {
  if (!TYPES[type]) return;

  state.editingType = type;
  state.editingId = id;

  const existing = id
    ? state.records[type].find(record => record.id === id)
    : null;

  $("#dialog-title").textContent =
    existing ? `Editar ${TYPES[type].title}` : `Novo ${TYPES[type].title}`;

  $("#dialog-eyebrow").textContent =
    `DATABASE / ${TYPES[type].plural.toUpperCase()}`;

  $("#dialog-error").textContent = "";

  $("#dialog-fields").innerHTML =
    TYPES[type].fields.map(field => {
      const value = existing?.[field[0]] || "";
      return fieldMarkup(field, value);
    }).join("");

  const dialog = $("#record-dialog");

  if (!dialog.open) {
    dialog.showModal();
  }
}

function closeEditor() {
  const dialog = $("#record-dialog");

  if (dialog.open) {
    dialog.close();
  }

  state.editingId = null;
  state.editingType = null;
}

async function saveEditor(event) {
  event.preventDefault();

  const type = state.editingType;

  if (!type || !TYPES[type]) return;

  const form = event.currentTarget;

  const formData = new FormData(form);

  const record = {
    id: state.editingId || generateId(),
    created_at: new Date().toISOString()
  };

  TYPES[type].fields.forEach(field => {
    record[field[0]] = formData.get(field[0]) || "";
  });

  const existingIndex = state.records[type].findIndex(
    item => item.id === record.id
  );

  try {
    await persist(type, record);

    if (existingIndex >= 0) {
      state.records[type][existingIndex] = record;
    } else {
      state.records[type].push(record);
    }

    closeEditor();

    renderAll();

    toast("Registro salvo com sucesso.");

  } catch (error) {
    console.error(error);

    $("#dialog-error").textContent =
      error.message || "Erro ao salvar registro.";
  }
}

// =========================================================
// 9. EXCLUSÃO DE REGISTROS
// =========================================================

async function deleteRecord(type, id) {
  if (!TYPES[type]) return;

  const record = state.records[type].find(
    item => item.id === id
  );

  if (!record) return;

  const confirmed = confirm(
    `Deseja realmente excluir "${record.name}"?`
  );

  if (!confirmed) return;

  try {
    await deleteCloud(type, id);

    state.records[type] = state.records[type].filter(
      item => item.id !== id
    );

    renderAll();

    toast("Registro excluído.");

  } catch (error) {
    console.error(error);
    toast("Não foi possível excluir o registro.");
  }
}

// =========================================================
// 10. SISTEMA DE DADOS
// =========================================================

function rollDice() {
  const quantity = Number($("#dice-qty").value);
  const sides = Number($("#dice-type").value);

  const results = [];

  for (let i = 0; i < quantity; i++) {
    results.push(Math.floor(Math.random() * sides) + 1);
  }

  const total = results.reduce((sum, value) => sum + value, 0);

  $("#dice-result").innerHTML = `
    <strong>${total}</strong>
    <small>Resultados: ${results.join(" + ")}</small>
  `;
}

function runTest() {
  const bonus = Number($("#test-bonus").value) || 0;
  const difficulty = Number($("#test-dt").value) || 0;
  const modifier = Number($("#test-mod").value) || 0;

  const roll = Math.floor(Math.random() * 10) + 1;

  const total = roll + bonus + modifier;

  const success = total >= difficulty;

  $("#test-result").innerHTML = `
    <strong>${total}</strong>
    <small>
      D10: ${roll} | Bônus: ${bonus} | Modificador: ${modifier}
    </small>
    <strong>${success ? "SUCESSO" : "FALHA"}</strong>
  `;
}

// =========================================================
// 11. EVENTOS DA INTERFACE
// =========================================================

function setup() {
  // Login e cadastro

  $("#auth-form")?.addEventListener("submit", authSubmit);

  $("#auth-toggle")?.addEventListener("click", toggleAuthMode);

  $("#logout-btn")?.addEventListener("click", logout);

  // Navegação

  $$(".nav-item[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.page);
    });
  });

  $$("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.goto);
    });
  });

  // Criar registros

  $$("[data-create]").forEach(button => {
    button.addEventListener("click", () => {
      openEditor(button.dataset.create);
    });
  });

  $("#quick-add")?.addEventListener("click", () => {
    if (TYPES[state.currentPage]) {
      openEditor(state.currentPage);
    } else {
      openEditor("characters");
    }
  });

  // Formulário de registros

  $("#record-form")?.addEventListener("submit", saveEditor);

  $("#dialog-close")?.addEventListener("click", closeEditor);

  $("#dialog-cancel")?.addEventListener("click", closeEditor);

  // Editar e excluir

  document.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");

    if (editButton) {
      openEditor(
        editButton.dataset.type,
        editButton.dataset.edit
      );
      return;
    }

    const deleteButton = event.target.closest("[data-delete]");

    if (deleteButton) {
      deleteRecord(
        deleteButton.dataset.type,
        deleteButton.dataset.delete
      );
    }
  });

  // Pesquisa

  Object.keys(TYPES).forEach(type => {
    $(`#search-${type}`)?.addEventListener("input", () => {
      renderList(type);
    });

    $(`#filter-${type}`)?.addEventListener("change", () => {
      renderList(type);
    });
  });

  // Dados

  $("#roll-btn")?.addEventListener("click", rollDice);

  $("#test-btn")?.addEventListener("click", runTest);
}

// =========================================================
// 12. INICIALIZAÇÃO
// =========================================================

async function boot() {
  try {
    setup();

    initializeSupabase();

    setAuthMessage("Conectando ao banco de dados...");

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {
      state.user = data.session.user;

      await afterLogin();
    } else {
      showAuth();
      setAuthMessage("Acesse sua conta ou crie um cadastro.");
    }

    supabaseClient.auth.onAuthStateChange(
      async (event, session) => {
        if (session && !state.user) {
          state.user = session.user;
          await afterLogin();
        }

        if (!session && state.user) {
          state.user = null;
          state.cloud = false;
          showAuth();
        }
      }
    );

  } catch (error) {
    console.error("Erro ao iniciar RED CORPORATION:", error);

    showAuth();

    setAuthMessage(
      "Erro ao iniciar: " + error.message
    );
  }
}

// =========================================================
// 13. CAPTURA DE ERROS
// =========================================================

window.addEventListener("error", event => {
  console.error("Erro no sistema:", event.error);
});

window.addEventListener("unhandledrejection", event => {
  console.error("Erro assíncrono:", event.reason);
});

// =========================================================
// INICIAR SISTEMA
// =========================================================

boot();
