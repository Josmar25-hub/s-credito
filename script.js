const STORAGE_KEY = "scredito_express_v1";

const DADOS_BASE = {
  user: null, // null = exibe tela inicial antes do cadastro
  saldoBase: 145000,
  economias: 90000,
  movimentos: [
    { id: 1, tipo: "saida", desc: "Táxi centro", valor: 2500, cat: "Gastos" },
    { id: 2, tipo: "entrada", desc: "Salário / Renda", valor: 180000, cat: "Ganhos" }
  ],
  investimentos: [
    { nome: "Reserva Liquidez", valor: 90000, risco: "Baixo" },
    { nome: "Pool P2P Verificado", valor: 50000, risco: "Médio" }
  ],
  dividas: [
    { pessoa: "Loja EletroSul", valor: 45000, prazo: "15 dias" }
  ],
  devedores: [
    { pessoa: "Carlos M.", valor: 20000, prazo: "5 dias" }
  ],
  creditos: [
    { perfil: "Tomador #01", valor: 150000, prazo: "3 meses", status: "Alta prioridade" }
  ]
};

let db = carregarDB();
let authMode = "signup"; // "signup" | "login"

function carregarDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DADOS_BASE);
    return { ...structuredClone(DADOS_BASE), ...JSON.parse(raw) };
  } catch (_) {
    return structuredClone(DADOS_BASE);
  }
}

function salvarDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function fmtKz(v) {
  return `${Number(v || 0).toLocaleString("pt-AO")} Kz`;
}

function calcularSaldo() {
  const delta = db.movimentos.reduce(
    (acc, m) => acc + (m.tipo === "entrada" ? Number(m.valor) : -Number(m.valor)),
    0
  );
  return db.saldoBase + delta;
}

function syncScreens() {
  const landing = document.getElementById("landingScreen");
  const app = document.getElementById("appScreen");
  if (db.user) {
    landing.classList.add("hidden");
    app.classList.remove("hidden");
    renderCard();
  } else {
    app.classList.add("hidden");
    landing.classList.remove("hidden");
  }
}

function renderCard() {
  const totalInv = db.investimentos.reduce((a, b) => a + Number(b.valor), 0);
  const totalDiv = db.dividas.reduce((a, b) => a + Number(b.valor), 0);

  document.getElementById("userDisplayName").textContent = db.user?.nome || "Usuário S. Crédito";
  document.getElementById("cardSaldo").textContent = fmtKz(calcularSaldo());
  document.getElementById("cardEconomias").textContent = fmtKz(db.economias);
  document.getElementById("cardInvestimentos").textContent = fmtKz(totalInv);
  document.getElementById("cardDividas").textContent = fmtKz(totalDiv);
}

function abrirDrawer(acao) {
  const drawer = document.getElementById("actionDrawer");
  const title = document.getElementById("drawerTitle");
  const body = document.getElementById("drawerBody");
  drawer.classList.remove("hidden");

  if (acao === "gastos" || acao === "ganhos") {
    const isGasto = acao === "gastos";
    title.textContent = isGasto ? "Apontar Gastos" : "Apontar Ganhos";
    const itens = db.movimentos.filter((m) => m.tipo === (isGasto ? "saida" : "entrada"));

    body.innerHTML = `
      <form id="txQuickForm" class="form-stack">
        <label class="field">
          <span>Valor (Kz)</span>
          <input id="txVal" type="number" min="10" required placeholder="Ex: 2500" />
        </label>
        <label class="field">
          <span>Descrição</span>
          <input id="txDesc" type="text" required placeholder="${isGasto ? "Ex: Táxi, energia" : "Ex: Venda, salário"}" />
        </label>
        <button class="btn-solid" type="submit">${isGasto ? "Salvar Gasto" : "Salvar Ganho"}</button>
      </form>
      <div class="list-simple">
        ${itens.map((i) => `<div class="list-row"><span>${i.desc}</span><strong class="${isGasto ? "negativo" : "positivo"}">${fmtKz(i.valor)}</strong></div>`).join("")}
      </div>
    `;

    document.getElementById("txQuickForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = Number(document.getElementById("txVal").value);
      const desc = document.getElementById("txDesc").value.trim();
      if (!desc || valor < 10) return;
      db.movimentos.unshift({ id: Date.now(), tipo: isGasto ? "saida" : "entrada", desc, valor, cat: title.textContent });
      salvarDB();
      renderCard();
      abrirDrawer(acao);
    });
    return;
  }

  if (acao === "economias") {
    title.textContent = "Economias";
    body.innerHTML = `
      <p class="muted">Total guardado: <strong>${fmtKz(db.economias)}</strong></p>
      <form id="ecoForm" class="form-stack" style="margin-top:10px;">
        <label class="field">
          <span>Adicionar às economias (Kz)</span>
          <input id="ecoVal" type="number" min="100" required />
        </label>
        <button class="btn-solid" type="submit">Guardar</button>
      </form>
    `;
    document.getElementById("ecoForm").addEventListener("submit", (e) => {
      e.preventDefault();
      db.economias += Number(document.getElementById("ecoVal").value || 0);
      salvarDB();
      renderCard();
      abrirDrawer("economias");
    });
    return;
  }

  if (acao === "investimentos") {
    title.textContent = "Investimentos";
    body.innerHTML = `<div class="list-simple">${db.investimentos.map((i) => `<div class="list-row"><span>${i.nome} (${i.risco})</span><strong>${fmtKz(i.valor)}</strong></div>`).join("")}</div>`;
    return;
  }

  if (acao === "creditos") {
    title.textContent = "Pedir Créditos (P2P)";
    body.innerHTML = `
      <form id="credForm" class="form-stack">
        <label class="field"><span>Valor desejado (Kz)</span><input id="credVal" type="number" min="5000" required /></label>
        <label class="field"><span>Prazo</span><select id="credPrazo"><option>1 mês</option><option selected>3 meses</option><option>6 meses</option></select></label>
        <button class="btn-solid" type="submit">Enviar Pedido</button>
      </form>
      <div class="list-simple">${db.creditos.map((c) => `<div class="list-row"><span>${c.perfil} • ${c.prazo}</span><strong>${fmtKz(c.valor)}</strong></div>`).join("")}</div>
    `;
    document.getElementById("credForm").addEventListener("submit", (e) => {
      e.preventDefault();
      db.creditos.unshift({
        perfil: db.user?.nome || "Solicitante",
        valor: Number(document.getElementById("credVal").value),
        prazo: document.getElementById("credPrazo").value,
        status: "Em fila"
      });
      salvarDB();
      abrirDrawer("creditos");
    });
    return;
  }

  if (acao === "dividas") {
    title.textContent = "Dívidas";
    body.innerHTML = `<div class="list-simple">${db.dividas.map((d) => `<div class="list-row"><span>${d.pessoa} (${d.prazo})</span><strong class="negativo">${fmtKz(d.valor)}</strong></div>`).join("")}</div>`;
    return;
  }

  if (acao === "devedores") {
    title.textContent = "Devedores";
    body.innerHTML = `<div class="list-simple">${db.devedores.map((d) => `<div class="list-row"><span>${d.pessoa} (${d.prazo})</span><strong class="positivo">${fmtKz(d.valor)}</strong></div>`).join("")}</div>`;
  }
}

