
/* =========================================================
   RED CORPORATION 2.0
   NIGHT CITY DATABASE — APP PRINCIPAL
========================================================= */

"use strict";

// =========================================================
// 1. SUPABASE
// =========================================================

const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";

let supabaseClient = null;

// =========================================================
// 2. ESTADO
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
    fields: [
      ["name", "Nome", "text", true],
      ["role", "Classe / Função", "text"],
      ["level", "Nível", "text"],
      ["stats", "Atributos", "text"],
      ["description", "História / Descrição", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  campaigns: {
    title: "Campanha",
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
    fields: [
      ["name", "Título", "text", true],
      ["category", "Categoria", "text"],
      ["content", "Conteúdo", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  weapons: {
    title: "Item do arsenal",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false, ["Arma de fogo", "Corpo a corpo", "Explosivo", "Equipamento"]],
      ["damage", "Dano", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  cyberware: {
    title: "Implante",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false, ["Neural", "Óptico", "Esquelético", "Arma integrada", "Outro"]],
      ["humanity", "Custo de humanidade", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"],
      ["notes", "Observações", "textarea"]
    ]
  },

  vehicles: {
    title: "Veículo",
    fields: [
      ["name", "Nome", "text", true],
      ["manufacturer", "Fabricante", "text"],
      ["type", "Tipo", "text"],
      ["speed", "Velocidade", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição", "textarea"]
    ]
  }
};

// =========================================================
// 3. ATALHOS E UTILITÁRIOS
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

function generateId() {
  return crypto.randomUUID();
}

function setAuthMessage(message) {
  const element = $("#auth-message");
  if (element) element.textContent = message;
}

function toast(message) {
  const element = $("#toast");
  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

function setButtonLoading(loading) {
  const button = $("#auth-submit");
  if (!button) return;

  button.disabled = loading;

  if (loading) {
    button.textContent = "CONECTANDO...";
  } else {
    button.textContent =
      state.authMode === "register"
        ? "CRIAR CONTA"
        : "ENTRAR NO SISTEMA";
  }
}

// =========================================================
// 4. INICIALIZAÇÃO DO SUPABASE
// =========================================================

function initializeSupabase() {
  if (!window.supabase) {
    throw new Error(
      "A biblioteca do Supabase não carregou. Verifique sua conexão."
    );
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
}

// =========================================================
// 5. LOGIN E CADASTRO
// =========================================================

function toggleAuthMode() {
  state.authMode =
    state.authMode === "login" ? "register" : "login";

  const toggle = $("#auth-toggle");
  const password = $("#auth-password");

  if (state.authMode === "register") {
    $("#auth-submit").textContent = "CRIAR CONTA";

    if (toggle) {
      toggle.textContent = "Já possui conta? Entrar";
    }

    if (password) {
      password.autocomplete = "new-password";
    }

    setAuthMessage(
      "Crie sua conta para acessar a RED CORPORATION."
    );

  } else {
    $("#auth-submit").textContent = "ENTRAR NO SISTEMA";

    if (toggle) {
      toggle.textContent = "Não tem conta? Criar cadastro";
    }

    if (password) {
      password.autocomplete = "current-password";
    }

    setAuthMessage(
      "Entre com seu e-mail e sua senha."
    );
  }
}

async function authSubmit(event) {
  event.preventDefault();

  if (!supabaseClient) {
    setAuthMessage("Erro: conexão com Supabase indisponível.");
    return;
  }

  const email = $("#auth-email")?.value.trim();
  const password = $("#auth-password")?.value;

  if (!email || !password) {
    setAuthMessage("Preencha o e-mail e a senha.");
    return;
  }

  if (password.length < 6) {
    setAuthMessage("A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  setButtonLoading(true);
  setAuthMessage("Verificando credenciais...");

  try {
    if (state.authMode === "register") {
      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password
      });

      if (error) throw error;

      if (data.session && data.user) {
        state.user = data.user;
        await afterLogin();

      } else {
        setAuthMessage(
          "Cadastro realizado! Verifique seu e-mail para confirmar a conta. Depois volte e entre."
        );
      }

    } else {
      const { data, error } =
        await supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) throw error;

      if (!data.session || !data.user) {
        throw new Error(
          "O Supabase não retornou uma sessão. Verifique a confirmação do e-mail."
        );
      }

      state.user = data.user;

      await afterLogin();
    }

  } catch (error) {
    console.error("Erro de autenticação:", error);

    setAuthMessage(
      traduzirErro(error.message)
    );

  } finally {
    setButtonLoading(false);
  }
}

function traduzirErro(message) {
  const text = String(message || "");

  if (text.includes("Invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }

  if (text.includes("Email not confirmed")) {
    return "Confirme seu e-mail antes de entrar.";
  }

  if (text.includes("User already registered")) {
    return "Essa conta já existe. Tente entrar.";
  }

  if (text.includes("Password should be")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }

  if (text.includes("Failed to fetch")) {
    return "Não foi possível conectar. Verifique sua internet.";
  }

  return "Erro: " + text;
}

async function logout() {
  if (!supabaseClient) return;

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    toast("Erro ao encerrar sessão: " + error.message);
    return;
  }

  state.user = null;
  state.cloud = false;

  showAuth();
  toast("Sessão encerrada.");
}

// =========================================================
// 6. TELAS
// =========================================================

function showAuth() {
  $("#auth-screen")?.classList.remove("hidden");
  $("#app")?.classList.add("hidden");
}

function showApp() {
  $("#auth-screen")?.classList.add("hidden");
  $("#app")?.classList.remove("hidden");

  if (state.user) {
    const email = state.user.email || "Operador";

    if ($("#user-email")) {
      $("#user-email").textContent = email;
    }

    if ($("#user-label")) {
      $("#user-label").textContent = email.split("@")[0];
    }
  }

  if ($("#connection-status")) {
    $("#connection-status").textContent =
      state.cloud ? "SUPABASE CONECTADO" : "DESCONECTADO";
  }

  if ($("#today-label")) {
    $("#today-label").textContent =
      new Date().toLocaleDateString("pt-BR");
  }

  renderAll();
}

// =========================================================
// 7. ENTRADA NO SISTEMA
// =========================================================

async function afterLogin() {
  state.cloud = true;

  await loadCloud();

  showApp();

  toast("Acesso autorizado. Bem-vindo à Night City.");
}

// =========================================================
// 8. BANCO DE DADOS
// =========================================================

async function loadCloud() {
  if (!state.user || !supabaseClient) return;

  const { data, error } = await supabaseClient
    .from("user_records")
    .select("*")
    .eq("user_id", state.user.id);

  if (error) {
    console.error("Erro ao carregar dados:", error);
    throw new Error(
      "Não foi possível carregar seus registros: " + error.message
    );
  }

  Object.keys(state.records).forEach(type => {
    state.records[type] = [];
  });

  (data || []).forEach(row => {
    const type = row.record_type;

    if (state.records[type]) {
      state.records[type].push({
        ...row.payload,
        id: row.id
      });
    }
  });
}

async function persist(type, record) {
  if (!state.user) {
    throw new Error("Você precisa estar conectado.");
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

  if (error) throw error;
}

async function deleteCloud(type, id) {
  const { error } = await supabaseClient
    .from("user_records")
    .delete()
    .eq("id", id)
    .eq("user_id", state.user.id)
    .eq("record_type", type);

  if (error) throw error;
}

// =========================================================
// 9. NAVEGAÇÃO
// =========================================================

const PAGE_NAMES = {
  dashboard: "Central de operações",
  characters: "Personagens",
  campaigns: "Campanhas",
  library: "Biblioteca",
  arsenal: "Arsenal",
  cyberware: "Cyberware",
  vehicles: "Veículos",
  dice: "Dados & Testes"
};

const PAGE_TYPES = {
  characters: "characters",
  campaigns: "campaigns",
  library: "library",
  arsenal: "weapons",
  cyberware: "cyberware",
  vehicles: "vehicles"
};

function navigate(page) {
  if (!PAGE_NAMES[page]) return;

  state.currentPage = page;

  $$(".nav-item[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  $$(".page").forEach(section => {
    section.classList.remove("active");
  });

  $(`#page-${page}`)?.classList.add("active");

  if ($("#page-title")) {
    $("#page-title").textContent = PAGE_NAMES[page];
  }

  if ($("#breadcrumb")) {
    $("#breadcrumb").textContent =
      "NIGHT CITY / " + PAGE_NAMES[page].toUpperCase();
  }

  renderAll();
}

// =========================================================
// 10. DASHBOARD
// =========================================================

function renderDashboard() {
  const values = {
    "stat-characters": state.records.characters.length,
    "stat-campaigns": state.records.campaigns.length,
    "stat-weapons": state.records.weapons.length,
    "stat-cyberware": state.records.cyberware.length
  };

  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  const recent = [];

  Object.entries(state.records).forEach(([type, records]) => {
    records.forEach(record => {
      recent.push({
        ...record,
        type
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
    .slice(-8)
    .reverse()
    .map(record => `
      <div class="recent-item">
        <strong>${escapeHtml(record.name || "Sem nome")}</strong>
        <span>${escapeHtml(TYPES[record.type].title)}</span>
      </div>
    `)
    .join("");
}

// =========================================================
// 11. LISTAGENS
// =========================================================

function renderList(type) {
  const container = $(`#list-${type}`);
  if (!container) return;

  const search =
    $(`#search-${type}`)?.value.toLowerCase() || "";

  const filter =
    $(`#filter-${type}`)?.value || "";

  let records = state.records[type] || [];

  records = records.filter(record => {
    const content = JSON.stringify(record).toLowerCase();

    return content.includes(search) &&
      (!filter || record.category === filter);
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
        "Sem descrição."
      )}</p>

      <div class="record-actions">
        <button class="btn outline"
          data-edit="${escapeHtml(record.id)}"
          data-type="${type}">
          EDITAR
        </button>

        <button class="btn outline"
          data-delete="${escapeHtml(record.id)}"
          data-type="${type}">
          EXCLUIR
        </button>
      </div>
    </article>
  `).join("");
}

function renderAll() {
  renderDashboard();

  Object.keys(TYPES).forEach(type => {
    renderList(type);
  });
}

// =========================================================
// 12. FORMULÁRIOS
// =========================================================

function fieldMarkup(field, value = "") {
  const [name, label, type, required, options] = field;

  const requiredAttr = required ? "required" : "";

  if (type === "textarea") {
    return `
      <label>
        ${escapeHtml(label)}
        <textarea name="${name}" ${requiredAttr} rows="4">${escapeHtml(value)}</textarea>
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
            <option value="${escapeHtml(option)}"
              ${value === option ? "selected" : ""}>
              ${escapeHtml(option)}
            </option>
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
    ? state.records[type].find(item => item.id === id)
    : null;

  $("#dialog-title").textContent =
    existing ? `Editar ${TYPES[type].title}` : `Novo ${TYPES[type].title}`;

  $("#dialog-eyebrow").textContent =
    `DATABASE / ${TYPES[type].title.toUpperCase()}`;

  $("#dialog-error").textContent = "";

  $("#dialog-fields").innerHTML =
    TYPES[type].fields.map(field => {
      return fieldMarkup(
        field,
        existing?.[field[0]] || ""
      );
    }).join("");

  const dialog = $("#record-dialog");

  if (dialog && !dialog.open) {
    dialog.showModal();
  }
}

function closeEditor() {
  const dialog = $("#record-dialog");

  if (dialog?.open) {
    dialog.close();
  }

  state.editingId = null;
  state.editingType = null;
}

async function saveEditor(event) {
  event.preventDefault();

  const type = state.editingType;

  if (!type || !TYPES[type]) return;

  const formData = new FormData(event.currentTarget);

  const record = {
    id: state.editingId || generateId(),
    created_at: new Date().toISOString()
  };

  TYPES[type].fields.forEach(field => {
    record[field[0]] = formData.get(field[0]) || "";
  });

  try {
    await persist(type, record);

    const index = state.records[type].findIndex(
      item => item.id === record.id
    );

    if (index >= 0) {
      state.records[type][index] = record;
    } else {
      state.records[type].push(record);
    }

    closeEditor();
    renderAll();
    toast("Registro salvo com sucesso.");

  } catch (error) {
    console.error(error);

    $("#dialog-error").textContent =
      error.message || "Erro ao salvar.";
  }
}

// =========================================================
// 13. EXCLUIR REGISTROS
// =========================================================

async function deleteRecord(type, id) {
  const record = state.records[type]?.find(
    item => item.id === id
  );

  if (!record) return;

  if (!confirm(`Deseja excluir "${record.name}"?`)) {
    return;
  }

  try {
    await deleteCloud(type, id);

    state.records[type] = state.records[type].filter(
      item => item.id !== id
    );

    renderAll();
    toast("Registro excluído.");

  } catch (error) {
    console.error(error);
    toast("Erro ao excluir: " + error.message);
  }
}

// =========================================================
// 14. DADOS
// =========================================================

function rollDice() {
  const quantity = Number($("#dice-qty")?.value || 1);
  const sides = Number($("#dice-type")?.value || 10);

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
  const bonus = Number($("#test-bonus")?.value || 0);
  const difficulty = Number($("#test-dt")?.value || 0);
  const modifier = Number($("#test-mod")?.value || 0);

  const roll = Math.floor(Math.random() * 10) + 1;
  const total = roll + bonus + modifier;

  $("#test-result").innerHTML = `
    <strong>${total}</strong>
    <small>D10: ${roll} | Bônus: ${bonus} | Modificador: ${modifier}</small>
    <strong>${total >= difficulty ? "SUCESSO" : "FALHA"}</strong>
  `;
}

// =========================================================
// 15. EVENTOS
// =========================================================

function setup() {
  $("#auth-form")?.addEventListener("submit", authSubmit);

  $("#auth-toggle")?.addEventListener("click", toggleAuthMode);

  $("#logout-btn")?.addEventListener("click", logout);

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

  $$("[data-create]").forEach(button => {
    button.addEventListener("click", () => {
      openEditor(button.dataset.create);
    });
  });

  $("#quick-add")?.addEventListener("click", () => {
    const type = PAGE_TYPES[state.currentPage];

    openEditor(type || "characters");
  });

  $("#record-form")?.addEventListener("submit", saveEditor);

  $("#dialog-close")?.addEventListener("click", closeEditor);

  $("#dialog-cancel")?.addEventListener("click", closeEditor);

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

  Object.keys(TYPES).forEach(type => {
    $(`#search-${type}`)?.addEventListener("input", () => {
      renderList(type);
    });

    $(`#filter-${type}`)?.addEventListener("change", () => {
      renderList(type);
    });
  });

  $("#roll-btn")?.addEventListener("click", rollDice);

  $("#test-btn")?.addEventListener("click", runTest);
}

// =========================================================
// 16. INICIALIZAÇÃO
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

      setAuthMessage(
        "Entre com sua conta ou crie um cadastro."
      );
    }

    supabaseClient.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT") {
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
// 17. CAPTURA DE ERROS
// =========================================================

window.addEventListener("error", event => {
  console.error("Erro JavaScript:", event.error);
});

window.addEventListener("unhandledrejection", event => {
  console.error("Erro assíncrono:", event.reason);
});

// =========================================================
// INICIAR
// =========================================================

boot();
