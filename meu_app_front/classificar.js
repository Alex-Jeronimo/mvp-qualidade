"use strict";

const formRisco = document.getElementById("formRisco");
const contextoRisco = document.getElementById("contextoRisco");
const resultadoRisco = document.getElementById("resultadoRisco");
const prepararPrioridade = document.getElementById("prepararPrioridade");
const simularRisco = document.getElementById("simularRisco");
const textoSimulacao = contextoRisco.textContent;
let atividadeEmAvaliacao = null;
let versaoDaConsulta = 0;

function limparResultadoDoRisco() {
  versaoDaConsulta++;
  resultadoRisco.textContent = "";
  prepararPrioridade.classList.add("hidden");
}

function permiteAvaliarRisco(atividade) {
  return atividade?.dias_restantes === 7 && atividade.status !== STATUS.concluida;
}

function selecionarAtividadeParaRisco(atividade) {
  if (!permiteAvaliarRisco(atividade)) return;
  atividadeEmAvaliacao = atividade;
  contextoRisco.textContent = `Avaliando “${atividade.titulo}”, com entrega em ${formatarData(atividade.data_entrega)}.`;
  simularRisco.classList.remove("hidden");
  formRisco.reset();
  limparResultadoDoRisco();
  document.getElementById("entregasNoPrazo").focus();
}

simularRisco.addEventListener("click", () => {
  atividadeEmAvaliacao = null;
  contextoRisco.textContent = textoSimulacao;
  simularRisco.classList.add("hidden");
  formRisco.reset();
  limparResultadoDoRisco();
});

formRisco.addEventListener("input", limparResultadoDoRisco);
formRisco.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparResultadoDoRisco();
  const versao = versaoDaConsulta;
  const dados = Object.fromEntries(Array.from(new FormData(formRisco), ([nome, valor]) => [nome, Number(valor)]));
  resultadoRisco.textContent = "Consultando o modelo…";
  try {
    const previsao = await requisitar("/predict", {
      method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(dados),
    });
    // Descarta uma resposta antiga se os campos ou a atividade mudaram durante a consulta.
    if (versao !== versaoDaConsulta) return;
    resultadoRisco.textContent = previsao.classe + "." + (previsao.aviso ? " " + previsao.aviso : "");
    if (atividadeEmAvaliacao && previsao.codigo === 1) prepararPrioridade.classList.remove("hidden");
  } catch (erro) {
    if (versao === versaoDaConsulta) resultadoRisco.textContent = "Não foi possível estimar o risco. " + erro.message;
  }
});

function cadastroEmUso() {
  return elementos.idAtividade.value || elementos.titulo.value.trim() ||
    elementos.disciplina.value.trim() || elementos.descricao.value.trim() || elementos.dataEntrega.value ||
    elementos.prioridade.value !== "Média" || elementos.status.value !== STATUS.pendente;
}

prepararPrioridade.addEventListener("click", async () => {
  if (!atividadeEmAvaliacao) return;
  const id = atividadeEmAvaliacao.id;
  const versao = versaoDaConsulta;
  try {
    const atividade = await requisitar(`/atividades/${id}`);
    if (versao !== versaoDaConsulta) return;
    if (!permiteAvaliarRisco(atividade) || atividade.data_entrega !== atividadeEmAvaliacao.data_entrega) {
      limparResultadoDoRisco();
      resultadoRisco.textContent = "O prazo ou status mudou. Abra o cartão novamente para avaliar.";
      return;
    }
    if (cadastroEmUso()) {
      mostrarAviso("Salve ou limpe o formulário atual antes de editar a prioridade.", "erro");
      return;
    }
    preencherFormulario(atividade);
    elementos.prioridade.value = "Alta";
    mostrarAviso("Confira a prioridade e clique em Atualizar atividade.");
  } catch (erro) {
    if (versao === versaoDaConsulta) resultadoRisco.textContent = erro.message;
  }
});
