
/* =========================================================
   RED CORPORATION 2.0
   NIGHT CITY DATABASE
   Aplicação principal
========================================================= */

// SUPABASE
const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const LOCAL_KEY = "redcorp_2_records";

let supabase = null;

const TYPES = {
  characters: {
    label: "Personagem",
    fields: [
      ["name", "Nome do personagem", "text", true],
      ["role", "Função / classe", "text"],
      ["handle", "Codinome", "text"],
      ["origin", "Origem / passado", "text"],
      ["stats", "Atributos", "text"],
      ["skills", "Perícias", "textarea"],
      ["weapons", "Armas e equipamentos", "textarea"],
      ["cyberware", "Cyberware instalado", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  campaigns: {
    label: "Campanha",
    fields: [
      ["name", "Nome da campanha", "text", true],
      ["status", "Status", "select", false,
        ["Planejamento", "Em andamento", "Concluída", "Pausada"]],
      ["gm", "Mestre", "text"],
      ["players", "Jogadores", "textarea"],
      ["summary", "Sinopse", "textarea"],
      ["notes", "Anotações / sessões", "textarea"]
    ]
  },

  library: {
    label: "Documento",
    fields: [
      ["name", "Título", "text", true],
      ["category", "Categoria", "select", false,
        ["NPC", "Local", "Missão", "Facção", "Lore", "Outro"]],
      ["tags", "Tags", "text"],
      ["content", "Conteúdo", "textarea"]
    ]
  },

  weapons: {
    label: "Item do arsenal",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false,
        ["Arma de fogo", "Corpo a corpo", "Explosivo", "Equipamento"]],
      ["system", "Sistema / origem", "select", false,
        ["Cyberpunk RED", "Cyberpunk 2077", "Homebrew"]],
      ["damage", "Dano", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição e efeitos", "textarea"]
    ]
  },

  cyberware: {
    label: "Implante",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false,
        ["Neural", "Óptico", "Esquelético", "Arma integrada", "Outro"]],
      ["system", "Sistema / origem", "select", false,
        ["Cyberpunk RED", "Cyberpunk 2077", "Homebrew"]],
      ["humanity", "Custo de humanidade", "text"],
      ["price", "Preço", "text"],
      ["slots", "Espaços / instalação", "text"],
      ["effects", "Efeitos e limitações", "textarea"]
    ]
  },

  vehicles: {
    label: "Veículo",
    fields: [
      ["name", "Nome", "text", true],
      ["type", "Tipo", "select", false,
        ["Carro", "Moto", "Caminhão", "Aeronave", "Outro"]],
      ["manufacturer", "Fabricante", "text"],
      ["speed", "Velocidade", "text"],
      ["price", "Preço", "text"],
      ["description", "Descrição / modificações", "textarea"]
    ]
  }
};

const state = {
  user: null,
  cloud: false,
  data: Object.fromEntries(
    Object.keys(TYPES).map(type => [type, []])
  ),
  editing: null
};

/* =========================================================
   INICIALIZAÇÃO DO SUPABASE
========================================================= */

function initializeSupabase() {
  try {
    if (
      !window.supabase ||
      typeof window.supabase.createClient !== "function"
    ) {
      console.error("Biblioteca Supabase não encontrada.");
      return false;
    }

    supabase = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY
    );

    console.log("RED CORPORATION: Supabase inicializado.");
    return true;

  } catch (error) {
    console.error("Falha ao inicializar Supabase:", error);
    supabase = null;
    return false;
  }
}

/* =========================================================
   UTILITÁRIOS
========================================================= */

function toast(message) {
  const element = $("#toast");
  if (!element) return;

  element.textContent = message;
  element.classList.add("show");

  setTimeout(() => {
    element.classList.remove("show");
  }, 2600);
}

function setAuthMessage(message) {
  const element = $("#auth-message");
  if (element) element.textContent = message;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return Date.now().toString(36) +
    Math.random().toString(36).slice(2);
}

/* =========================================================
   ARMAZENAMENTO LOCAL
========================================================= */

function localRead() {
  try {
    return JSON.parse(
      localStorage.getItem(LOCAL_KEY)
    ) || {};
  } catch (error) {
    console.error("Erro ao ler dados locais:", error);
    return {};
  }
}

function localWrite() {
  try {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify(state.data)
    );
  } catch (error) {
    console.error("Erro ao salvar dados locais:", error);
    toast("Não foi possível salvar neste navegador.");
  }
}

/* =========================================================
   INTERFACE DE AUTENTICAÇÃO
========================================================= */

