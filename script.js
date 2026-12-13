// Estado inicial de demonstração para a S.crédito
const hoje = new Date();
const diasAtras = (n) => {
  const d = new Date(hoje);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const DADOS_INICIAIS = {
  pessoal: {
    saldoBase: 145000,
    transacoes: [
      { id: 1, data: diasAtras(0), descricao: "Táxi até o trabalho", categoria: "Transporte / Táxi", tipo: "saida", valor: 2500, fixo: false },
      { id: 2, data: diasAtras(1), descricao: "Renda / Salário base", categoria: "Outros", tipo: "entrada", valor: 180000, fixo: true },
      { id: 3, data: diasAtras(3), descricao: "Energia elétrica e água", categoria: "Casa & Contas", tipo: "saida", valor: 18500, fixo: true },
      { id: 4, data: diasAtras(6), descricao: "Compras de alimentação", categoria: "Alimentação", tipo: "saida", valor: 32000, fixo: true },
      { id: 5, data: diasAtras(12), descricao: "Pacote internet & TV", categoria: "Internet & TV", tipo: "saida", valor: 12000, fixo: true }
    ],
    dividas: [
      { pessoa: "Loja EletroSul", valor: 45000, inicio: diasAtras(15), vencimento: diasAtras(-15), tipo: "pagar" }
    ],
    devedores: [
      { pessoa: "Carlos M.", valor: 20000, inicio: diasAtras(10), vencimento: diasAtras(-5), tipo: "receber" }
    ],
    investimentos: [
      { nome: "Reserva de Liquidez / Poupança", valor: 90000, risco: "baixo", retorno: "8% a.a." },
      { nome: "Pool P2P Verificado (3 meses)", valor: 50000, risco: "medio", retorno: "14% no ciclo" }
    ]
  },
  empresa: {
    saldoBase: 420000,
    transacoes: [
      { id: 101, data: diasAtras(0), descricao: "Venda de mercadorias (lote)", categoria: "Operação / Negócio", tipo: "entrada", valor: 260000, fixo: false },
      { id: 102, data: diasAtras(2), descricao: "Entrega / Transporte de carga", categoria: "Transporte / Táxi", tipo: "saida", valor: 15000, fixo: false },
      { id: 103, data: diasAtras(8), descricao: "Aluguel do ponto/espaço", categoria: "Casa & Contas", tipo: "saida", valor: 95000, fixo: true },
      { id: 104, data: diasAtras(20), descricao: "Reposição de estoque", categoria: "Operação / Negócio", tipo: "saida", valor: 140000, fixo: false }
    ],
    dividas: [
      { pessoa: "Fornecedor Atacado Central", valor: 120000, inicio: diasAtras(20), vencimento: diasAtras(-10), tipo: "pagar" }
    ],
    devedores: [
      { pessoa: "Cliente Comercial Kiala", valor: 85000, inicio: diasAtras(7), vencimento: diasAtras(-14), tipo: "receber" }
    ],
    investimentos: [
      { nome: "Fundo de Caixa Operacional", valor: 200000, risco: "baixo", retorno: "7% a.a." },
      { nome: "Crédito Produtivo P2P", valor: 110000, risco: "alto", retorno: "18% no ciclo" }
    ]
  }
};

const FILA_P2P = [
  {
    nome: "Tomador #01 — Perfil Recorrente",
    finalidade: "Reabilitação de espaço comercial",
    valor: 150000,
    prazo: "3 meses",
    juros: "12%",
    historico: "5/5 parcelas pagas em dia",
    prioridade: "Alta Prioridade"
  },
  {
    nome: "Tomador #02 — Trabalhador Assalariado",
    finalidade: "Aquisição de veículo para deslocamento",
    valor: 220000,
    prazo: "6 meses",
    juros: "14%",
    historico: "2/2 parcelas pagas em dia",
    prioridade: "Média-Alta Prioridade"
  },
  {
    nome: "Tomador #03 — Novo Cadastro",
    finalidade: "Expansão de estoque",
    valor: 80000,
    prazo: "2 meses",
    juros: "16%",
    historico: "Sem histórico anterior (em validação)",
    prioridade: "Validação Inicial"
  }
];

let estado = carregarEstado();
let contextoAtual = "pessoal";
let periodoAtual = "mes";

function carregarEstado() {
  const salvo = localStorage.getItem("scredito_proto_v2");
  if (salvo) {
    try {
      return JSON.parse(salvo);
    } catch (_) {
      return structuredClone(DADOS_INICIAIS);
    }
  }
  return structuredClone(DADOS_INICIAIS);
}

function salvarEstado() {
  localStorage.setItem("scredito_proto_v2", JSON.stringify(estado));
}

function formatarKz(valor) {
  return `${Number(valor || 0).toLocaleString("pt-AO")} Kz`;
}

function dentroDoPeriodo(dataIso, periodo) {
  const data = new Date(`${dataIso}T00:00:00`);
  const diffDias = (hoje - data) / (1000 * 60 * 60 * 24);
  if (diffDias < -1) return true;

  switch (periodo) {
    case "dia":
      return diffDias <= 1;
    case "semana":
      return diffDias <= 7;
    case "mes":
      return diffDias <= 30;
    case "ano":
      return diffDias <= 365;
    default:
      return true;
  }
}

function ativarAba(nomeAba) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === nomeAba);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${nomeAba}`);
  });
}

function renderizarTudo() {
  const perfil = estado[contextoAtual];
  const txPeriodo = perfil.transacoes.filter((t) => dentroDoPeriodo(t.data, periodoAtual));

  const entradas = txPeriodo
    .filter((t) => t.tipo === "entrada")
    .reduce((acc, t) => acc + Number(t.valor), 0);

  const saidas = txPeriodo
    .filter((t) => t.tipo === "saida")
    .reduce((acc, t) => acc + Number(t.valor), 0);

  const gastosFixos = txPeriodo
    .filter((t) => t.tipo === "saida" && t.fixo)
    .reduce((acc, t) => acc + Number(t.valor), 0);

  const pctFixos = saidas > 0 ? Math.round((gastosFixos / saidas) * 100) : 0;
  const totalInvestido = perfil.investimentos.reduce((acc, inv) => acc + Number(inv.valor), 0);

  const saldoTotal =
    perfil.saldoBase +
    perfil.transacoes.reduce((acc, t) => acc + (t.tipo === "entrada" ? Number(t.valor) : -Number(t.valor)), 0);

  document.getElementById("contextLabel").textContent =
    `Modo: ${contextoAtual === "pessoal" ? "Pessoal" : "Empresa"}`;
  document.getElementById("dashboardTitle").textContent =
    contextoAtual === "pessoal" ? "Painel Financeiro Pessoal" : "Painel Financeiro Empresarial";

  document.getElementById("kpiSaldo").textContent = formatarKz(saldoTotal);
  document.getElementById("kpiEntradasInfo").textContent = `Entradas no período: ${formatarKz(entradas)}`;
  document.getElementById("kpiInvestido").textContent = formatarKz(totalInvestido);
  document.getElementById("kpiRiscoMedio").textContent = `${perfil.investimentos.length} posições ativas`;
  document.getElementById("kpiGastos").textContent = formatarKz(saidas);
  document.getElementById("kpiFixosPct").textContent = `Gastos fixos: ${pctFixos}% do gasto no período`;

  renderizarCategorias(txPeriodo, saidas, gastosFixos);
  renderizarTabela(perfil.transacoes);
  renderizarDividas(perfil);
  renderizarInvestimentos(perfil.investimentos);
  renderizarFilaP2P();
}

function renderizarCategorias(txPeriodo, totalSaidas, gastosFixos) {
  const container = document.getElementById("categoryBars");
  const resumoFixos = document.getElementById("fixedVsVariableSummary");

  const porCategoria = {};
  txPeriodo
    .filter((t) => t.tipo === "saida")
    .forEach((t) => {
      porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + Number(t.valor);
    });

  const entradasCat = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]);

  if (entradasCat.length === 0 || totalSaidas === 0) {
    container.innerHTML = `<p class="muted small-text">Sem gastos registrados neste período.</p>`;
  } else {
    container.innerHTML = entradasCat
      .map(([cat, valor]) => {
        const pct = Math.round((valor / totalSaidas) * 100);
        return `
          <div>
            <div class="bar-item-head">
              <span>${cat}</span>
              <strong>${formatarKz(valor)} (${pct}%)</strong>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const variaveis = Math.max(0, totalSaidas - gastosFixos);
  resumoFixos.innerHTML = `
    Fixos: <strong>${formatarKz(gastosFixos)}</strong> • Variáveis: <strong>${formatarKz(variaveis)}</strong>
  `;
}

