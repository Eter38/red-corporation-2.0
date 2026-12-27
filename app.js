
// RED CORPORATION 2.0 — aplicação principal
// A chave publishable pode ficar no navegador.
// NUNCA coloque service_role aqui.

const SUPABASE_URL = "https://agzbemkwxlmznykjdnnz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVvaNd2O0yP9wEjarjJXSA_eIMKutod";
const CLOUD_CONFIGURED = true;

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const TYPES = {
  characters: {label:"Personagem", fields:[
    ["name","Nome do personagem","text",true],
    ["role","Função / classe","text"],
    ["handle","Codinome","text"],
    ["origin","Origem / passado","text"],
    ["stats","Atributos","text"],
    ["skills","Perícias","textarea"],
    ["weapons","Armas e equipamentos","textarea"],
    ["cyberware","Cyberware instalado","textarea"],
    ["notes","Anotações","textarea"]
  ]},
  campaigns:{label:"Campanha",fields:[
    ["name","Nome da campanha","text",true],
    ["status","Status","select",false,["Planejamento","Em andamento","Concluída","Pausada"]],
    ["gm","Mestre","text"],
    ["players","Jogadores","textarea"],
    ["summary","Sinopse","textarea"],
    ["notes","Anotações / sessões","textarea"]
  ]},
  library:{label:"Documento",fields:[
    ["name","Título","text",true],
    ["category","Categoria","select",false,["NPC","Local","Missão","Facção","Lore","Outro"]],
    ["tags","Tags","text"],
    ["content","Conteúdo","textarea"]
  ]},
  weapons:{label:"Item do arsenal",fields:[
    ["name","Nome","text",true],
    ["category","Categoria","select",false,["Arma de fogo","Corpo a corpo","Explosivo","Equipamento"]],
    ["system","Sistema / origem","select",false,["Cyberpunk RED","Cyberpunk 2077","Homebrew"]],
    ["damage","Dano","text"],
    ["price","Preço","text"],
    ["description","Descrição e efeitos","textarea"]
  ]},
  cyberware:{label:"Implante",fields:[
    ["name","Nome","text",true],
    ["category","Categoria","select",false,["Neural","Óptico","Esquelético","Arma integrada","Outro"]],
    ["system","Sistema / origem","select",false,["Cyberpunk RED","Cyberpunk 2077","Homebrew"]],
    ["humanity","Custo de humanidade","text"],
    ["price","Preço","text"],
    ["slots","Espaços / instalação","text"],
    ["effects","Efeitos e limitações","textarea"]
  ]},
  vehicles:{label:"Veículo",fields:[
    ["name","Nome","text",true],
    ["type","Tipo","select",false,["Carro","Moto","Caminhão","Aeronave","Outro"]],
    ["manufacturer","Fabricante","text"],
    ["speed","Velocidade","text"],
    ["price","Preço","text"],
    ["description","Descrição / modificações","textarea"]
  ]}
};

const state = {
  user:null,
  cloud:false,
  data:Object.fromEntries(Object.keys(TYPES).map(k=>[k,[]])),
  editing:null
};

const LOCAL_KEY = "redcorp_2_records";
let supabase = null;

if (
  CLOUD_CONFIGURED &&
  window.supabase &&
  typeof window.supabase.createClient === "function"
) {
  supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
}

function toast(message){
  const el=$("#toast");
  if(!el)return;
  el.textContent=message;
  el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2600);
}