function showAuth() {
  $("#auth-screen")?.classList.remove("hidden");
  $("#app")?.classList.add("hidden");
}

function showApp() {
  $("#auth-screen")?.classList.add("hidden");
  $("#app")?.classList.remove("hidden");

  if (!state.cloud) {
    const saved = localRead();

    Object.keys(TYPES).forEach(type => {
      state.data[type] = Array.isArray(saved[type])
        ? saved[type]
        : [];
    });
  }

  if ($("#user-label")) {
    $("#user-label").textContent =
      state.user ? "OPERADOR" : "OPERADOR LOCAL";
  }

  if ($("#user-email")) {
    $("#user-email").textContent =
      state.user?.email || "Dados neste navegador";
  }

  if ($("#connection-status")) {
    $("#connection-status").textContent =
      state.cloud ? "NUVEM CONECTADA" : "MODO LOCAL";
  }

  if ($("#today-label")) {
    $("#today-label").textContent =
      new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "medium"
      }).format(new Date());
  }

  renderAll();
}

function toggleAuthMode() {
  const button = $("#auth-submit");
  const toggle = $("#auth-toggle");

  if (!button || !toggle) {
    console.error("Elementos de autenticação não encontrados.");
    return;
  }

  const signup = button.dataset.mode !== "signup";

  button.dataset.mode = signup ? "signup" : "login";

  button.textContent = signup
    ? "CRIAR CONTA"
    : "ENTRAR NO SISTEMA";

  toggle.textContent = signup
    ? "Já tem conta? Entrar"
    : "Não tem conta? Criar cadastro";

  if ($("#auth-password")) {
    $("#auth-password").autocomplete =
      signup ? "new-password" : "current-password";
  }

  setAuthMessage(
    signup
      ? "Preencha os campos para criar sua conta."
      : "Entre com sua conta."
  );

  console.log("Modo de autenticação:", signup ? "Cadastro" : "Login");
}

/* =========================================================
   LOGIN E CADASTRO
========================================================= */

async function authSubmit(event) {
  event.preventDefault();

  const email = $("#auth-email")?.value.trim() || "";
  const password = $("#auth-password")?.value || "";

  const button = $("#auth-submit");
  const mode = button?.dataset.mode || "login";

  if (!email || !password) {
    setAuthMessage("Preencha o e-mail e a senha.");
    return;
  }

  if (password.length < 6) {
    setAuthMessage("A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  if (!supabase) {
    setAuthMessage(
      "Não foi possível conectar ao Supabase. " +
      "Verifique sua conexão e recarregue a página."
    );

    console.error("Tentativa de autenticação sem Supabase.");
    return;
  }

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "CONECTANDO...";
    }

    setAuthMessage("Conectando à RED CORPORATION...");

    let result;

    if (mode === "signup") {
      result = await supabase.auth.signUp({
        email,
        password
      });
    } else {
      result = await supabase.auth.signInWithPassword({
        email,
        password
      });
    }

    if (result.error) {
      console.error("Erro Supabase:", result.error);
      setAuthMessage("Erro: " + result.error.message);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setAuthMessage(
        "Cadastro realizado! Verifique seu e-mail para confirmar a conta."
      );
      return;
    }

    if (!result.data.user) {
      setAuthMessage("Não foi possível identificar sua conta.");
      return;
    }

    state.user = result.data.user;
    state.cloud = true;

    await loadCloud();
    showApp();

    toast(
      mode === "signup"
        ? "Conta criada com sucesso!"
        : "Login realizado com sucesso!"
    );

  } catch (error) {
    console.error("Erro na autenticação:", error);

    setAuthMessage(
      "Falha na conexão: " +
      (error.message || "erro desconhecido")
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent =
        button.dataset.mode === "signup"
          ? "CRIAR CONTA"
          : "ENTRAR NO SISTEMA";
    }
  }
}

/* =========================================================
   SAIR DA CONTA
========================================================= */

async function logout() {
  try {
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch (error) {
    console.error("Erro ao encerrar sessão:", error);
  }

  state.user = null;
  state.cloud = false;

  state.data = Object.fromEntries(
    Object.keys(TYPES).map(type => [type, []])
  );

  showAuth();
  setAuthMessage("Sessão encerrada.");
}

/* =========================================================
   BANCO DE DADOS NA NUVEM
========================================================= */

async function loadCloud() {
  if (!supabase || !state.user) return;

  const { data, error } = await supabase
    .from("user_records")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Erro ao carregar registros:", error);
    toast("Erro ao carregar dados: " + error.message);
    throw error;
  }

  state.data = Object.fromEntries(
    Object.keys(TYPES).map(type => [type, []])
  );

  (data || []).forEach(row => {
    if (state.data[row.record_type]) {
      state.data[row.record_type].push({
        id: row.id,
        ...row.payload,
        updated_at: row.updated_at
      });
    }
  });
}