function renderizarTabela(transacoes) {
  const tbody = document.getElementById("txTableBody");
  document.getElementById("txCountBadge").textContent = `${transacoes.length} registros`;

  tbody.innerHTML = [...transacoes]
    .reverse()
    .map((t) => {
      const sinal = t.tipo === "entrada" ? "+" : "-";
      const classe = t.tipo === "entrada" ? "positivo" : "negativo";
      return `
        <tr>
          <td>${t.data}</td>
          <td>${t.descricao}${t.fixo ? ' <span class="badge">Fixo</span>' : ""}</td>
          <td>${t.categoria}</td>
          <td>${t.tipo === "entrada" ? "Entrada" : "Saída"}</td>
          <td class="${classe}">${sinal}${formatarKz(t.valor)}</td>
        </tr>
      `;
    })
    .join("");
}

function renderizarDividas(perfil) {
  const pagarEl = document.getElementById("dividasPagarList");
  const receberEl = document.getElementById("devedoresReceberList");

  pagarEl.innerHTML = perfil.dividas
    .map(
      (d) => `
      <div class="list-row-card">
        <div>
          <strong>${d.pessoa}</strong>
          <div class="muted small-text">Início: ${d.inicio} • Vencimento: ${d.vencimento}</div>
        </div>
        <strong class="negativo">${formatarKz(d.valor)}</strong>
      </div>
    `
    )
    .join("");

  receberEl.innerHTML = perfil.devedores
    .map(
      (d) => `
      <div class="list-row-card">
        <div>
          <strong>${d.pessoa}</strong>
          <div class="muted small-text">Concedido: ${d.inicio} • Previsão: ${d.vencimento}</div>
        </div>
        <strong class="positivo">${formatarKz(d.valor)}</strong>
      </div>
    `
    )
    .join("");
}

