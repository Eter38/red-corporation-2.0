
/* =========================================================
   RED CORPORATION 2.0 — SISTEMA PRINCIPAL
   Cyberpunk RED | Supabase
========================================================= */

const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";

const $ = (selector) => document.querySelector(selector);

const state = {
  client: null,
  user: null,
  records: [],
  page: "dashboard",
  editing: null,
  authMode: "login"
};

/* =========================================================
   ESTRUTURA DOS REGISTROS
========================================================= */

const TYPES = {
  characters: {
    title: "Personagem",
    fields: [
      ["section", "IDENTIFICAÇÃO"],
      ["name", "Nome do personagem", "text", true],
      ["player", "Jogador", "text"],
      ["role", "Função", "select", false, [
        "Solo", "Netrunner", "Tech", "Medtech", "Media",
        "Exec", "Lawman", "Fixer", "Nomad", "Rockerboy"
      ]],
      ["level", "NEX / Nível / Progressão", "text"],
      ["age", "Idade", "number"],
      ["pronouns", "Pronomes", "text"],
      ["origin", "Origem", "text"],
      ["style", "Aparência", "textarea"],
      ["personality", "Personalidade", "textarea"],
      ["motivation", "Motivação", "textarea"],
      ["reputation", "Reputação", "text"],

      ["section", "ATRIBUTOS"],
      ["int", "INT — Inteligência", "number"],
      ["ref", "REF — Reflexos", "number"],
      ["dex", "DEX — Destreza", "number"],
      ["tech", "TECH — Técnica", "number"],
      ["cool", "COOL — Frieza", "number"],
      ["will", "WILL — Vontade", "number"],
      ["luck", "LUCK — Sorte", "number"],
      ["move", "MOVE — Movimento", "number"],
      ["body", "BODY — Corpo", "number"],
      ["emp", "EMP — Empatia", "number"],

      ["section", "COMBATE E SOBREVIVÊNCIA"],
      ["hp", "Pontos de vida atuais", "number"],
      ["hpmax", "Pontos de vida máximos", "number"],
      ["serious", "Ferimentos / Condição física", "textarea"],
      ["deathsave", "Teste de morte", "number"],
      ["armorhead", "Armadura da cabeça", "text"],
      ["armorbody", "Armadura do corpo", "text"],
      ["armor", "Armadura adicional / Anotações", "text"],

      ["section", "HUMANIDADE E IMPLANTES"],
      ["humanity", "Humanidade atual", "number"],
      ["humanitymax", "Humanidade máxima", "number"],
      ["cyberware", "Cyberware instalado", "textarea"],

      ["section", "EQUIPAMENTOS"],
      ["weapon", "Armas e equipamentos (registro antigo)", "textarea"],
      ["weapons", "Arsenal e armas equipadas", "textarea"],
      ["inventory", "Inventário", "textarea"],
      ["clothing", "Roupas e acessórios", "textarea"],
      ["money", "Eurodólares (eb)", "number"],

      ["section", "PERÍCIAS"],
      ["skills", "Perícias e níveis", "textarea"],

      ["section", "HISTÓRICO E RELACIONAMENTOS"],
      ["lifepath", "Caminho de vida", "textarea"],
      ["background", "História do personagem", "textarea"],
      ["friends", "Amigos e contatos", "textarea"],
      ["enemies", "Inimigos e rivais", "textarea"],
      ["family", "Família", "textarea"],
      ["goals", "Objetivos", "textarea"],
      ["trauma", "Traumas e acontecimentos marcantes", "textarea"],

      ["section", "ANOTAÇÕES"],
      ["notes", "Anotações gerais", "textarea"]
    ]
  },

  campaigns: {
    title: "Campanha",
    fields: [
      ["name", "Nome da campanha", "text", true],
      ["master", "Mestre", "text"],
      ["system", "Sistema", "text"],
      ["status", "Status", "select", false, [
        "Em andamento", "Pausada", "Concluída"
      ]],
      ["players", "Jogadores", "textarea"],
      ["description", "Descrição", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  library: {
    title: "Documento",
    fields: [
      ["name", "Título", "text", true],
      ["category", "Categoria", "select", false, [
        "NPC", "Local", "Facção", "Missão",
        "História", "Pista", "Outro"
      ]],
      ["summary", "Resumo", "textarea"],
      ["content", "Conteúdo", "textarea"],
      ["notes", "Anotações", "textarea"]
    ]
  },

  weapons: {
    title: "Item do arsenal",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false, [
        "Arma de fogo", "Corpo a corpo", "Explosivo", "Equipamento"
      ]],
      ["damage", "Dano", "text"],
      ["range", "Alcance", "text"],
      ["ammo", "Munição", "text"],
      ["price", "Preço (eb)", "number"],
      ["description", "Descrição", "textarea"]
    ]
  },

  cyberware: {
    title: "Implante",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Categoria", "select", false, [
        "Neural", "Óptico", "Esquelético", "Arma integrada", "Outro"
      ]],
      ["humanity_cost", "Custo de humanidade", "text"],
      ["price", "Preço (eb)", "number"],
      ["description", "Descrição", "textarea"]
    ]
  },

  vehicles: {
    title: "Veículo",
    fields: [
      ["name", "Nome", "text", true],
      ["category", "Tipo", "select", false, [
        "Carro", "Moto", "Caminhão", "Aéreo", "Outro"
      ]],
      ["speed", "Velocidade", "text"],
      ["armor", "Blindagem", "text"],
      ["price", "Preço (eb)", "number"],
      ["description", "Descrição", "textarea"]
    ]
  }
};