async function persist(record, type, mode) {
  if (state.cloud && supabase && state.user) {
    let result;

    if (mode === "delete") {
      result = await supabase
        .from("user_records")
        .delete()
        .eq("id", record.id);

    } else {
      const payload = { ...record };

      delete payload.id;
      delete payload.updated_at;

      if (mode === "update") {
        result = await supabase
          .from("user_records")
          .update({
            payload,
            updated_at: new Date().toISOString()
          })
          .eq("id", record.id);

      } else {
        result = await supabase
          .from("user_records")
          .insert({
            user_id: state.user.id,
            record_type: type,
            payload
          });
      }
    }

    if (result.error) {
      throw result.error;
    }

    await loadCloud();

  } else {
    localWrite();
  }
}

/* =========================================================
   DASHBOARD
========================================================= */

function renderDashboard() {
  const counters = {
    "#stat-characters": "characters",
    "#stat-campaigns": "campaigns",
    "#stat-weapons": "weapons",
    "#stat-cyberware": "cyberware"
  };

  Object.entries(counters).forEach(([selector, type]) => {
    const element = $(selector);
    if (element) {
      element.textContent = state.data[type].length;
    }
  });

  const recent = Object.entries(state.data)
    .flatMap(([type, rows]) =>
      rows.map(record => ({ ...record, _type: type }))
    )
    .sort((a, b) =>
      (b.updated_at || "").localeCompare(a.updated_at || "")
    )
    .slice(0, 5);

  const recentList = $("#recent-list");
  if (!recentList) return;

  recentList.innerHTML = recent.length
    ? recent.map(record => `
        <div class="recent-row">
          <b>${escapeHtml(record.name)}</b>
          <span>${escapeHtml(TYPES[record._type].label)}</span>
        </div>
      `).join("")
    : '<p class="empty">Nenhuma atividade registrada ainda.</p>';
}

/* =========================================================
   LISTAGEM DE REGISTROS
========================================================= */

function renderList(type) {
  const list = $("#list-" + type);
  if (!list) return;

  const query = ($("#search-" + type)?.value || "").toLowerCase();

  let filter = "";

  if (type === "weapons") {
    filter = $("#filter-weapons")?.value || "";
  }

  if (type === "cyberware") {
    filter = $("#filter-cyberware")?.value || "";
  }

  const rows = state.data[type].filter(record => {
    const content = `
      ${record.name || ""}
      ${record.description || ""}
      ${record.content || ""}
      ${record.summary || ""}
      ${record.category || ""}
    `.toLowerCase();

    return content.includes(query) &&
      (!filter || record.category === filter);
  });

  const count = $("#count-" + type);

  if (count) {
    count.textContent = `${rows.length} registros`;
  }

  list.innerHTML = rows.length
    ? rows.map(record => `
        <article class="record-card">
          <div class="record-meta">
            ${escapeHtml(
              record.category ||
              record.role ||
              record.status ||
              TYPES[type].label
            )}
            ${record.system
              ? " // " + escapeHtml(record.system)
              : ""}
          </div>

          <h4>${escapeHtml(record.name)}</h4>

          <p>${escapeHtml(
            record.description ||
            record.content ||
            record.summary ||
            record.effects ||
            record.notes ||
            record.handle ||
            "Registro cadastrado."
          )}</p>

          <div class="record-actions">
            <button
              class="btn outline"
              data-edit="${type}:${record.id}"
              type="button"
            >EDITAR</button>

            <button
              class="btn outline"
              data-delete="${type}:${record.id}"
              type="button"
            >EXCLUIR</button>
          </div>
        </article>
      `).join("")
    : `
      <div class="panel empty">
        Nenhum registro encontrado.
        Use o botão acima para adicionar.
      </div>
    `;
}

function renderAll() {
  Object.keys(TYPES).forEach(renderList);
  renderDashboard();
}

/* =========================================================
   FORMULÁRIOS DE REGISTRO
========================================================= */

