// No painel servido pelo Flask, as rotas estão na mesma origem. No Nginx, passam pelo prefixo /api.
const URL_BASE_API = globalThis.location?.pathname.startsWith("/organizador/") ? "" : "/api";

const STATUS = {
  pendente: "Pendente",
  andamento: "Em andamento",
  concluida: "Concluída",
};

const estado = {
  atividades: [],
  temporizadorAviso: null,
  temporizadorFiltro: null,
};

const elementos = {};
const entidadesHtml = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;",
};

document.addEventListener("DOMContentLoaded", iniciar);

function iniciar() {
  const ids = {
    formulario: "activityForm",
    tituloFormulario: "formTitle",
    idAtividade: "activityId",
    titulo: "titulo",
    disciplina: "disciplina",
    dataEntrega: "dataEntrega",
    prioridade: "prioridade",
    status: "status",
    descricao: "descricao",
    botaoEnviar: "submitButton",
    botaoCancelarEdicao: "cancelEditButton",
    formularioBusca: "searchForm",
    buscaId: "searchId",
    botaoLimparBusca: "clearSearchButton",
    formularioFiltro: "filterForm",
    filtroDisciplina: "filterDisciplina",
    filtroPrioridade: "filterPrioridade",
    filtroStatus: "filterStatus",
    filtroUrgentes: "filterUrgent",
    listaCartoes: "cardsContainer",
    estadoVazio: "emptyState",
    resultado: "resultInfo",
    aviso: "toast",
    total: "totalCount",
    pendentes: "pendingCount",
    andamento: "progressCount",
    concluidas: "doneCount",
    anoFeriados: "holidayYear",
    formularioFeriados: "holidayForm",
    resumoFeriados: "holidaySummary",
    listaFeriados: "holidayList",
  };

  Object.entries(ids).forEach(([nome, id]) => {
    elementos[nome] = document.getElementById(id);
  });

  elementos.formulario.addEventListener("submit", salvarAtividade);
  elementos.botaoCancelarEdicao.addEventListener("click", limparFormulario);
  elementos.formularioBusca.addEventListener("submit", buscarAtividadePorId);
  elementos.botaoLimparBusca.addEventListener("click", limparBusca);
  elementos.formularioFiltro.addEventListener("submit", filtrarAtividades);
  elementos.filtroPrioridade.addEventListener("change", carregarAtividades);
  elementos.filtroStatus.addEventListener("change", carregarAtividades);
  elementos.filtroUrgentes.addEventListener("change", carregarAtividades);
  elementos.filtroDisciplina.addEventListener("input", agendarFiltroPorDisciplina);
  elementos.listaCartoes.addEventListener("click", executarAcaoDoCartao);
  elementos.formularioFeriados.addEventListener("submit", carregarFeriados);
  elementos.anoFeriados.value = new Date().getFullYear();

  carregarAtividades();
  carregarFeriados();
}

async function carregarFeriados(evento) {
  evento?.preventDefault();
  const ano = Number(elementos.anoFeriados.value);
  if (!Number.isInteger(ano) || ano < 1900 || ano > 2199) {
    mostrarAviso("Informe um ano entre 1900 e 2199.", "erro");
    return;
  }

  elementos.resumoFeriados.textContent = "Consultando a BrasilAPI...";
  elementos.listaFeriados.replaceChildren();
  try {
    const dados = await requisitar(`/planejamento/feriados?ano=${ano}`);
    const total = dados.total_conflitos;
    elementos.resumoFeriados.textContent =
      `${dados.feriados.length} feriados nacionais; ${total} ${total === 1 ? "atividade coincidente" : "atividades coincidentes"}.`;
    const relevantes = dados.feriados.filter((item) => item.atividades.length);
    if (!relevantes.length) {
      const mensagem = document.createElement("li");
      mensagem.className = "holiday-empty";
      mensagem.textContent = "Nenhuma atividade cadastrada coincide com feriados nacionais neste ano.";
      elementos.listaFeriados.append(mensagem);
    }
    relevantes.forEach((item) => {
      const linha = document.createElement("li");
      const titulos = item.atividades.map((atividade) => atividade.titulo).join(", ");
      linha.textContent = `${formatarData(item.data)} — ${item.nome}: ${titulos}`;
      elementos.listaFeriados.append(linha);
    });
  } catch (erro) {
    elementos.resumoFeriados.textContent = "Feriados indisponíveis no momento.";
    mostrarAviso(erro.message, "erro");
  }
}