/* =========================================================
   UTILITÁRIOS
========================================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function notify(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2800);
}

function setAuthMessage(message) {
  const el = $("#auth-message");
  if (el) el.textContent = message;
}

/* =========================================================
   SUPABASE
========================================================= */

function initializeSupabase() {
  if (!window.supabase?.createClient) {
    throw new Error("Biblioteca do Supabase não foi carregada.");
  }

  state.client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
}

function showApp() {
  $("#auth-screen")?.classList.add("hidden");
  $("#app")?.classList.remove("hidden");

  if ($("#user-email")) {
    $("#user-email").textContent = state.user?.email || "";
  }

  if ($("#user-label")) {
    $("#user-label").textContent =
      state.user?.email?.split("@")[0] || "Operador";
  }

  if ($("#connection-status")) {
    $("#connection-status").textContent = "SUPABASE CONECTADO";
  }

  renderAll();
}

function showAuth() {
  $("#app")?.classList.add("hidden");
  $("#auth-screen")?.classList.remove("hidden");
}

async function loadCloud() {
  const { data, error } = await state.client
    .from("user_records")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  state.records = data || [];
}

async function saveRecord(type, payload, id = null) {
  const record = {
    user_id: state.user.id,
    record_type: type,
    payload,
    updated_at: new Date().toISOString()
  };

  let result;

  if (id) {
    result = await state.client
      .from("user_records")
      .update(record)
      .eq("id", id)
      .select()
      .single();
  } else {
    result = await state.client
      .from("user_records")
      .insert(record)
      .select()
      .single();
  }

  if (result.error) throw result.error;

  const index = state.records.findIndex(
    item => item.id === result.data.id
  );

  if (index >= 0) {
    state.records[index] = result.data;
  } else {
    state.records.unshift(result.data);
  }

  renderAll();
}

async function deleteRecord(id) {
  if (!confirm("Deseja realmente excluir este registro?")) return;

  const { error } = await state.client
    .from("user_records")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }

  state.records = state.records.filter(
    item => item.id !== id
  );

  renderAll();
  notify("Registro excluído.");
}

/* =========================================================
   NAVEGAÇÃO
========================================================= */

