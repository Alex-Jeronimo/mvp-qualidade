const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const contexto = vm.createContext({ document: { addEventListener() {} } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../scripts.js'), 'utf8'), contexto);

test('agrupa disciplinas sem confundir nomes com propriedades do JavaScript', () => {
  const nomes = ['Arquitetura', 'constructor', '__proto__', 'toString', 'Arquitetura'];
  const atividades = nomes.map((disciplina, id) => ({ disciplina, id }));
  const grupos = contexto.agruparPorDisciplina(atividades);
  assert.equal(grupos.length, 4);
  assert.equal(grupos.find(g => g.nome === 'Arquitetura').itens.length, 2);
  for (const nome of nomes) assert.ok(grupos.some(g => g.nome === nome));
});

test('agrupa grafias que variam em acentos, caixa e espaços', () => {
  const atividades = [
    {disciplina: 'Gestão de Projetos'}, {disciplina: 'GESTAO  DE PROJETOS'}, {disciplina: 'Banco de Dados'},
  ];
  const grupos = contexto.agruparPorDisciplina(atividades);
  assert.equal(grupos.length, 2);
  assert.equal(grupos[0].nome, 'Gestão de Projetos');
  assert.equal(grupos[0].itens.length, 2);
  assert.equal(grupos[1].nome, 'Banco de Dados');
});

test('explica limites de campos retornados pela API', () => {
  const erro = [{ loc: ['body', 'titulo'], type: 'string_too_long', ctx: { max_length: 180 } }];
  assert.equal(contexto.mensagemErroApi(erro), 'Título: use no máximo 180 caracteres.');
  assert.equal(contexto.mensagemErroApi({ detail: erro }), contexto.mensagemErroApi(erro));
  assert.equal(contexto.mensagemErroApi({ message: 'Atividade não encontrada' }), 'Atividade não encontrada');
  assert.match(contexto.mensagemErroApi(null), /Tente novamente/);
});
