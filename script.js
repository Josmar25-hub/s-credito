/**
 * S. Crédito — Lógica principal do protótipo Express (Foco Pessoal)
 * Inclui: olho para mostrar/ocultar saldo, menu hambúrguer (3 barras),
 * Definições com Modo Escuro persistido e busca instantânea.
 */

const STORAGE_KEY = "scredito_express_v3";

const DADOS_BASE = {
  user: {
    nome: "Emanuel Costa",
    contato: "emanuel@scredito.ao"
  },
  preferences: {
    darkMode: false,
    hideBalance: false
  },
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
    { id: 10, pessoa: "Loja EletroSul", valor: 45000, prazo: "15 dias" }
  ],
  devedores: [
    { id: 20, pessoa: "Carlos M.", valor: 20000, prazo: "5 dias" }
  ],
  creditos: [
    { id: 30, perfil: "Tomador #01", valor: 150000, prazo: "3 meses", status: "Alta prioridade" }
  ]
};

let db = carregarDB();
let authMode = "signup";

function carregarDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DADOS_BASE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DADOS_BASE),
      ...parsed,
      preferences: {
        ...DADOS_BASE.preferences,
        ...(parsed.preferences || {})
      },
      movimentos: Array.isArray(parsed.movimentos) ? parsed.movimentos : DADOS_BASE.movimentos,
      investimentos: Array.isArray(parsed.investimentos) ? parsed.investimentos : DADOS_BASE.investimentos,
      dividas: Array.isArray(parsed.dividas) ? parsed.dividas : DADOS_BASE.dividas,
      devedores: Array.isArray(parsed.devedores) ? parsed.devedores : DADOS_BASE.devedores,
      creditos: Array.isArray(parsed.creditos) ? parsed.creditos : DADOS_BASE.creditos
    };
  } catch (_) {
    return structuredClone(DADOS_BASE);
  }
}

function salvarDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function fmtKz(valor) {
  return `${Number(valor || 0).toLocaleString("pt-AO")} Kz`;
}

function maskMoney(valor) {
  return db.preferences.hideBalance ? "••••••" : fmtKz(valor);
}

