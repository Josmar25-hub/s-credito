/**
 * S. Crédito — SPA com Rotas Profissionais (#home, #gastos, #ganhos, etc.)
 * Suporta histórico do navegador (hashchange), botão Voltar, Modo Escuro,
 * olho de privacidade para saldo e busca instantânea.
 */

const STORAGE_KEY = "scredito_express_v5";

const ROUTES = [
  "home",
  "gastos",
  "ganhos",
  "economias",
  "investimentos",
  "creditos",
  "dividas",
  "devedores"
];

const ROUTE_TITLES = {
  home: "Painel Principal",
  gastos: "Gastos",
  ganhos: "Ganhos",
  economias: "Economias",
  investimentos: "Investimentos",
  creditos: "Pedir Créditos (P2P)",
  dividas: "Dívidas",
  devedores: "Devedores"
};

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

function getCurrentRoute() {
  const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  return ROUTES.includes(hash) ? hash : "home";
}

function navigateTo(route) {
  const safeRoute = ROUTES.includes(route) ? route : "home";
  abrirMenuLateral(false);
  document.getElementById("searchInput").value = "";
  document.getElementById("searchResultsView").classList.add("hidden");

  if (window.location.hash !== `#${safeRoute}`) {
    window.location.hash = `#${safeRoute}`;
  } else {
    renderRoute();
  }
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

function renderHomeCard() {
  document.getElementById("userDisplayName").textContent = db.user?.nome || "Usuário S. Crédito";
  const contactSub = document.getElementById("userContactSub");
  if (contactSub) {
    contactSub.textContent = db.user?.contato || "";
  }
  document.getElementById("cardSaldo").textContent = maskMoney(calcularSaldo());
}

function backHeaderHtml(title) {
  return `
    <div class="page-header">
      <button class="back-btn" data-back-home type="button">← Voltar</button>
      <h2>${escapeHtml(title)}</h2>
    </div>
  `;
}

function bindBackButtons(container) {
  container.querySelectorAll("[data-back-home]").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo("home"));
  });
}