function fieldMarkup(field, value = "") {
  const [key, label, type, required, options] = field;

  let input = "";

  if (type === "textarea") {
    input = `
      <textarea
        name="${key}"
        placeholder="${escapeHtml(label)}"
      >${escapeHtml(value || "")}</textarea>
    `;

  } else if (type === "select") {
    input = `
      <select name="${key}">
        ${(options || []).map(option => `
          <option
            value="${escapeHtml(option)}"
            ${value === option ? "selected" : ""}
          >${escapeHtml(option)}</option>
        `).join("")}
      </select>
    `;

  } else {
    input = `
      <input
        name="${key}"
        type="${type || "text"}"
        value="${escapeHtml(value || "")}"
        placeholder="${escapeHtml(label)}"
        ${required ? "required" : ""}
      >
    `;
  }

  return `
    <label class="${type === "textarea" ? "wide" : ""}">
      ${escapeHtml(label)}
      ${input}
    </label>
  `;
}

function openEditor(type, id = null) {
  const schema = TYPES[type];

  if (!schema) return;

  const old = id
    ? state.data[type].find(record => record.id === id)
    : {};

  if (id && !old) {
    toast("Registro não encontrado.");
    return;
  }

  state.editing = { type, id };

  $("#dialog-title").textContent = id
    ? "Editar registro"
    : `Novo ${schema.label.toLowerCase()}`;

  $("#dialog-eyebrow").textContent =
    `DATABASE ENTRY // ${type.toUpperCase()}`;

  $("#dialog-fields").innerHTML =
    schema.fields.map(field =>
      fieldMarkup(field, old?.[field[0]])
    ).join("");

  $("#dialog-error").textContent = "";

  $("#record-dialog").showModal();
}

async function saveEditor(event) {
  event.preventDefault();

  if (!state.editing) return;

  const { type, id } = state.editing;

  const form = new FormData($("#record-form"));
  const record = Object.fromEntries(form.entries());

  record.name = record.name?.trim();

  if (!record.name) {
    $("#dialog-error").textContent = "O nome é obrigatório.";
    return;
  }

  try {
    if (id) {
      const index = state.data[type].findIndex(
        item => item.id === id
      );

      record.id = id;
      record.updated_at = new Date().toISOString();

      state.data[type][index] = record;

      await persist(record, type, "update");

    } else {
      record.id = createId();
      record.updated_at = new Date().toISOString();

      state.data[type].unshift(record);

      await persist(record, type, "insert");
    }

    $("#record-dialog").close();

    renderAll();
    toast("Registro salvo com sucesso!");

  } catch (error) {
    console.error("Erro ao salvar registro:", error);

    $("#dialog-error").textContent =
      error.message || "Erro ao salvar registro.";
  }
}

/* =========================================================
   EXCLUIR REGISTROS
========================================================= */

async function deleteRecord(type, id) {
  if (!confirm("Excluir este registro permanentemente?")) {
    return;
  }

  const old = state.data[type].find(
    record => record.id === id
  );

  if (!old) return;

  const previous = [...state.data[type]];

  state.data[type] = state.data[type].filter(
    record => record.id !== id
  );

  try {
    await persist(old, type, "delete");
    renderAll();
    toast("Registro excluído.");

  } catch (error) {
    state.data[type] = previous;

    console.error("Erro ao excluir:", error);
    renderAll();

    toast("Falha ao excluir: " + error.message);
  }
}

/* =========================================================
   NAVEGAÇÃO
========================================================= */

function navigate(page) {
  $$(".nav-item[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  $$(".page").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === "page-" + page
    );
  });

  const names = {
    dashboard: "Central de operações",
    characters: "Personagens",
    campaigns: "Campanhas",
    library: "Biblioteca",
    arsenal: "Arsenal",
    cyberware: "Cyberware",
    vehicles: "Veículos",
    dice: "Dados & Testes"
  };

  if ($("#page-title")) {
    $("#page-title").textContent = names[page] || "Central";
  }

  if ($("#breadcrumb")) {
    $("#breadcrumb").textContent =
      "NIGHT CITY / " + (page || "CENTRAL").toUpperCase();
  }
}

/* =========================================================
   DADOS E TESTES
========================================================= */

function roll(quantity, sides) {
  return Array.from(
    { length: quantity },
    () => Math.floor(Math.random() * sides) + 1
  );
}

function rollDice() {
  const quantity = Number($("#dice-qty")?.value || 1);
  const sides = Number($("#dice-type")?.value || 10);

  const results = roll(quantity, sides);

  $("#dice-result").innerHTML =
    results.map(number => `<span>${number}</span>`).join("") +
    `<b>= ${results.reduce((a, b) => a + b, 0)}</b>`;
}

