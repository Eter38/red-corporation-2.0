
/* =========================================================
   RED CORPORATION 2.0 — SISTEMA PRINCIPAL
   Cyberpunk RED | Supabase
========================================================= */

const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";

const $ = selector => document.querySelector(selector);

const state = {
  client: null,
  user: null,
  records: [],
  page: "dashboard",
  editing: null,
  authMode: "login"
};

/* =========================================================
   TIPOS DE REGISTRO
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
      ["level", "Progressão", "text"],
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

      ["section", "COMBATE"],
      ["hp", "Pontos de vida atuais", "number"],
      ["hpmax", "Pontos de vida máximos", "number"],
      ["serious", "Ferimentos", "textarea"],
      ["deathsave", "Teste de morte", "number"],
      ["armorhead", "Armadura da cabeça", "text"],
      ["armorbody", "Armadura do corpo", "text"],
      ["armor", "Armadura adicional", "text"],

      ["section", "HUMANIDADE"],
      ["humanity", "Humanidade atual", "number"],
      ["humanitymax", "Humanidade máxima", "number"],
      ["cyberware", "Cyberware instalado", "textarea"],

      ["section", "EQUIPAMENTOS"],
      ["weapon", "Armas antigas / adicionais", "textarea"],
      ["weapons", "Armas equipadas", "textarea"],
      ["inventory", "Inventário", "textarea"],
      ["clothing", "Roupas e acessórios", "textarea"],
      ["money", "Eurodólares (eb)", "number"],

      ["section", "PERÍCIAS"],
      ["skills", "Perícias e níveis", "textarea"],

      ["section", "HISTÓRICO"],
      ["lifepath", "Caminho de vida", "textarea"],
      ["background", "História do personagem", "textarea"],
      ["friends", "Amigos e contatos", "textarea"],
      ["enemies", "Inimigos e rivais", "textarea"],
      ["family", "Família", "textarea"],
      ["goals", "Objetivos", "textarea"],
      ["trauma", "Traumas", "textarea"],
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
      ["humanity_cost", "Custo de humanidade", "number"],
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
    el.classList.toggle("active", el.id === "page-" + page);
  });

  document.querySelectorAll(".nav-item[data-page]").forEach(el => {
    el.classList.toggle("active", el.dataset.page === page);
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
   FICHA INDIVIDUAL — CÁLCULOS
========================================================= */

function getCharacterStats(p) {
  const body = Number(p.body) || 0;
  const will = Number(p.will) || 0;
  const emp = Number(p.emp) || 0;

  const hasAttributes =
    p.body !== "" && p.body != null &&
    p.will !== "" && p.will != null;

  const hpMax = hasAttributes
    ? 10 + 5 * Math.ceil((body + will) / 2)
    : Number(p.hpmax) || 0;

  const humanityMax = emp * 10;

  const hp = p.hp == null || p.hp === ""
    ? hpMax
    : Number(p.hp);

  const humanity = p.humanity == null || p.humanity === ""
    ? humanityMax
    : Number(p.humanity);

  const seriouslyWounded = Math.ceil(hpMax / 2);

  let condition = "SAUDÁVEL";

  if (hp <= 0) {
    condition = "MORTALMENTE FERIDO";
  } else if (hp <= seriouslyWounded) {
    condition = "FERIDO GRAVEMENTE";
  } else if (hp < hpMax) {
    condition = "FERIDO";
  }

  return {
    body,
    will,
    emp,
    hpMax,
    hp,
    humanityMax,
    humanity,
    seriouslyWounded,
    deathSave: body,
    condition
  };
}

/* =========================================================
   ESTILO DA FICHA
========================================================= */