async function requisitar(caminho, opcoes = {}) {
  const resposta = await fetch(`${URL_BASE_API}${caminho}`, opcoes);
  const conteudo = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(mensagemErroApi(conteudo));
  }

  return conteudo;
}

function mensagemErroApi(conteudo) {
  if (conteudo?.message) return conteudo.message;
  // A validação do formulário pode retornar uma lista de erros do Pydantic.
  const erros = Array.isArray(conteudo) ? conteudo : conteudo?.detail;
  const nomes = {
    titulo: "Título", disciplina: "Disciplina", descricao: "Descrição", data_entrega: "Data de entrega",
    prioridade: "Prioridade", status: "Status", ano: "Ano", entregas_no_prazo: "Entregas no prazo",
    entregas_atrasadas_ou_pendentes: "Entregas atrasadas ou pendentes", dias_desde_inicio: "Dias desde o início",
    peso_atividade: "Peso da atividade", outros_prazos_na_semana: "Outras atividades pendentes",
  };
  if (Array.isArray(erros) && erros.length) {
    return erros.map((erro) => {
      const campo = erro.loc?.at(-1);
      const nome = nomes[campo] || "Campo informado";
      if (erro.type === "string_too_long") return `${nome}: use no máximo ${erro.ctx?.max_length} caracteres.`;
      if (erro.type === "missing" || erro.type === "string_too_short") return `${nome}: preenchimento obrigatório.`;
      return `${nome}: valor inválido. Confira o preenchimento.`;
    }).join(" ");
  }
  return "A API retornou um erro. Tente novamente.";
}

async function carregarAtividades() {
  elementos.resultado.textContent = "Carregando...";

  try {
    const parametros = montarFiltros();
    const consulta = parametros.toString() ? `?${parametros}` : "";
    // A lista pode ser filtrada, mas os indicadores do cabeçalho são gerais.
    const [dados, resumo] = await Promise.all([
      requisitar(`/atividades${consulta}`),
      requisitar("/atividades/resumo"),
    ]);
    exibirAtividades(dados.atividades || []);
    atualizarResumo(resumo);
  } catch (erro) {
    exibirAtividades([]);
    elementos.resultado.textContent = "API indisponível";
    mostrarAviso(
      "Não foi possível conectar à API. Verifique se o back-end está em execução.",
      "erro",
    );
    console.error(erro);
  }
}

function montarFiltros() {
  const parametros = new URLSearchParams();
  const filtros = [
    ["disciplina", elementos.filtroDisciplina.value.trim()],
    ["prioridade", elementos.filtroPrioridade.value],
    ["status", elementos.filtroStatus.value],
  ];

  filtros.forEach(([campo, valor]) => {
    if (valor) parametros.append(campo, valor);
  });

  if (elementos.filtroUrgentes.checked) {
    parametros.append("urgente", "true");
  }

  return parametros;
}

async function salvarAtividade(evento) {
  evento.preventDefault();

  if (!elementos.disciplina.value.trim()) {
    mostrarAviso("Digite o nome da disciplina.", "erro");
    elementos.disciplina.focus();
    return;
  }

  const id = elementos.idAtividade.value;
  const caminho = id ? `/atividades/${id}` : "/atividades";
  const metodo = id ? "PUT" : "POST";

  try {
    // O navegador define o Content-Type do FormData, inclusive na edição via PUT.
    await requisitar(caminho, {
      method: metodo,
      body: new FormData(elementos.formulario),
    });

    mostrarAviso(id ? "Atividade atualizada." : "Atividade cadastrada.");
    limparFormulario();
    await carregarAtividades();
    await carregarFeriados();
  } catch (erro) {
    mostrarAviso(erro.message, "erro");
  }
}

async function buscarAtividadePorId(evento) {
  evento.preventDefault();
  const id = elementos.buscaId.value.trim();

  if (!id) {
    await carregarAtividades();
    return;
  }

  try {
    const atividade = await requisitar(`/atividades/${id}`);
    exibirAtividades([atividade], `Resultado para ID ${id}`);
  } catch (erro) {
    exibirAtividades([], "Nenhum resultado");
    mostrarAviso(erro.message, "erro");
  }
}

async function filtrarAtividades(evento) {
  evento.preventDefault();
  elementos.buscaId.value = "";
  await carregarAtividades();
}