function runTest() {
  const result = roll(1, 10)[0];

  const bonus = Number($("#test-bonus")?.value || 0);
  const modifier = Number($("#test-mod")?.value || 0);
  const difficulty = Number($("#test-dt")?.value || 0);

  const total = result + bonus + modifier;

  $("#test-result").textContent =
    `D10 ${result} + bônus ${bonus} + modificador ${modifier} ` +
    `= ${total} // ${total >= difficulty ? "SUCESSO" : "FALHA"} ` +
    `(DT ${difficulty})`;
}

/* =========================================================
   EVENTOS DA INTERFACE
========================================================= */

function setup() {
  console.log("RED CORPORATION: configurando interface.");

  const authForm = $("#auth-form");

  if (authForm) {
    authForm.addEventListener("submit", authSubmit);
  } else {
    console.error("Formulário de autenticação não encontrado.");
  }

  $("#auth-toggle")?.addEventListener(
    "click",
    toggleAuthMode
  );

  $("#logout-btn")?.addEventListener(
    "click",
    logout
  );

  $("#main-nav")?.addEventListener("click", event => {
    const button = event.target.closest("[data-page]");

    if (button) {
      navigate(button.dataset.page);
    }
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
    openEditor("characters");
  });

  $("#dialog-close")?.addEventListener("click", () => {
    $("#record-dialog").close();
  });

  $("#dialog-cancel")?.addEventListener("click", () => {
    $("#record-dialog").close();
  });

  $("#record-form")?.addEventListener(
    "submit",
    saveEditor
  );

  document.body.addEventListener("click", event => {
    const edit = event.target.closest("[data-edit]");
    const remove = event.target.closest("[data-delete]");

    if (edit) {
      const [type, id] = edit.dataset.edit.split(":");
      openEditor(type, id);
    }

    if (remove) {
      const [type, id] = remove.dataset.delete.split(":");
      deleteRecord(type, id);
    }
  });

  Object.keys(TYPES).forEach(type => {
    $("#search-" + type)?.addEventListener(
      "input",
      () => renderList(type)
    );
  });

  $("#filter-weapons")?.addEventListener(
    "change",
    () => renderList("weapons")
  );

  $("#filter-cyberware")?.addEventListener(
    "change",
    () => renderList("cyberware")
  );

  $("#roll-btn")?.addEventListener("click", rollDice);

  $("#test-btn")?.addEventListener("click", runTest);
}

/* =========================================================
   INICIALIZAÇÃO DO SISTEMA
========================================================= */

async function boot() {
  console.log("RED CORPORATION 2.0 iniciando...");

  // Configura os botões mesmo se a nuvem falhar.
  setup();

  const connected = initializeSupabase();

  if (!connected) {
    if ($("#connection-status")) {
      $("#connection-status").textContent =
        "SUPABASE INDISPONÍVEL";
    }

    setAuthMessage(
      "Sistema iniciado, mas a conexão com o Supabase falhou. " +
      "Confira sua internet e tente atualizar a página."
    );

    console.error(
      "A interface foi iniciada sem conexão com o Supabase."
    );

    return;
  }

  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    if (data.session) {
      state.user = data.session.user;
      state.cloud = true;

      await loadCloud();
      showApp();

    } else {
      showAuth();

      if ($("#connection-status")) {
        $("#connection-status").textContent =
          "SUPABASE DISPONÍVEL";
      }

      setAuthMessage("Acesso protegido. Entre ou crie sua conta.");
    }

    supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session && !state.user) {
          state.user = session.user;
          state.cloud = true;

          try {
            await loadCloud();
            showApp();
          } catch (error) {
            console.error("Erro ao carregar sessão:", error);
          }
        }

        if (!session && state.user) {
          state.user = null;
          state.cloud = false;
          showAuth();
        }
      }
    );

    console.log("RED CORPORATION iniciada com sucesso.");

  } catch (error) {
    console.error("Erro ao iniciar o sistema:", error);

    setAuthMessage(
      "Erro ao iniciar: " + (error.message || "erro desconhecido")
    );

    if ($("#connection-status")) {
      $("#connection-status").textContent =
        "ERRO DE CONEXÃO";
    }
  }
}

// Captura erros que antes poderiam ficar invisíveis.
window.addEventListener("error", event => {
  console.error("Erro JavaScript:", event.message);
});

window.addEventListener("unhandledrejection", event => {
  console.error("Erro de execução:", event.reason);
});

// Inicia a aplicação.
boot();