function setupCharacterSheetStyles() {
  if ($("#character-sheet-styles")) return;

  const style = document.createElement("style");
  style.id = "character-sheet-styles";

  style.textContent = `
    #character-sheet {
      width:min(900px,calc(100% - 24px));
      max-width:900px;
      max-height:90vh;
      overflow-y:auto;
      color:#eee;
      background:#101313;
      border:1px solid #653035;
      padding:22px;
      box-shadow:0 20px 80px #000b;
    }

    #character-sheet::backdrop {
      background:#000c;
      backdrop-filter:blur(4px);
    }

    #character-sheet .dialog-head {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:15px;
      border-bottom:1px solid #392326;
      padding-bottom:15px;
    }

    #character-sheet .dialog-head h3 {
      margin:4px 0;
      font:700 28px Rajdhani,sans-serif;
      color:#fff;
    }

    #character-sheet .eyebrow {
      color:#e52b35;
      font:11px "Share Tech Mono",monospace;
    }

    #character-sheet .muted {
      color:#8d9995;
      font-size:12px;
    }

    #character-sheet .icon-btn {
      background:#211517;
      border:1px solid #653035;
      color:#fff;
      font-size:24px;
      width:38px;
      height:38px;
      cursor:pointer;
    }

    .sheet-status {
      display:flex;
      flex-wrap:wrap;
      gap:10px;
      margin:18px 0;
    }

    .sheet-status span {
      padding:8px 12px;
      background:#211517;
      border:1px solid #57272c;
      color:#f1c84b;
      font:11px "Share Tech Mono",monospace;
    }

    .sheet-heading {
      margin:24px 0 12px;
      padding-bottom:8px;
      border-bottom:1px solid #392326;
      color:#e52b35;
      font:700 16px Rajdhani,sans-serif;
      letter-spacing:1px;
    }

    .sheet-attributes {
      display:grid;
      grid-template-columns:repeat(5,1fr);
      gap:8px;
    }

    .sheet-attribute {
      padding:14px 8px;
      background:#090c0c;
      border:1px solid #292e2e;
      text-align:center;
    }

    .sheet-attribute strong,
    .sheet-attribute small {
      display:block;
    }

    .sheet-attribute strong {
      font:700 26px Rajdhani,sans-serif;
      color:#fff;
    }

    .sheet-attribute small {
      color:#e52b35;
      font:11px "Share Tech Mono",monospace;
    }

    .sheet-vitals {
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:12px;
    }

    .sheet-vital {
      padding:18px;
      background:#090c0c;
      border:1px solid #292e2e;
    }

    .sheet-vital > small,
    .sheet-vital > strong {
      display:block;
    }

    .sheet-vital > small {
      color:#8b9692;
      font:10px "Share Tech Mono",monospace;
    }

    .sheet-vital > strong {
      margin:8px 0;
      font:700 30px Rajdhani,sans-serif;
    }

    .sheet-bar {
      height:8px;
      background:#303535;
      margin:10px 0;
    }

    .sheet-bar span {
      display:block;
      height:100%;
      background:#e52b35;
      transition:width .2s;
    }

    .humanity-bar span {
      background:#62d49b;
    }

    .sheet-controls {
      display:flex;
      gap:8px;
      margin-top:14px;
    }

    .sheet-controls button {
      flex:1;
      padding:9px;
      color:#fff;
      background:#202626;
      border:1px solid #454d4b;
      font:11px Rajdhani,sans-serif;
      cursor:pointer;
    }

    .sheet-controls button:hover {
      border-color:#e52b35;
    }

    .sheet-combat-info {
      display:grid;
      grid-template-columns:repeat(4,1fr);
      gap:8px;
      margin-top:12px;
    }

    .sheet-combat-info div {
      padding:12px;
      background:#111414;
      border:1px solid #292e2e;
      min-width:0;
    }

    .sheet-combat-info small,
    .sheet-combat-info strong {
      display:block;
      overflow-wrap:anywhere;
    }

    .sheet-combat-info small {
      color:#8b9692;
      font:9px "Share Tech Mono",monospace;
    }

    .sheet-combat-info strong {
      margin-top:6px;
      font:700 16px Rajdhani,sans-serif;
    }

    .sheet-details {
      display:grid;
      grid-template-columns:1fr 1fr;
      gap:10px;
    }

    .sheet-section {
      padding:13px;
      background:#111414;
      border:1px solid #292e2e;
      min-width:0;
    }

    .sheet-section h4 {
      margin:0 0 8px;
      color:#e52b35;
      font:700 13px Rajdhani,sans-serif;
    }

    .sheet-section p {
      margin:0;
      color:#c2cbc7;
      font-size:12px;
      line-height:1.6;
      white-space:pre-wrap;
      overflow-wrap:anywhere;
    }

    .sheet-actions {
      display:flex;
      gap:10px;
      justify-content:flex-end;
      margin-top:22px;
    }

    .sheet-actions button {
      padding:11px 18px;
      border:1px solid #653035;
      background:#211517;
      color:white;
      cursor:pointer;
      font:700 12px Rajdhani,sans-serif;
    }

    .sheet-actions button.primary {
      background:#b51e2b;
      border-color:#e52b35;
    }

    @media(max-width:600px) {
      #character-sheet { padding:14px; }
      .sheet-attributes { grid-template-columns:repeat(2,1fr); }
      .sheet-vitals { grid-template-columns:1fr; }
      .sheet-combat-info { grid-template-columns:repeat(2,1fr); }
      .sheet-details { grid-template-columns:1fr; }
    }
  `;

  document.head.appendChild(style);
}