function escapeHtml(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function calcularSaldo() {
  const delta = db.movimentos.reduce((acc, m) => {
    const v = Number(m.valor || 0);
    return acc + (m.tipo === "entrada" ? v : -v);
  }, 0);
  return Number(db.saldoBase || 0) + delta;
}

function aplicarPreferencias() {
  const isDark = Boolean(db.preferences.darkMode);
  document.body.classList.toggle("dark-mode", isDark);

  const toggle = document.getElementById("btnToggleDarkMode");
  if (toggle) {
    toggle.setAttribute("aria-checked", String(isDark));
  }

  const hidden = Boolean(db.preferences.hideBalance);
  const eyeBtn = document.getElementById("btnToggleBalance");
  const eyeOpen = document.getElementById("eyeOpenIcon");
  const eyeClosed = document.getElementById("eyeClosedIcon");
  if (eyeBtn && eyeOpen && eyeClosed) {
    eyeBtn.setAttribute("aria-pressed", String(hidden));
    eyeOpen.classList.toggle("hidden", hidden);
    eyeClosed.classList.toggle("hidden", !hidden);
  }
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
  aplicarPreferencias();
}

function renderCard() {
  const totalInv = db.investimentos.reduce((acc, item) => acc + Number(item.valor || 0), 0);
  const totalDiv = db.dividas.reduce((acc, item) => acc + Number(item.valor || 0), 0);

  document.getElementById("userDisplayName").textContent = db.user?.nome || "Usuário S. Crédito";

  const contactSub = document.getElementById("userContactSub");
  if (contactSub) {
    contactSub.textContent = db.user?.contato || "";
  }

  document.getElementById("cardSaldo").textContent = maskMoney(calcularSaldo());
  document.getElementById("cardEconomias").textContent = maskMoney(db.economias);
  document.getElementById("cardInvestimentos").textContent = maskMoney(totalInv);
  document.getElementById("cardDividas").textContent = maskMoney(totalDiv);
}

function fecharDrawer() {
  document.getElementById("actionDrawer").classList.add("hidden");
}

function abrirMenuLateral(abrir) {
  document.getElementById("sideMenu").classList.toggle("hidden", !abrir);
  document.getElementById("sideMenuBackdrop").classList.toggle("hidden", !abrir);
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
          <input id="txVal" type="number" min="10" step="1" required placeholder="Ex: 2500" />
        </label>
        <label class="field">
          <span>Descrição</span>
          <input id="txDesc" type="text" maxlength="80" required placeholder="${
            isGasto ? "Ex: Táxi, energia, alimentação" : "Ex: Venda, salário, bônus"
          }" />
        </label>
        <button class="btn-solid" type="submit">${isGasto ? "Salvar Gasto" : "Salvar Ganho"}</button>
      </form>
      <div class="list-simple">
        ${
          itens.length
            ? itens
                .map(
                  (i) => `
                  <div class="list-row">
                    <span>${escapeHtml(i.desc)}</span>
                    <strong class="${isGasto ? "negativo" : "positivo"}">${maskMoney(i.valor)}</strong>
                  </div>`
                )
                .join("")
            : `<p class="muted">Nenhum registro ainda.</p>`
        }
      </div>
    `;

    document.getElementById("txQuickForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = Number(document.getElementById("txVal").value);
      const desc = document.getElementById("txDesc").value.trim();
      if (!desc || Number.isNaN(valor) || valor < 10) return;

      db.movimentos.unshift({
        id: Date.now(),
        tipo: isGasto ? "saida" : "entrada",
        desc,
        valor,
        cat: isGasto ? "Gastos" : "Ganhos"
      });
      salvarDB();
      renderCard();
      abrirDrawer(acao);
    });
    return;
  }

  if (acao === "economias") {
    title.textContent = "Economias";
    body.innerHTML = `
      <p class="muted">Total guardado: <strong>${maskMoney(db.economias)}</strong></p>
      <form id="ecoForm" class="form-stack" style="margin-top:10px;">
        <label class="field">
          <span>Adicionar às economias (Kz)</span>
          <input id="ecoVal" type="number" min="100" step="100" required placeholder="Ex: 10000" />
        </label>
        <button class="btn-solid" type="submit">Guardar</button>
      </form>
    `;

    document.getElementById("ecoForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const add = Number(document.getElementById("ecoVal").value || 0);
      if (add <= 0) return;
      db.economias = Number(db.economias || 0) + add;
      salvarDB();
      renderCard();
      abrirDrawer("economias");
    });
    return;
  }

  if (acao === "investimentos") {
    title.textContent = "Investimentos";
    body.innerHTML = `
      <form id="invForm" class="form-stack">
        <label class="field">
          <span>Nome da posição</span>
          <input id="invNome" type="text" maxlength="60" required placeholder="Ex: Fundo S. Crédito" />
        </label>
        <label class="field">
          <span>Valor aplicado (Kz)</span>
          <input id="invVal" type="number" min="1000" step="100" required placeholder="Ex: 50000" />
        </label>
        <label class="field">
          <span>Risco</span>
          <select id="invRisco">
            <option value="Baixo">Baixo</option>
            <option value="Médio" selected>Médio</option>
            <option value="Alto">Alto</option>
          </select>
        </label>
        <button class="btn-solid" type="submit">Adicionar Investimento</button>
      </form>
      <div class="list-simple">
        ${db.investimentos
          .map(
            (i) => `
            <div class="list-row">
              <span>${escapeHtml(i.nome)} (${escapeHtml(i.risco)})</span>
              <strong>${maskMoney(i.valor)}</strong>
            </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("invForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = document.getElementById("invNome").value.trim();
      const valor = Number(document.getElementById("invVal").value);
      const risco = document.getElementById("invRisco").value;
      if (!nome || Number.isNaN(valor) || valor < 1000) return;

      db.investimentos.unshift({ nome, valor, risco });
      salvarDB();
      renderCard();
      abrirDrawer("investimentos");
    });
    return;
  }

  if (acao === "creditos") {
    title.textContent = "Pedir Créditos (P2P)";
    body.innerHTML = `
      <form id="credForm" class="form-stack">
        <label class="field">
          <span>Valor desejado (Kz)</span>
          <input id="credVal" type="number" min="5000" step="500" required placeholder="Ex: 150000" />
        </label>
        <label class="field">
          <span>Prazo</span>
          <select id="credPrazo">
            <option value="1 mês">1 mês</option>
            <option value="3 meses" selected>3 meses</option>
            <option value="6 meses">6 meses</option>
          </select>
        </label>
        <button class="btn-solid" type="submit">Enviar Pedido</button>
      </form>
      <div class="list-simple">
        ${db.creditos
          .map(
            (c) => `
            <div class="list-row">
              <span>${escapeHtml(c.perfil)} • ${escapeHtml(c.prazo)} (${escapeHtml(c.status)})</span>
              <strong>${maskMoney(c.valor)}</strong>
            </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("credForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = Number(document.getElementById("credVal").value);
      const prazo = document.getElementById("credPrazo").value;
      if (Number.isNaN(valor) || valor < 5000) return;

      db.creditos.unshift({
        perfil: db.user?.nome || "Solicitante",
        valor,
        prazo,
        status: "Em fila"
      });
      salvarDB();
      abrirDrawer("creditos");
    });
    return;
  }

  if (acao === "dividas") {
    title.textContent = "Dívidas";
    body.innerHTML = `
      <form id="divForm" class="form-stack">
        <label class="field">
          <span>Credor / Descrição</span>
          <input id="divPessoa" type="text" maxlength="60" required placeholder="Ex: Renda da casa" />
        </label>
        <label class="field">
          <span>Valor (Kz)</span>
          <input id="divVal" type="number" min="100" step="100" required placeholder="Ex: 30000" />
        </label>
        <label class="field">
          <span>Prazo</span>
          <input id="divPrazo" type="text" maxlength="30" required placeholder="Ex: 10 dias" />
        </label>
        <button class="btn-solid" type="submit">Registar Dívida</button>
      </form>
      <div class="list-simple">
        ${db.dividas
          .map(
            (d) => `
            <div class="list-row">
              <span>${escapeHtml(d.pessoa)} (${escapeHtml(d.prazo)})</span>
              <strong class="negativo">${maskMoney(d.valor)}</strong>
            </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("divForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const pessoa = document.getElementById("divPessoa").value.trim();
      const valor = Number(document.getElementById("divVal").value);
      const prazo = document.getElementById("divPrazo").value.trim();
      if (!pessoa || !prazo || Number.isNaN(valor) || valor < 100) return;

      db.dividas.unshift({ id: Date.now(), pessoa, valor, prazo });
      salvarDB();
      renderCard();
      abrirDrawer("dividas");
    });
    return;
  }

  if (acao === "devedores") {
    title.textContent = "Devedores";
    body.innerHTML = `
      <form id="devForm" class="form-stack">
        <label class="field">
          <span>Nome do devedor</span>
          <input id="devPessoa" type="text" maxlength="60" required placeholder="Ex: João S." />
        </label>
        <label class="field">
          <span>Valor a receber (Kz)</span>
          <input id="devVal" type="number" min="100" step="100" required placeholder="Ex: 15000" />
        </label>
        <label class="field">
          <span>Prazo</span>
          <input id="devPrazo" type="text" maxlength="30" required placeholder="Ex: 7 dias" />
        </label>
        <button class="btn-solid" type="submit">Registar Devedor</button>
      </form>
      <div class="list-simple">
        ${db.devedores
          .map(
            (d) => `
            <div class="list-row">
              <span>${escapeHtml(d.pessoa)} (${escapeHtml(d.prazo)})</span>
              <strong class="positivo">${maskMoney(d.valor)}</strong>
            </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("devForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const pessoa = document.getElementById("devPessoa").value.trim();
      const valor = Number(document.getElementById("devVal").value);
      const prazo = document.getElementById("devPrazo").value.trim();
      if (!pessoa || !prazo || Number.isNaN(valor) || valor < 100) return;

      db.devedores.unshift({ id: Date.now(), pessoa, valor, prazo });
      salvarDB();
      abrirDrawer("devedores");
    });
  }
}

function pesquisar(termo) {
  const q = termo.trim().toLowerCase();
  const drawer = document.getElementById("actionDrawer");

  if (!q) {
    fecharDrawer();
    return;
  }

  const hits = [
    ...db.movimentos
      .filter((m) => m.desc.toLowerCase().includes(q) || m.cat.toLowerCase().includes(q))
      .map((m) => `${m.cat}: ${m.desc} (${maskMoney(m.valor)})`),
    ...db.dividas
      .filter((d) => d.pessoa.toLowerCase().includes(q))
      .map((d) => `Dívida: ${d.pessoa} (${maskMoney(d.valor)})`),
    ...db.devedores
      .filter((d) => d.pessoa.toLowerCase().includes(q))
      .map((d) => `Devedor: ${d.pessoa} (${maskMoney(d.valor)})`),
    ...db.investimentos
      .filter((i) => i.nome.toLowerCase().includes(q) || i.risco.toLowerCase().includes(q))
      .map((i) => `Investimento: ${i.nome} (${maskMoney(i.valor)})`),
    ...db.creditos
      .filter((c) => c.perfil.toLowerCase().includes(q) || c.status.toLowerCase().includes(q))
      .map((c) => `Crédito P2P: ${c.perfil} (${maskMoney(c.valor)})`)
  ];

  drawer.classList.remove("hidden");
  document.getElementById("drawerTitle").textContent = `Busca: "${termo}"`;
  document.getElementById("drawerBody").innerHTML = hits.length
    ? `<div class="list-simple">${hits.map((h) => `<div class="list-row"><span>${escapeHtml(h)}</span></div>`).join("")}</div>`
    : `<p class="muted">Nenhum resultado encontrado.</p>`;
}

// Eventos de autenticação (Landing -> App)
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
  abrirMenuLateral(false);
  fecharDrawer();
  syncScreens();
});

// Menu hambúrguer e Definições
document.getElementById("btnOpenMenu").addEventListener("click", () => abrirMenuLateral(true));
document.getElementById("btnCloseMenu").addEventListener("click", () => abrirMenuLateral(false));
document.getElementById("sideMenuBackdrop").addEventListener("click", () => abrirMenuLateral(false));

document.getElementById("btnToggleDarkMode").addEventListener("click", () => {
  db.preferences.darkMode = !db.preferences.darkMode;
  salvarDB();
  aplicarPreferencias();
});

document.getElementById("btnToggleBalance").addEventListener("click", () => {
  db.preferences.hideBalance = !db.preferences.hideBalance;
  salvarDB();
  aplicarPreferencias();
  renderCard();
});

// Eventos do painel Express
document.querySelectorAll(".express-tile").forEach((btn) => {
  btn.addEventListener("click", () => abrirDrawer(btn.dataset.action));
});

document.getElementById("btnCloseDrawer").addEventListener("click", fecharDrawer);

document.getElementById("searchInput").addEventListener("input", (e) => {
  pesquisar(e.target.value);
});

const btnResetDemo = document.getElementById("btnResetDemo");
if (btnResetDemo) {
  btnResetDemo.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    db = structuredClone(DADOS_BASE);
    salvarDB();
    abrirMenuLateral(false);
    fecharDrawer();
    syncScreens();
  });
}

// Inicialização
syncScreens();