function agendarFiltroPorDisciplina() {
  // Evita uma requisição a cada tecla enquanto o nome da disciplina é digitado.
  window.clearTimeout(estado.temporizadorFiltro);
  estado.temporizadorFiltro = window.setTimeout(() => {
    elementos.buscaId.value = "";
    carregarAtividades();
  }, 420);
}

async function limparBusca() {
  elementos.buscaId.value = "";
  await carregarAtividades();
}

async function executarAcaoDoCartao(evento) {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;

  const id = botao.dataset.id;
  const acoes = {
    editar: () => carregarAtividadeParaEdicao(id),
    excluir: () => excluirAtividade(id),
    status: () => atualizarStatus(id, botao.dataset.status),
    risco: () => selecionarAtividadeParaRisco(estado.atividades.find(item => String(item.id) === id)),
  };

  await acoes[botao.dataset.acao]?.();
}

async function carregarAtividadeParaEdicao(id) {
  try {
    const atividade = await requisitar(`/atividades/${id}`);
    preencherFormulario(atividade);
  } catch (erro) {
    mostrarAviso(erro.message, "erro");
  }
}

function preencherFormulario(atividade) {
  elementos.idAtividade.value = atividade.id;
  elementos.titulo.value = atividade.titulo;
  elementos.disciplina.value = atividade.disciplina;
  elementos.dataEntrega.value = atividade.data_entrega;
  elementos.prioridade.value = atividade.prioridade;
  elementos.status.value = atividade.status;
  elementos.descricao.value = atividade.descricao || "";
  elementos.tituloFormulario.textContent = `Editar atividade #${atividade.id}`;
  elementos.botaoEnviar.textContent = "Atualizar atividade";
  elementos.botaoCancelarEdicao.classList.remove("hidden");
  elementos.formulario.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function excluirAtividade(id) {
  const atividade = estado.atividades.find((item) => String(item.id) === String(id));
  const nome = atividade ? `"${atividade.titulo}"` : "esta atividade";

  if (!window.confirm(`Excluir ${nome}?`)) return;

  try {
    await requisitar(`/atividades/${id}`, { method: "DELETE" });
    mostrarAviso("Atividade excluída.");
    limparFormulario();
    await carregarAtividades();
    await carregarFeriados();
  } catch (erro) {
    mostrarAviso(erro.message, "erro");
  }
}

async function atualizarStatus(id, status) {
  const dados = new FormData();
  dados.append("status", status);

  try {
    await requisitar(`/atividades/${id}`, { method: "PUT", body: dados });
    mostrarAviso(`Status atualizado para ${status}.`);
    await carregarAtividades();
    await carregarFeriados();
  } catch (erro) {
    mostrarAviso(erro.message, "erro");
  }
}

function limparFormulario() {
  elementos.formulario.reset();
  elementos.idAtividade.value = "";
  elementos.prioridade.value = "Média";
  elementos.status.value = STATUS.pendente;
  elementos.tituloFormulario.textContent = "Nova atividade";
  elementos.botaoEnviar.textContent = "Cadastrar atividade";
  elementos.botaoCancelarEdicao.classList.add("hidden");
}

function exibirAtividades(atividades, textoResultado) {
  estado.atividades = atividades;
  renderizarAtividades(atividades);
  elementos.resultado.textContent =
    textoResultado ||
    `${atividades.length} ${
      atividades.length === 1 ? "atividade encontrada" : "atividades encontradas"
    }`;
}

function renderizarAtividades(atividades) {
  elementos.listaCartoes.innerHTML = "";
  elementos.estadoVazio.classList.toggle("hidden", atividades.length > 0);

  agruparPorDisciplina(atividades)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .forEach(({nome: disciplina, itens}) => {
      const grupo = document.createElement("section");
      grupo.className = "discipline-group";
      grupo.innerHTML = `
        <div class="discipline-heading">
          <h3>${escaparHtml(disciplina)}</h3>
          <span>${itens.length} ${itens.length === 1 ? "atividade" : "atividades"}</span>
        </div>
        <div class="cards-grid">${itens.map(criarCartao).join("")}</div>
      `;
      elementos.listaCartoes.appendChild(grupo);
    });
}

function criarCartao(atividade) {
  const classePrazo = atividade.vencida
    ? "overdue"
    : atividade.proxima_do_prazo
      ? "urgent"
      : "";
  const classeTextoPrazo = atividade.vencida
    ? "overdue-text"
    : atividade.proxima_do_prazo
      ? "urgent-text"
      : "";

  return `
    <article class="activity-card priority-${normalizarClasse(atividade.prioridade)} ${classePrazo}">
      <div class="card-top">
        <div class="card-title-group">
          <span class="card-id">ID ${atividade.id}</span>
          <h3>${escaparHtml(atividade.titulo)}</h3>
        </div>
        <div class="badges">
          <span class="badge priority-badge">${escaparHtml(atividade.prioridade)}</span>
          <span class="badge ${classeStatus(atividade.status)}">
            ${escaparHtml(atividade.status)}
          </span>
        </div>
      </div>

      <p class="description">${escaparHtml(atividade.descricao || "Sem descrição.")}</p>

      <div class="due-row">
        <span class="due-date">${formatarData(atividade.data_entrega)}</span>
        <span class="due-status ${classeTextoPrazo}">
          ${textoPrazo(atividade.dias_restantes, atividade.status)}
        </span>
      </div>

      <div class="card-actions">
        ${botoesDeStatus(atividade)}
        ${permiteAvaliarRisco(atividade)
          ? `<button type="button" class="quiet-button" data-acao="risco" data-id="${atividade.id}">Avaliar risco</button>` : ""}
        <button type="button" class="quiet-button" data-acao="editar" data-id="${atividade.id}">
          Editar
        </button>
        <button type="button" class="danger-button" data-acao="excluir" data-id="${atividade.id}">
          Excluir
        </button>
      </div>
    </article>
  `;
}

function botoesDeStatus(atividade) {
  const proximosStatus = {
    [STATUS.concluida]: [[STATUS.pendente, "Reabrir"]],
    [STATUS.andamento]: [[STATUS.concluida, "Concluir"]],
    [STATUS.pendente]: [
      [STATUS.andamento, "Iniciar"],
      [STATUS.concluida, "Concluir"],
    ],
  };

  return (proximosStatus[atividade.status] || proximosStatus[STATUS.pendente])
    .map(
      ([status, texto]) => `
        <button type="button" class="quiet-button" data-acao="status" data-status="${status}" data-id="${atividade.id}">
          ${texto}
        </button>
      `,
    )
    .join("");
}

function agruparPorDisciplina(atividades) {
  const grupos = new Map();
  for (const atividade of atividades) {
    const nome = atividade.disciplina?.trim().replace(/\s+/g, " ") || "Sem disciplina";
    const chave = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    if (!grupos.has(chave)) grupos.set(chave, {nome, itens: []});
    grupos.get(chave).itens.push(atividade);
  }
  return Array.from(grupos.values());
}

function atualizarResumo(resumo) {
  elementos.total.textContent = resumo.total;
  elementos.pendentes.textContent = resumo.pendentes;
  elementos.andamento.textContent = resumo.em_andamento;
  elementos.concluidas.textContent = resumo.concluidas;
}

function formatarData(dataIso) {
  const partes = dataIso?.split("-");
  return partes?.length === 3
    ? `${partes[2]}/${partes[1]}/${partes[0]}`
    : dataIso || "Sem data";
}

function textoPrazo(diasRestantes, status) {
  if (status === STATUS.concluida) return "Atividade concluída";
  if (diasRestantes < 0) {
    const dias = Math.abs(diasRestantes);
    return dias === 1 ? "Vencida há 1 dia" : `Vencida há ${dias} dias`;
  }

  if (diasRestantes === 0) return "Vence hoje";
  if (diasRestantes === 1) return "Falta 1 dia";
  return `Faltam ${diasRestantes} dias`;
}

function classeStatus(status) {
  const classes = {
    [STATUS.andamento]: "status-andamento",
    [STATUS.concluida]: "status-concluida",
    [STATUS.pendente]: "status-pendente",
  };

  return classes[status] || classes[STATUS.pendente];
}

function normalizarClasse(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function escaparHtml(valor) {
  // Os campos digitados pelo usuário entram nos cartões como texto, nunca como HTML.
  return String(valor ?? "").replace(
    /[&<>"']/g,
    (caractere) => entidadesHtml[caractere],
  );
}

function mostrarAviso(mensagem, tipo = "sucesso") {
  window.clearTimeout(estado.temporizadorAviso);
  elementos.aviso.textContent = mensagem;
  elementos.aviso.className = `toast show ${tipo === "erro" ? "error" : ""}`;

  estado.temporizadorAviso = window.setTimeout(() => {
    elementos.aviso.className = "toast";
  }, 3200);
}