function escapeHtml(value=""){
  return String(value).replace(/[&<>"']/g,c=>({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c]));
}

function localRead(){
  try{
    return JSON.parse(localStorage.getItem(LOCAL_KEY))||{};
  }catch{
    return {};
  }
}

function localWrite(){
  localStorage.setItem(LOCAL_KEY,JSON.stringify(state.data));
}

function showApp(){
  if(!state.cloud){
    const saved=localRead();
    for(const t of Object.keys(TYPES)){
      state.data[t]=Array.isArray(saved[t])?saved[t]:[];
    }
  }

  $("#auth-screen")?.classList.add("hidden");
  $("#app")?.classList.remove("hidden");

  if($("#user-label"))
    $("#user-label").textContent=state.user?"OPERADOR":"OPERADOR LOCAL";

  if($("#user-email"))
    $("#user-email").textContent=state.user?.email||"Dados neste navegador";

  if($("#connection-status"))
    $("#connection-status").textContent=state.cloud?"NUVEM CONECTADA":"MODO LOCAL";

  if($("#today-label"))
    $("#today-label").textContent=new Intl.DateTimeFormat(
      "pt-BR",{dateStyle:"medium"}
    ).format(new Date());

  renderAll();
}

function showAuth(){
  $("#auth-screen")?.classList.remove("hidden");
  $("#app")?.classList.add("hidden");
}

function setAuthMessage(message){
  const el=$("#auth-message");
  if(el)el.textContent=message;
}

async function authSubmit(e){
  e.preventDefault();

  const email=$("#auth-email")?.value.trim()||"";
  const password=$("#auth-password")?.value||"";

  if(!email||!password){
    setAuthMessage("Preencha o e-mail e a senha.");
    return;
  }

  if(!supabase){
    setAuthMessage(
      "Supabase não inicializado. Verifique a biblioteca no index.html."
    );
    console.error("Biblioteca Supabase não carregada.");
    return;
  }

  const submitButton=$("#auth-submit");
  const mode=submitButton?.dataset.mode||"login";

  try{
    if(submitButton){
      submitButton.disabled=true;
      submitButton.textContent="CONECTANDO...";
    }

    setAuthMessage("Conectando ao sistema...");

    const result=mode==="signup"
      ? await supabase.auth.signUp({email,password})
      : await supabase.auth.signInWithPassword({email,password});

    if(result.error){
      setAuthMessage("Erro: "+result.error.message);
      return;
    }

    if(mode==="signup"&&!result.data.session){
      setAuthMessage(
        "Cadastro criado. Verifique seu e-mail para confirmar a conta."
      );
      return;
    }

    if(!result.data.user){
      setAuthMessage("Não foi possível identificar o usuário.");
      return;
    }

    state.user=result.data.user;
    state.cloud=true;

    await loadCloud();
    showApp();

    toast(
      mode==="signup"
        ? "Conta criada com sucesso."
        : "Login realizado com sucesso."
    );

  }catch(error){
    console.error("Erro de autenticação:",error);
    setAuthMessage(
      "Falha na conexão: "+(error?.message||"erro desconhecido")
    );
  }finally{
    if(submitButton){
      submitButton.disabled=false;
      submitButton.textContent=
        mode==="signup"?"CRIAR CONTA":"ENTRAR NO SISTEMA";
    }
  }
}

async function logout(){
  if(supabase)await supabase.auth.signOut();

  state.user=null;
  state.cloud=false;
  state.data=Object.fromEntries(
    Object.keys(TYPES).map(k=>[k,[]])
  );

  showAuth();
}

async function loadCloud(){
  if(!supabase||!state.user)return;

  const {data,error}=await supabase
    .from("user_records")
    .select("*")
    .order("updated_at",{ascending:false});

  if(error){
    console.error("Erro ao carregar registros:",error);
    toast("Erro ao carregar nuvem: "+error.message);
    return;
  }

  state.data=Object.fromEntries(
    Object.keys(TYPES).map(k=>[k,[]])
  );

  (data||[]).forEach(r=>{
    if(state.data[r.record_type]){
      state.data[r.record_type].push({
        id:r.id,
        ...r.payload,
        updated_at:r.updated_at
      });
    }
  });
}

async function persist(record,type,mode){
  if(state.cloud&&supabase){
    let q;

    if(mode==="delete"){
      q=await supabase
        .from("user_records")
        .delete()
        .eq("id",record.id);
    }else{
      const payload={...record};
      delete payload.id;
      delete payload.updated_at;

      const row={
        user_id:state.user.id,
        record_type:type,
        payload
      };

      q=mode==="update"
        ? await supabase
            .from("user_records")
            .update({
              payload,
              updated_at:new Date().toISOString()
            })
            .eq("id",record.id)
        : await supabase
            .from("user_records")
            .insert(row);
    }

    if(q.error)throw q.error;
    await loadCloud();
  }else{
    localWrite();
  }
}

function renderList(type){
  const list=$("#list-"+type);
  if(!list)return;

  const query=($("#search-"+type)?.value||"").toLowerCase();

  const filter=type==="weapons"
    ? $("#filter-weapons")?.value
    : type==="cyberware"
      ? $("#filter-cyberware")?.value
      : "";

  const rows=state.data[type].filter(r=>
    (
      `${r.name||""} ${
        r.description||r.content||r.summary||""
      } ${r.category||""}`
    ).toLowerCase().includes(query)&&
    (!filter||r.category===filter)
  );

  if($("#count-"+type)){
    $("#count-"+type).textContent=`${rows.length} registros`;
  }

  list.innerHTML=rows.length
    ? rows.map(r=>`
      <article class="record-card">
        <div class="record-meta">
          ${escapeHtml(r.category||r.role||r.status||TYPES[type].label)}
          ${r.system?" // "+escapeHtml(r.system):""}
        </div>
        <h4>${escapeHtml(r.name)}</h4>
        <p>${escapeHtml(
          r.description||r.content||r.summary||
          r.effects||r.notes||r.handle||"Registro cadastrado."
        )}</p>
        <div class="record-actions">
          <button class="btn outline" data-edit="${type}:${r.id}">EDITAR</button>
          <button class="btn outline" data-delete="${type}:${r.id}">EXCLUIR</button>
        </div>
      </article>
    `).join("")
    : `<div class="panel empty">
        Nenhum registro encontrado. Use o botão acima para adicionar.
      </div>`;
}

function renderDashboard(){
  $("#stat-characters").textContent=state.data.characters.length;
  $("#stat-campaigns").textContent=state.data.campaigns.length;
  $("#stat-weapons").textContent=state.data.weapons.length;
  $("#stat-cyberware").textContent=state.data.cyberware.length;

  const recent=Object.entries(state.data)
    .flatMap(([type,rows])=>
      rows.map(r=>({...r,_type:type}))
    )
    .sort((a,b)=>
      (b.updated_at||"").localeCompare(a.updated_at||"")
    )
    .slice(0,5);

  $("#recent-list").innerHTML=recent.length
    ? recent.map(r=>`
        <div class="recent-row">
          <b>${escapeHtml(r.name)}</b>
          <span>${escapeHtml(TYPES[r._type].label)}</span>
        </div>
      `).join("")
    : '<p class="empty">Nenhuma atividade registrada ainda.</p>';
}

function renderAll(){
  Object.keys(TYPES).forEach(renderList);
  renderDashboard();
}

function fieldMarkup(field,value=""){
  const [key,label,type,required,options]=field;
  let input;

  if(type==="textarea"){
    input=`<textarea name="${key}" placeholder="${label}">${escapeHtml(value||"")}</textarea>`;
  }else if(type==="select"){
    input=`<select name="${key}">
      ${(options||[]).map(o=>`
        <option ${value===o?"selected":""}>
          ${escapeHtml(o)}
        </option>
      `).join("")}
    </select>`;
  }else{
    input=`<input name="${key}" type="${type||"text"}"
      value="${escapeHtml(value||"")}"
      ${required?"required":""}
      placeholder="${label}">`;
  }

  return `<label class="${type==="textarea"?"wide":""}">
    ${label}${input}
  </label>`;
}

function openEditor(type,id=null){
  const schema=TYPES[type];
  if(!schema)return;

  const old=id
    ? state.data[type].find(r=>r.id===id)
    : {};

  state.editing={type,id};

  $("#dialog-title").textContent=
    id?"Editar registro":`Novo ${schema.label.toLowerCase()}`;

  $("#dialog-eyebrow").textContent=
    `DATABASE ENTRY // ${type.toUpperCase()}`;

  $("#dialog-fields").innerHTML=
    schema.fields.map(f=>fieldMarkup(f,old?.[f[0]])).join("");

  $("#dialog-error").textContent="";
  $("#record-dialog").showModal();
}

async function saveEditor(e){
  e.preventDefault();

  const {type,id}=state.editing;
  const form=new FormData($("#record-form"));
  const record=Object.fromEntries(form.entries());

  record.name=record.name?.trim();

  if(!record.name){
    $("#dialog-error").textContent="O nome é obrigatório.";
    return;
  }

  try{
    if(id){
      const index=state.data[type].findIndex(r=>r.id===id);
      record.id=id;
      record.updated_at=new Date().toISOString();
      state.data[type][index]=record;
      await persist(record,type,"update");
    }else{
      record.id=crypto.randomUUID();
      record.updated_at=new Date().toISOString();
      state.data[type].unshift(record);
      await persist(record,type,"insert");
    }

    $("#record-dialog").close();
    renderAll();
    toast("Registro salvo com sucesso.");

  }catch(err){
    $("#dialog-error").textContent=
      err.message||"Erro ao salvar.";
  }
}

async function deleteRecord(type,id){
  if(!confirm("Excluir este registro permanentemente?"))return;

  const old=state.data[type].find(r=>r.id===id);
  state.data[type]=state.data[type].filter(r=>r.id!==id);

  try{
    await persist(old,type,"delete");
    renderAll();
    toast("Registro excluído.");
  }catch(err){
    toast("Falha ao excluir: "+err.message);
  }
}

function navigate(page){
  $$(".nav-item[data-page]").forEach(b=>
    b.classList.toggle("active",b.dataset.page===page)
  );

  $$(".page").forEach(p=>
    p.classList.toggle("active",p.id==="page-"+page)
  );

  const names={
    dashboard:"Central de operações",
    characters:"Personagens",
    campaigns:"Campanhas",
    library:"Biblioteca",
    arsenal:"Arsenal",
    cyberware:"Cyberware",
    vehicles:"Veículos",
    dice:"Dados & Testes"
  };

  $("#page-title").textContent=names[page]||"Central";
  $("#breadcrumb").textContent=
    "NIGHT CITY / "+(page||"CENTRAL").toUpperCase();
}

function roll(q,sides){
  return Array.from(
    {length:q},
    ()=>Math.floor(Math.random()*sides)+1
  );
}

function setup(){
  $("#auth-form")?.addEventListener("submit",authSubmit);

  $("#auth-toggle")?.addEventListener("click",()=>{
    const b=$("#auth-submit");
    const signup=b.dataset.mode!=="signup";

    b.dataset.mode=signup?"signup":"login";
    b.textContent=signup
      ?"CRIAR CONTA"
      :"ENTRAR NO SISTEMA";

    $("#auth-toggle").textContent=signup
      ?"Já tem conta? Entrar"
      :"Não tem conta? Criar cadastro";

    $("#auth-password").autocomplete=
      signup?"new-password":"current-password";

    setAuthMessage(
      signup
        ?"Crie sua conta para acessar de qualquer dispositivo."
        :"Entre com sua conta."
    );
  });

  $("#logout-btn")?.addEventListener("click",logout);

  $("#main-nav")?.addEventListener("click",e=>{
    const b=e.target.closest("[data-page]");
    if(b)navigate(b.dataset.page);
  });

  $$("[data-goto]").forEach(b=>
    b.addEventListener("click",()=>navigate(b.dataset.goto))
  );

  $$("[data-create]").forEach(b=>
    b.addEventListener("click",()=>openEditor(b.dataset.create))
  );

  $("#quick-add")?.addEventListener("click",()=>openEditor("characters"));
  $("#dialog-close")?.addEventListener("click",()=>$("#record-dialog").close());
  $("#dialog-cancel")?.addEventListener("click",()=>$("#record-dialog").close());
  $("#record-form")?.addEventListener("submit",saveEditor);

  document.body.addEventListener("click",e=>{
    const edit=e.target.closest("[data-edit]");
    const del=e.target.closest("[data-delete]");

    if(edit){
      const [t,id]=edit.dataset.edit.split(":");
      openEditor(t,id);
    }

    if(del){
      const [t,id]=del.dataset.delete.split(":");
      deleteRecord(t,id);
    }
  });

  Object.keys(TYPES).forEach(t=>{
    $("#search-"+t)?.addEventListener(
      "input",()=>renderList(t)
    );
  });

  $("#filter-weapons")?.addEventListener(
    "change",()=>renderList("weapons")
  );

  $("#filter-cyberware")?.addEventListener(
    "change",()=>renderList("cyberware")
  );

  $("#roll-btn")?.addEventListener("click",()=>{
    const results=roll(
      +$("#dice-qty").value,
      +$("#dice-type").value
    );

    $("#dice-result").innerHTML=
      results.map(n=>`<span>${n}</span>`).join("")+
      `<b>= ${results.reduce((a,b)=>a+b,0)}</b>`;
  });

  $("#test-btn")?.addEventListener("click",()=>{
    const r=roll(1,10)[0];
    const total=
      r+(+$("#test-bonus").value)+(+$("#test-mod").value);
    const dt=+$("#test-dt").value;

    $("#test-result").textContent=
      `D10 ${r} + bônus = ${total} // ${
        total>=dt?"SUCESSO":"FALHA"
      } (DT ${dt})`;
  });
}

async function boot(){
  try{
    setup();

    if(!supabase){
      setAuthMessage(
        "Supabase não carregado. Verifique a biblioteca no index.html."
      );
      if($("#connection-status")){
        $("#connection-status").textContent="SUPABASE INDISPONÍVEL";
      }
      console.error("Supabase não inicializado.");
      return;
    }

    const {data,error}=await supabase.auth.getSession();

    if(error){
      console.error("Erro ao verificar sessão:",error);
      setAuthMessage("Erro Supabase: "+error.message);
      return;
    }

    if(data.session){
      state.user=data.session.user;
      state.cloud=true;
      await loadCloud();
      showApp();
      return;
    }

    supabase.auth.onAuthStateChange(async(_event,session)=>{
      if(session&&!state.user){
        state.user=session.user;
        state.cloud=true;
        await loadCloud();
        showApp();
      }
    });

    if($("#connection-status")){
      $("#connection-status").textContent="SUPABASE DISPONÍVEL";
    }

  }catch(error){
    console.error("Erro ao iniciar RED CORPORATION:",error);
    setAuthMessage(
      "Erro ao iniciar o sistema: "+
      (error?.message||"erro desconhecido")
    );
  }
}

boot();