function renderRoute() {
  const route = getCurrentRoute();

  ROUTES.forEach((r) => {
    const view = document.getElementById(`view-${r}`);
    if (view) {
      view.classList.toggle("hidden", r !== route);
    }
  });

  if (route === "home") {
    renderHomeCard();
    return;
  }

  const container = document.getElementById(`view-${route}`);
  if (!container) return;

  if (route === "gastos" || route === "ganhos") {
    const isGasto = route === "gastos";
    const itens = db.movimentos.filter((m) => m.tipo === (isGasto ? "saida" : "entrada"));
    const total = itens.reduce((acc, i) => acc + Number(i.valor || 0), 0);

    container.innerHTML = `
      ${backHeaderHtml(ROUTE_TITLES[route])}
      <div class="page-card">
        <p class="muted">Total acumulado</p>
        <div class="page-kpi ${isGasto ? "negativo" : "positivo"}">${maskMoney(total)}</div>
        <form id="routeTxForm" class="form-stack">
          <label class="field">
            <span>Valor (Kz)</span>
            <input id="rTxVal" type="number" min="10" step="1" required placeholder="Ex: 2500" />
          </label>
          <label class="field">
            <span>Descrição</span>
            <input id="rTxDesc" type="text" maxlength="80" required placeholder="${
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
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeTxForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = Number(container.querySelector("#rTxVal").value);
      const desc = container.querySelector("#rTxDesc").value.trim();
      if (!desc || Number.isNaN(valor) || valor < 10) return;

      db.movimentos.unshift({
        id: Date.now(),
        tipo: isGasto ? "saida" : "entrada",
        desc,
        valor,
        cat: isGasto ? "Gastos" : "Ganhos"
      });
      salvarDB();
      renderRoute();
    });
    return;
  }

  if (route === "economias") {
    container.innerHTML = `
      ${backHeaderHtml("Economias")}
      <div class="page-card">
        <p class="muted">Total guardado</p>
        <div class="page-kpi positivo">${maskMoney(db.economias)}</div>
        <form id="routeEcoForm" class="form-stack">
          <label class="field">
            <span>Adicionar às economias (Kz)</span>
            <input id="rEcoVal" type="number" min="100" step="100" required placeholder="Ex: 10000" />
          </label>
          <button class="btn-solid" type="submit">Guardar</button>
        </form>
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeEcoForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const add = Number(container.querySelector("#rEcoVal").value || 0);
      if (add <= 0) return;
      db.economias = Number(db.economias || 0) + add;
      salvarDB();
      renderRoute();
    });
    return;
  }

  if (route === "investimentos") {
    const total = db.investimentos.reduce((acc, i) => acc + Number(i.valor || 0), 0);
    container.innerHTML = `
      ${backHeaderHtml("Investimentos")}
      <div class="page-card">
        <p class="muted">Total aplicado</p>
        <div class="page-kpi">${maskMoney(total)}</div>
        <form id="routeInvForm" class="form-stack">
          <label class="field">
            <span>Nome da posição</span>
            <input id="rInvNome" type="text" maxlength="60" required placeholder="Ex: Fundo S. Crédito" />
          </label>
          <label class="field">
            <span>Valor aplicado (Kz)</span>
            <input id="rInvVal" type="number" min="1000" step="100" required placeholder="Ex: 50000" />
          </label>
          <label class="field">
            <span>Risco</span>
            <select id="rInvRisco">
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
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeInvForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = container.querySelector("#rInvNome").value.trim();
      const valor = Number(container.querySelector("#rInvVal").value);
      const risco = container.querySelector("#rInvRisco").value;
      if (!nome || Number.isNaN(valor) || valor < 1000) return;
      db.investimentos.unshift({ nome, valor, risco });
      salvarDB();
      renderRoute();
    });
    return;
  }

  if (route === "creditos") {
    container.innerHTML = `
      ${backHeaderHtml("Pedir Créditos (P2P)")}
      <div class="page-card">
        <form id="routeCredForm" class="form-stack">
          <label class="field">
            <span>Valor desejado (Kz)</span>
            <input id="rCredVal" type="number" min="5000" step="500" required placeholder="Ex: 150000" />
          </label>
          <label class="field">
            <span>Prazo</span>
            <select id="rCredPrazo">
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
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeCredForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = Number(container.querySelector("#rCredVal").value);
      const prazo = container.querySelector("#rCredPrazo").value;
      if (Number.isNaN(valor) || valor < 5000) return;
      db.creditos.unshift({
        perfil: db.user?.nome || "Solicitante",
        valor,
        prazo,
        status: "Em fila"
      });
      salvarDB();
      renderRoute();
    });
    return;
  }

  if (route === "dividas") {
    const total = db.dividas.reduce((acc, d) => acc + Number(d.valor || 0), 0);
    container.innerHTML = `
      ${backHeaderHtml("Dívidas")}
      <div class="page-card">
        <p class="muted">Total a pagar</p>
        <div class="page-kpi negativo">${maskMoney(total)}</div>
        <form id="routeDivForm" class="form-stack">
          <label class="field">
            <span>Credor / Descrição</span>
            <input id="rDivPessoa" type="text" maxlength="60" required placeholder="Ex: Renda da casa" />
          </label>
          <label class="field">
            <span>Valor (Kz)</span>
            <input id="rDivVal" type="number" min="100" step="100" required placeholder="Ex: 30000" />
          </label>
          <label class="field">
            <span>Prazo</span>
            <input id="rDivPrazo" type="text" maxlength="30" required placeholder="Ex: 10 dias" />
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
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeDivForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const pessoa = container.querySelector("#rDivPessoa").value.trim();
      const valor = Number(container.querySelector("#rDivVal").value);
      const prazo = container.querySelector("#rDivPrazo").value.trim();
      if (!pessoa || !prazo || Number.isNaN(valor) || valor < 100) return;
      db.dividas.unshift({ id: Date.now(), pessoa, valor, prazo });
      salvarDB();
      renderRoute();
    });
    return;
  }

  if (route === "devedores") {
    const total = db.devedores.reduce((acc, d) => acc + Number(d.valor || 0), 0);
    container.innerHTML = `
      ${backHeaderHtml("Devedores")}
      <div class="page-card">
        <p class="muted">Total a receber</p>
        <div class="page-kpi positivo">${maskMoney(total)}</div>
        <form id="routeDevForm" class="form-stack">
          <label class="field">
            <span>Nome do devedor</span>
            <input id="rDevPessoa" type="text" maxlength="60" required placeholder="Ex: João S." />
          </label>
          <label class="field">
            <span>Valor a receber (Kz)</span>
            <input id="rDevVal" type="number" min="100" step="100" required placeholder="Ex: 15000" />
          </label>
          <label class="field">
            <span>Prazo</span>
            <input id="rDevPrazo" type="text" maxlength="30" required placeholder="Ex: 7 dias" />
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
      </div>
    `;
    bindBackButtons(container);

    container.querySelector("#routeDevForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const pessoa = container.querySelector("#rDevPessoa").value.trim();
      const valor = Number(container.querySelector("#rDevVal").value);
      const prazo = container.querySelector("#rDevPrazo").value.trim();
      if (!pessoa || !prazo || Number.isNaN(valor) || valor < 100) return;
      db.devedores.unshift({ id: Date.now(), pessoa, valor, prazo });
      salvarDB();
      renderRoute();
    });
  }
}

function abrirMenuLateral(abrir) {
  document.getElementById("sideMenu").classList.toggle("hidden", !abrir);
  document.getElementById("sideMenuBackdrop").classList.toggle("hidden", !abrir);
}

function pesquisar(termo) {
  const q = termo.trim().toLowerCase();
  const searchView = document.getElementById("searchResultsView");

  if (!q) {
    searchView.classList.add("hidden");
    renderRoute();
    return;
  }

  ROUTES.forEach((r) => {
    const el = document.getElementById(`view-${r}`);
    if (el) el.classList.add("hidden");
  });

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

  searchView.classList.remove("hidden");
  document.getElementById("searchResultsTitle").textContent = `Busca: "${termo}"`;
  document.getElementById("searchResultsBody").innerHTML = hits.length
    ? `<div class="list-simple">${hits.map((h) => `<div class="list-row"><span>${escapeHtml(h)}</span></div>`).join("")}</div>`
    : `<p class="muted">Nenhum resultado encontrado.</p>`;
}

function syncScreens() {
  const landing = document.getElementById("landingScreen");
  const app = document.getElementById("appScreen");

  if (db.user) {
    landing.classList.add("hidden");
    app.classList.remove("hidden");
    renderRoute();
  } else {
    app.classList.add("hidden");
    landing.classList.remove("hidden");
  }
  aplicarPreferencias();
}

// Eventos de autenticação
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
  syncScreens();
});

// Menu lateral e rotas
document.getElementById("btnOpenMenu").addEventListener("click", () => abrirMenuLateral(true));
document.getElementById("btnCloseMenu").addEventListener("click", () => abrirMenuLateral(false));
document.getElementById("sideMenuBackdrop").addEventListener("click", () => abrirMenuLateral(false));

document.querySelectorAll(".menu-item[data-route]").forEach((btn) => {
  btn.addEventListener("click", () => navigateTo(btn.dataset.route));
});

document.querySelectorAll(".express-tile[data-route]").forEach((btn) => {
  btn.addEventListener("click", () => navigateTo(btn.dataset.route));
});

document.getElementById("btnNavSettings").addEventListener("click", () => {
  const panel = document.getElementById("settingsPanel");
  const btn = document.getElementById("btnNavSettings");
  const isHidden = panel.classList.toggle("hidden");
  btn.setAttribute("aria-expanded", String(!isHidden));
});

document.getElementById("btnToggleDarkMode").addEventListener("click", () => {
  db.preferences.darkMode = !db.preferences.darkMode;
  salvarDB();
  aplicarPreferencias();
});

document.getElementById("btnToggleBalance").addEventListener("click", () => {
  db.preferences.hideBalance = !db.preferences.hideBalance;
  salvarDB();
  aplicarPreferencias();
  renderRoute();
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  pesquisar(e.target.value);
});

document.getElementById("btnClearSearch").addEventListener("click", () => {
  document.getElementById("searchInput").value = "";
  pesquisar("");
});

const btnResetDemo = document.getElementById("btnResetDemo");
if (btnResetDemo) {
  btnResetDemo.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    db = structuredClone(DADOS_BASE);
    salvarDB();
    abrirMenuLateral(false);
    navigateTo("home");
    syncScreens();
  });
}

window.addEventListener("hashchange", () => {
  if (db.user) {
    renderRoute();
  }
});

// Inicialização
syncScreens();