function pesquisar(termo) {
  const q = termo.trim().toLowerCase();
  const drawer = document.getElementById("actionDrawer");
  if (!q) {
    drawer.classList.add("hidden");
    return;
  }

  const hits = [
    ...db.movimentos.filter((m) => m.desc.toLowerCase().includes(q)).map((m) => `${m.cat}: ${m.desc} (${fmtKz(m.valor)})`),
    ...db.dividas.filter((d) => d.pessoa.toLowerCase().includes(q)).map((d) => `Dívida: ${d.pessoa} (${fmtKz(d.valor)})`),
    ...db.devedores.filter((d) => d.pessoa.toLowerCase().includes(q)).map((d) => `Devedor: ${d.pessoa} (${fmtKz(d.valor)})`),
    ...db.investimentos.filter((i) => i.nome.toLowerCase().includes(q)).map((i) => `Investimento: ${i.nome} (${fmtKz(i.valor)})`)
  ];

  drawer.classList.remove("hidden");
  document.getElementById("drawerTitle").textContent = `Busca: "${termo}"`;
  document.getElementById("drawerBody").innerHTML = hits.length
    ? `<div class="list-simple">${hits.map((h) => `<div class="list-row"><span>${h}</span></div>`).join("")}</div>`
    : `<p class="muted">Nenhum resultado encontrado.</p>`;
}

// Eventos
document.getElementById("btnOpenSignup").addEventListener("click", () => {
  authMode = "signup";
  document.getElementById("authModalTitle").textContent = "Cadastrar-se";
  document.getElementById("authBalanceField").classList.remove("hidden");
  document.getElementById("authModal").classList.remove("hidden");
});

document.getElementById("btnOpenLogin").addEventListener("click", () => {
  authMode = "login";
  document.getElementById("authModalTitle").textContent = "Conectar";
  document.getElementById("authBalanceField").classList.add("hidden");
  document.getElementById("authModal").classList.remove("hidden");
});

document.getElementById("btnCloseAuth").addEventListener("click", () => {
  document.getElementById("authModal").classList.add("hidden");
});

document.getElementById("authForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = document.getElementById("authName").value.trim() || "Usuário";
  const contato = document.getElementById("authContact").value.trim();
  if (authMode === "signup") {
    db.saldoBase = Number(document.getElementById("authBalance").value || 0);
  }
  db.user = { nome, contato };
  salvarDB();
  document.getElementById("authModal").classList.add("hidden");
  syncScreens();
});

document.getElementById("btnLogout").addEventListener("click", () => {
  db.user = null;
  salvarDB();
  syncScreens();
});

document.querySelectorAll(".express-tile").forEach((btn) => {
  btn.addEventListener("click", () => abrirDrawer(btn.dataset.action));
});

document.getElementById("btnCloseDrawer").addEventListener("click", () => {
  document.getElementById("actionDrawer").classList.add("hidden");
});

document.getElementById("searchInput").addEventListener("input", (e) => pesquisar(e.target.value));

syncScreens();