/* =========================================================
   FICHA INDIVIDUAL — JANELA
========================================================= */

function ensureCharacterSheet() {
  if ($("#character-sheet")) return;

  const dialog = document.createElement("dialog");
  dialog.id = "character-sheet";
  dialog.className = "record-dialog character-sheet";

  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <p class="eyebrow">NIGHT CITY DATABASE // PERSONNEL FILE</p>
        <h3 id="sheet-name">PERSONAGEM</h3>
        <p id="sheet-role" class="muted"></p>
      </div>

      <button class="icon-btn" id="sheet-close" type="button">×</button>
    </div>

    <div id="sheet-content"></div>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector("#sheet-close").addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
}

function openCharacterSheet(id) {
  const record = state.records.find(item => item.id === id);

  if (!record || record.record_type !== "characters") return;

  ensureCharacterSheet();
  renderCharacterSheet(record);

  $("#character-sheet").showModal();
}

/* =========================================================
   RENDERIZAÇÃO DA FICHA
========================================================= */

function renderCharacterSheet(record) {
  const p = record.payload || {};
  const stats = getCharacterStats(p);

  $("#sheet-name").textContent =
    p.name || "SEM IDENTIFICAÇÃO";

  $("#sheet-role").textContent =
    `${p.role || "Função não definida"} // ${p.player || "Jogador não definido"}`;

  const attributes = [
    ["INT", p.int],
    ["REF", p.ref],
    ["DEX", p.dex],
    ["TECH", p.tech],
    ["COOL", p.cool],
    ["WILL", p.will],
    ["LUCK", p.luck],
    ["MOVE", p.move],
    ["BODY", p.body],
    ["EMP", p.emp]
  ];

  const attributeHTML = attributes.map(([name, value]) => `
    <div class="sheet-attribute">
      <strong>${escapeHTML(value ?? "—")}</strong>
      <small>${name}</small>
    </div>
  `).join("");

  const hpPercent = stats.hpMax
    ? Math.max(0, Math.min(100, stats.hp / stats.hpMax * 100))
    : 0;

  const humanityPercent = stats.humanityMax
    ? Math.max(0, Math.min(100, stats.humanity / stats.humanityMax * 100))
    : 0;

  const sections = [
    ["APARÊNCIA", p.style],
    ["PERSONALIDADE", p.personality],
    ["MOTIVAÇÃO", p.motivation],
    ["PERÍCIAS", p.skills],
    ["ARMAS EQUIPADAS", p.weapons || p.weapon],
    ["CYBERWARE", p.cyberware],
    ["INVENTÁRIO", p.inventory],
    ["ROUPAS E ACESSÓRIOS", p.clothing],
    ["HISTÓRIA", p.background],
    ["CAMINHO DE VIDA", p.lifepath],
    ["AMIGOS E CONTATOS", p.friends],
    ["INIMIGOS", p.enemies],
    ["FAMÍLIA", p.family],
    ["OBJETIVOS", p.goals],
    ["TRAUMAS", p.trauma],
    ["ANOTAÇÕES", p.notes]
  ];

  const detailsHTML = sections
    .filter(([label, value]) => value)
    .map(([label, value]) => `
      <section class="sheet-section">
        <h4>${label}</h4>
        <p>${escapeHTML(value)}</p>
      </section>
    `).join("");

  $("#sheet-content").innerHTML = `
    <div class="sheet-status">
      <span>${escapeHTML(stats.condition)}</span>
      <span>${escapeHTML(p.origin || "Origem desconhecida")}</span>
      <span>${escapeHTML(p.age ?? "—")} ANOS</span>
    </div>

    <h4 class="sheet-heading">ATRIBUTOS</h4>

    <div class="sheet-attributes">
      ${attributeHTML}
    </div>

    <h4 class="sheet-heading">COMBATE E SOBREVIVÊNCIA</h4>

    <div class="sheet-vitals">
      <div class="sheet-vital">
        <small>PONTOS DE VIDA</small>
        <strong>${stats.hp} / ${stats.hpMax}</strong>

        <div class="sheet-bar">
          <span style="width:${hpPercent}%"></span>
        </div>

        <small>Ferimento grave: ${stats.seriouslyWounded} HP ou menos</small>

        <div class="sheet-controls">
          <button type="button" data-sheet-action="damage">− DANO</button>
          <button type="button" data-sheet-action="heal">＋ CURA</button>
        </div>
      </div>

      <div class="sheet-vital">
        <small>HUMANIDADE</small>
        <strong>${stats.humanity} / ${stats.humanityMax || "—"}</strong>

        <div class="sheet-bar humanity-bar">
          <span style="width:${humanityPercent}%"></span>
        </div>

        <small>Empatia: ${stats.emp || "—"}</small>

        <div class="sheet-controls">
          <button type="button" data-sheet-action="humanity-loss">− PERDA</button>
          <button type="button" data-sheet-action="humanity-gain">＋ RECUPERAR</button>
        </div>
      </div>
    </div>

    <div class="sheet-combat-info">
      <div>
        <small>DEATH SAVE</small>
        <strong>${stats.deathSave || "—"}</strong>
      </div>

      <div>
        <small>ARMADURA DA CABEÇA</small>
        <strong>${escapeHTML(p.armorhead || "—")}</strong>
      </div>

      <div>
        <small>ARMADURA DO CORPO</small>
        <strong>${escapeHTML(p.armorbody || p.armor || "—")}</strong>
      </div>

      <div>
        <small>EURODÓLARES</small>
        <strong>${escapeHTML(p.money ?? 0)} eb</strong>
      </div>
    </div>

    <h4 class="sheet-heading">REGISTRO DO OPERADOR</h4>

    <div class="sheet-details">
      ${detailsHTML || '<p class="empty">Nenhuma informação adicional cadastrada.</p>'}
    </div>

    <div class="sheet-actions">
      <button type="button" data-sheet-action="edit">EDITAR FICHA</button>
      <button type="button" class="primary" data-sheet-action="close">FECHAR</button>
    </div>
  `;

  $("#sheet-content")
    .querySelectorAll("[data-sheet-action]")
    .forEach(button => {
      button.addEventListener("click", () => {
        handleSheetAction(button.dataset.sheetAction, record.id);
      });
    });
}

