# Interface do Organizador de Estudos

O painel permite acompanhar atividades, filtrar prazos por disciplina e consultar feriados nacionais. Para abrir a interface, inicie o Flask seguindo o [guia de instalação](../README.md#executar-e-experimentar) e abra o [painel local](http://localhost:5000/organizador/).

## Avaliar risco de atraso

Quando faltam **7 dias** e a atividade está em aberto, o cartão mostra **Avaliar risco**. Preencha as contagens da mesma disciplina e clique em **Estimar risco**. O resultado aparece na própria tela. O atalho do topo também abre a simulação, que pode ser usada com uma lista vazia.

Quando uma atividade vinculada recebe alerta, **Sugerir prioridade alta** abre a edição. A prioridade é salva quando o aluno clica em **Atualizar atividade**. Se houver uma edição ou um cadastro em andamento, conclua ou limpe o formulário antes de aplicar a sugestão.

## Cadastro de disciplinas

Digite o nome da disciplina no cadastro ou na edição da atividade. O painel aceita nomes de até 120 caracteres, inclusive disciplinas de cursos superiores. O filtro encontra partes do nome e o agrupamento reúne grafias que variam em acento, maiúsculas ou espaços. Atividades salvas em versões anteriores continuam acessíveis.

`index.html` contém o painel. `scripts.js` cuida de atividades, filtros e feriados. `classificar.js` envia os cinco dados ao modelo e prepara a alteração de prioridade.