function navigate(page) {
  state.page = page;

  document.querySelectorAll(".page").forEach(el => {
    el.classList.toggle(
      "active",
      el.id === "page-" + page
    );
  });

  document.querySelectorAll(".nav-item[data-page]").forEach(el => {
    el.classList.toggle(
      "active",
      el.dataset.page === page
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
    $("#page-title").textContent = names[page] || page;
  }

  if ($("#breadcrumb")) {
    $("#breadcrumb").textContent =
      "NIGHT CITY / " + page.toUpperCase();
  }

  renderAll();
}

function getRecords(type) {
  return state.records.filter(
    record => record.record_type === type
  );
}

/* =========================================================
   LISTAS E REGISTROS
========================================================= */

function renderList(type) {
  const container = $("#list-" + type);
  if (!container) return;

  const search = ($("#search-" + type)?.value || "").toLowerCase();
  const filter = $("#filter-" + type)?.value || "";

  const records = getRecords(type).filter(record => {
    const payload = record.payload || {};
    const text = JSON.stringify(payload).toLowerCase();

    return text.includes(search) &&
      (!filter || payload.category === filter);
  });

  const count = $("#count-" + type);

  if (count) {
    count.textContent = records.length + " registros";
  }

  if (!records.length) {
    container.innerHTML =
      '<p class="empty">Nenhum registro encontrado. Utilize o botão acima para adicionar.</p>';
    return;
  }

  container.innerHTML = records.map(record => {
    const p = record.payload || {};

    const title = p.name || "Registro sem nome";

    const description =
      p.description ||
      p.summary ||
      p.background ||
      p.notes ||
      "";

    const category =
      p.category ||
      p.role ||
      TYPES[type].title;

    return `
      <article class="record-card">
        <div class="record-meta">
          ${escapeHTML(category)}
        </div>

        <h4>${escapeHTML(title)}</h4>

        <p>${escapeHTML(description).slice(0, 240)}</p>

        <div class="record-actions">
          <button class="btn outline" data-edit="${escapeHTML(record.id)}">
            EDITAR
          </button>

          <button class="btn outline" data-delete="${escapeHTML(record.id)}">
            EXCLUIR
          </button>
        </div>
      </article>
    `;
  }).join("");
}

/* =========================================================
   DASHBOARD
========================================================= */

function renderDashboard() {
  const stats = {
    characters: "stat-characters",
    campaigns: "stat-campaigns",
    weapons: "stat-weapons",
    cyberware: "stat-cyberware"
  };

  Object.entries(stats).forEach(([type, id]) => {
    if ($("#" + id)) {
      $("#" + id).textContent = getRecords(type).length;
    }
  });

  const recent = $("#recent-list");

  if (recent) {
    const items = state.records.slice(0, 5);

    recent.innerHTML = items.length
      ? items.map(r => `
          <p class="empty">
            ${escapeHTML(r.payload?.name || "Registro")}
            —
            ${escapeHTML(TYPES[r.record_type]?.title || r.record_type)}
          </p>
        `).join("")
      : '<p class="empty">Nenhuma atividade registrada ainda.</p>';
  }
}

function renderAll() {
  renderDashboard();

  Object.keys(TYPES).forEach(renderList);
}

/* =========================================================
   FORMULÁRIOS
========================================================= */

function fieldHTML(field, payload) {
  const [key, label, type, required, options] = field;

  if (type === "section") {
    return `
      <div class="form-section wide">
        <h3>${escapeHTML(label)}</h3>
      </div>
    `;
  }

  const value = payload[key] ?? "";
  const wide = type === "textarea" ? "wide" : "";

  let control = "";

  if (type === "select") {
    control = `
      <select name="${key}">
        <option value="">Selecione...</option>

        ${(options || []).map(option => `
          <option
            value="${escapeHTML(option)}"
            ${value === option ? "selected" : ""}
          >
            ${escapeHTML(option)}
          </option>
        `).join("")}
      </select>
    `;
  } else if (type === "textarea") {
    control = `
      <textarea
        name="${key}"
        placeholder="${escapeHTML(label)}"
      >${escapeHTML(value)}</textarea>
    `;
  } else {
    control = `
      <input
        name="${key}"
        type="${type}"
        value="${escapeHTML(value)}"
        ${required ? "required" : ""}
        ${type === "number" ? 'step="any"' : ""}
      >
    `;
  }

  return `
    <label class="${wide}">
      ${escapeHTML(label)}
      ${control}
    </label>
  `;
}

function openRecordDialog(type, record = null) {
  if (!TYPES[type]) return;

  state.editing = record;

  const payload = record?.payload || {};

  $("#dialog-title").textContent =
    (record ? "Editar " : "Novo ") + TYPES[type].title;

  $("#dialog-eyebrow").textContent =
    "DATABASE ENTRY // " + type.toUpperCase();

  $("#dialog-error").textContent = "";

  $("#dialog-fields").innerHTML = `
    <input
      type="hidden"
      name="record_type"
      value="${type}"
    >

    ${TYPES[type].fields.map(
      field => fieldHTML(field, payload)
    ).join("")}
  `;

  $("#record-dialog").showModal();
}

async function submitRecord(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const type = form.querySelector(
    '[name="record_type"]'
  ).value;

  const payload = {};

  TYPES[type].fields.forEach(field => {
    if (field[2] === "section") return;

    const control = form.querySelector(
      `[name="${field[0]}"]`
    );

    if (!control) return;

    payload[field[0]] =
      field[2] === "number"
        ? (control.value === "" ? null : Number(control.value))
        : control.value.trim();
  });

  try {
    await saveRecord(
      type,
      payload,
      state.editing?.id || null
    );

    $("#record-dialog").close();
    state.editing = null;

    notify("Registro salvo na nuvem.");
  } catch (error) {
    $("#dialog-error").textContent =
      "Erro ao salvar: " + error.message;
  }
}

/* =========================================================
   EVENTOS E NAVEGAÇÃO
========================================================= */

function setupNavigation() {
  document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.goto);
    });
  });

  document.querySelectorAll("[data-create]").forEach(button => {
    button.addEventListener("click", () => {
      openRecordDialog(button.dataset.create);
    });
  });

  document.body.addEventListener("click", event => {
    const edit = event.target.closest("[data-edit]");
    const remove = event.target.closest("[data-delete]");

    if (edit) {
      const record = state.records.find(
        item => item.id === edit.dataset.edit
      );

      if (record) {
        openRecordDialog(record.record_type, record);
      }
    }

    if (remove) {
      deleteRecord(remove.dataset.delete);
    }
  });

  Object.keys(TYPES).forEach(type => {
    $("#search-" + type)?.addEventListener("input", () => {
      renderList(type);
    });

    $("#filter-" + type)?.addEventListener("change", () => {
      renderList(type);
    });
  });

  $("#record-form")?.addEventListener(
    "submit",
    submitRecord
  );

  $("#dialog-close")?.addEventListener("click", () => {
    $("#record-dialog").close();
  });

  $("#dialog-cancel")?.addEventListener("click", () => {
    $("#record-dialog").close();
  });

  $("#quick-add")?.addEventListener("click", () => {
    openRecordDialog("characters");
  });

  if ($("#today-label")) {
    $("#today-label").textContent =
      new Date().toLocaleDateString("pt-BR");
  }
}