/* =========================================================
   AÇÕES DA FICHA
========================================================= */

async function handleSheetAction(action, id) {
  const record = state.records.find(item => item.id === id);

  if (!record) return;

  if (action === "close") {
    $("#character-sheet").close();
    return;
  }

  if (action === "edit") {
    $("#character-sheet").close();
    openRecordDialog("characters", record);
    return;
  }

  const p = { ...record.payload };
  const stats = getCharacterStats(p);

  if (action === "damage" || action === "heal") {
    const amount = Number(prompt("Quantidade de pontos:", "5"));

    if (!Number.isFinite(amount) || amount <= 0) return;

    p.hp = action === "damage"
      ? Math.max(0, stats.hp - amount)
      : Math.min(stats.hpMax, stats.hp + amount);
  }

  if (action === "humanity-loss" || action === "humanity-gain") {
    const amount = Number(prompt("Quantidade de humanidade:", "1"));

    if (!Number.isFinite(amount) || amount <= 0) return;

    p.humanity = action === "humanity-loss"
      ? Math.max(0, stats.humanity - amount)
      : Math.min(stats.humanityMax, stats.humanity + amount);
  }

  try {
    await saveRecord("characters", p, id);

    const updated = state.records.find(item => item.id === id);

    if (updated) {
      renderCharacterSheet(updated);
    }

    notify("Ficha atualizada na nuvem.");
  } catch (error) {
    alert("Não foi possível atualizar a ficha: " + error.message);
  }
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
        <div class="record-meta">${escapeHTML(category)}</div>

        <h4>${escapeHTML(title)}</h4>

        <p>${escapeHTML(description).slice(0, 240)}</p>

        <div class="record-actions">
          ${type === "characters" ? `
            <button class="btn primary" data-sheet="${escapeHTML(record.id)}">
              FICHA
            </button>
          ` : ""}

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
    <input type="hidden" name="record_type" value="${type}">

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
    const sheet = event.target.closest("[data-sheet]");
    const edit = event.target.closest("[data-edit]");
    const remove = event.target.closest("[data-delete]");

    if (sheet) {
      openCharacterSheet(sheet.dataset.sheet);
      return;
    }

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
    setupCharacterSheetStyles();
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