function renderizarInvestimentos(lista) {
  const grid = document.getElementById("investimentosGrid");
  const rotuloRisco = { baixo: "Risco Baixo", medio: "Risco Médio", alto: "Risco Alto" };

  grid.innerHTML = lista
    .map(
      (inv) => `
      <article class="card">
        <div class="card-head-row">
          <strong>${inv.nome}</strong>
          <span class="risk-pill risk-${inv.risco}">${rotuloRisco[inv.risco] || inv.risco}</span>
        </div>
        <div class="kpi-value" style="font-size:1.35rem; margin: 10px 0 4px;">${formatarKz(inv.valor)}</div>
        <p class="muted small-text">Retorno estimado: ${inv.retorno}</p>
      </article>
    `
    )
    .join("");
}

function renderizarFilaP2P() {
  const listaEl = document.getElementById("p2pQueueList");
  listaEl.innerHTML = FILA_P2P.map(
    (item, idx) => `
    <div class="list-row-card">
      <div>
        <span class="badge">#${idx + 1} na Fila • ${item.prioridade}</span>
        <h3 style="margin-top:6px; font-size:1rem;">${item.nome}</h3>
        <p class="muted small-text">Finalidade: ${item.finalidade} • Prazo: ${item.prazo} • Juros: ${item.juros}</p>
        <p class="small-text"><strong>Histórico:</strong> ${item.historico}</p>
      </div>
      <div style="text-align:right;">
        <strong style="font-size:1.15rem; color:#0c4a6e;">${formatarKz(item.valor)}</strong>
      </div>
    </div>
  `
  ).join("");
}

// Eventos
document.getElementById("btnPessoal").addEventListener("click", () => {
  contextoAtual = "pessoal";
  document.getElementById("btnPessoal").classList.add("active");
  document.getElementById("btnEmpresa").classList.remove("active");
  renderizarTudo();
});

document.getElementById("btnEmpresa").addEventListener("click", () => {
  contextoAtual = "empresa";
  document.getElementById("btnEmpresa").classList.add("active");
  document.getElementById("btnPessoal").classList.remove("active");
  renderizarTudo();
});

document.querySelectorAll(".period-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    periodoAtual = btn.dataset.period;
    document.querySelectorAll(".period-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderizarTudo();
  });
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => ativarAba(btn.dataset.tab));
});

document.querySelectorAll(".quick-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.quickType) {
      ativarAba("visao-geral");
      document.getElementById("txTipo").value = btn.dataset.quickType;
      document.getElementById("txValor").focus();
    } else if (btn.dataset.jumpTab) {
      ativarAba(btn.dataset.jumpTab);
    }
  });
});

document.getElementById("txForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const tipo = document.getElementById("txTipo").value;
  const valor = Number(document.getElementById("txValor").value);
  const categoria = document.getElementById("txCategoria").value;
  const fixo = document.getElementById("txFixo").value === "true";
  const descricao = document.getElementById("txDescricao").value.trim();

  if (!descricao || Number.isNaN(valor) || valor < 10) return;

  estado[contextoAtual].transacoes.push({
    id: Date.now(),
    data: new Date().toISOString().slice(0, 10),
    descricao,
    categoria,
    tipo,
    valor,
    fixo
  });

  salvarEstado();
  e.target.reset();
  renderizarTudo();
});

document.getElementById("btnResetDemo").addEventListener("click", () => {
  localStorage.removeItem("scredito_proto_v2");
  estado = structuredClone(DADOS_INICIAIS);
  renderizarTudo();
});

renderizarTudo();