/* =========================================================
   AUTENTICAÇÃO
========================================================= */

function setupAuth() {
  $("#auth-toggle")?.addEventListener("click", () => {
    state.authMode =
      state.authMode === "login" ? "signup" : "login";

    $("#auth-submit").textContent =
      state.authMode === "login"
        ? "ENTRAR NO SISTEMA"
        : "CRIAR CONTA";

    $("#auth-toggle").textContent =
      state.authMode === "login"
        ? "Não tem conta? Criar cadastro"
        : "Já tem conta? Entrar";

    setAuthMessage(
      state.authMode === "login"
        ? "Acesso protegido."
        : "Crie sua conta para acessar."
    );
  });

  $("#auth-form")?.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("#auth-email").value.trim();
    const password = $("#auth-password").value;
    const button = $("#auth-submit");

    button.disabled = true;

    setAuthMessage("Autenticando operador...");

    try {
      let result;

      if (state.authMode === "signup") {
        result = await state.client.auth.signUp({
          email,
          password
        });
      } else {
        result = await state.client.auth.signInWithPassword({
          email,
          password
        });
      }

      if (result.error) throw result.error;

      if (state.authMode === "signup" && !result.data.session) {
        setAuthMessage(
          "Cadastro realizado. Confirme seu e-mail para entrar."
        );
        return;
      }

      state.user = result.data.user;

      await afterLogin();

    } catch (error) {
      setAuthMessage(
        "Falha na autenticação: " + error.message
      );
    } finally {
      button.disabled = false;
    }
  });

  $("#logout-btn")?.addEventListener("click", async () => {
    const { error } = await state.client.auth.signOut();

    if (error) {
      notify("Erro ao encerrar sessão: " + error.message);
      return;
    }

    state.user = null;
    state.records = [];

    showAuth();
    notify("Sessão encerrada.");
  });
}

async function afterLogin() {
  try {
    await loadCloud();

    showApp();

    notify("Conectado à RED CORPORATION.");

  } catch (error) {
    console.error(error);

    setAuthMessage(
      "Login realizado, mas houve erro ao carregar os dados: " +
      error.message
    );

    showApp();
  }
}

/* =========================================================
   DADOS E TESTES
========================================================= */

function setupDice() {
  $("#roll-btn")?.addEventListener("click", () => {
    const qty = Math.max(
      1,
      Math.min(100, Number($("#dice-qty").value) || 1)
    );

    const sides = Math.max(
      2,
      Number($("#dice-type").value) || 10
    );

    const results = Array.from(
      { length: qty },
      () => Math.floor(Math.random() * sides) + 1
    );

    $("#dice-result").innerHTML =
      results.map(n => `<span>${n}</span>`).join("") +
      `<strong>Total: ${results.reduce((a, b) => a + b, 0)}</strong>`;
  });

  $("#test-btn")?.addEventListener("click", () => {
    const bonus = Number($("#test-bonus").value) || 0;
    const difficulty = Number($("#test-dt").value) || 0;
    const modifier = Number($("#test-mod").value) || 0;

    const roll = Math.floor(Math.random() * 10) + 1;
    const total = roll + bonus + modifier;

    $("#test-result").textContent =
      `D10: ${roll} | Total: ${total} | ${
        total >= difficulty ? "SUCESSO" : "FALHA"
      }`;
  });
}

/* =========================================================
   INICIALIZAÇÃO
========================================================= */

async function boot() {
  try {
    setupNavigation();
    setupAuth();
    setupDice();
    initializeSupabase();

    const { data, error } =
      await state.client.auth.getSession();

    if (error) throw error;

    if (data.session) {
      state.user = data.session.user;
      await afterLogin();
    } else {
      showAuth();
    }

    state.client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        state.user = null;
        state.records = [];
        showAuth();
      }
    });

  } catch (error) {
    console.error(
      "Erro ao iniciar RED CORPORATION:",
      error
    );

    setAuthMessage(
      "Erro ao iniciar: " + error.message
    );
  }
}

boot();
