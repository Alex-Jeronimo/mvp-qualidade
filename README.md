# Organizador de Estudos — Risco de atraso nas entregas

Ao olhar a agenda da semana, o aluno precisa decidir quais atividades merecem atenção primeiro. O Organizador de Estudos reúne prazos, prioridades e feriados. Um modelo classifica o risco de atraso ou de não entrega de uma atividade que ainda está em aberto, sete dias antes do prazo. O repositório reúne a interface, a API, o notebook e os testes.

## Apresentação do MVP

[Assistir no YouTube](https://youtu.be/VKL4g8IfSww) · [Baixar o vídeo em MP4 (15,4 MB)](https://github.com/Alex-Jeronimo/mvp-qualidade/raw/refs/heads/main/MVP_Qualidade.mp4)

Na demonstração, o Organizador de Estudos avalia dois cenários de entrega. O vídeo também mostra a chamada ao modelo, o notebook no Colab e a execução do teste de qualidade com PyTest.

## Escopo e disciplinas atendidas

No campo **Disciplina**, digite o nome usado no seu curso, como Banco de Dados ou Gestão de Projetos. O painel aceita nomes de até 120 caracteres e agrupa atividades pelo nome digitado, tratando variações de acento, maiúsculas e espaços repetidos como o mesmo nome.

O mesmo modelo de risco pode ser consultado em qualquer atividade aberta com prazo daqui a sete dias. As entradas são o histórico de entregas, o tempo de curso, o peso da atividade e os outros prazos da disciplina. Também é possível simular um cenário sem cadastrar uma atividade.

O modelo foi treinado em ofertas de cursos a distância da Open University. O estudo mede seu desempenho nessas ofertas. Para usar o alerta com uma nova população de alunos, seria preciso avaliá-lo com dados comparáveis de entregas reais.

## Executar e experimentar

Depois de clonar ou extrair o projeto, abra o PowerShell na pasta que contém `meu_app_api/` e `meu_app_front/`. Use Python 3.11 ou 3.12.

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r meu_app_api/requirements.txt
.\.venv\Scripts\python.exe meu_app_api/app.py
~~~

Abra o [painel local](http://localhost:5000/organizador/). O Flask carrega o modelo entregue com o código. A internet é necessária para baixar as dependências na instalação e para consultar feriados na BrasilAPI. A previsão usa o arquivo local do modelo.

1. Em **Nova atividade**, digite o nome da disciplina e cadastre uma entrega com prazo daqui a **7 dias**. No cartão da atividade, clique em **Avaliar risco**. A opção do topo abre a mesma tela para uma simulação.
2. Informe **1** entrega anterior no prazo, **4** atrasadas ou pendentes com prazo vencido, **130** dias desde o início da disciplina, peso de **15%** e **1** outra entrega pendente na semana. Clique em **Estimar risco**. A tela mostra *Risco de atraso ou de não entrega*.
3. No modo vinculado ao cartão, clique em **Sugerir prioridade alta**. Confira a mudança no formulário de edição e clique em **Atualizar atividade**. A prioridade só muda no banco após a confirmação.
4. Para comparar, volte à simulação e use **5**, **0**, **140**, **15%** e **0**, na mesma ordem. A resposta esperada é *Estimativa de entrega no prazo*.

O SQLite usa `database/db.sqlite3` a partir do diretório em que o Flask foi iniciado. A variável `DATABASE_PATH` permite escolher outro arquivo.

## Organização dos arquivos

| Caminho | Conteúdo |
| --- | --- |
| `notebooks/risco_atraso.ipynb` | Experimento com dados da UCI, seleção de modelos, avaliação e exportação. |
| `meu_app_api/` | API Flask, validação, modelo embarcado, persistência SQLite e testes PyTest. |
| `meu_app_front/` | Painel em HTML, CSS e JavaScript e testes da interface. |
| `docs/` | Origem dos dados e reflexão sobre segurança. |

A interface envia os cinco valores para `POST /predict`. A API valida a entrada, aplica o pipeline e retorna a classe e a versão do modelo. A consulta fica separada da edição da atividade. [Contrato da API](meu_app_api/README.md) · [Interface](meu_app_front/README.md)

## Treinamento e resultados

Cada exemplo representa uma atividade de um aluno matriculado e ainda sem envio no dia da consulta. O rótulo vem da data efetiva: classe 0 para envio até o prazo e classe 1 para atraso ou ausência de envio. O experimento usa apenas as informações disponíveis sete dias antes do prazo como entradas. [Origem e tratamento dos dados](docs/fontes.md)

O treinamento comparou KNN, árvore de decisão, Naive Bayes gaussiano e SVM. Cada algoritmo foi avaliado na escala original, com padronização e com normalização L2. A seleção de hiperparâmetros usou três partições de validação agrupadas por aluno. O teste final ficou nas ofertas de **2014J**, com 49.025 casos de alunos separados do treino. O KNN padronizado com **25 vizinhos** apresentou o maior F1 macro médio na validação.

| Método | Acurácia | F1 macro no teste | Atrasos e não entregas identificados |
| --- | ---: | ---: | ---: |
| KNN com padronização | **78,52%** | **0,7845** | **76,39%** |
| Regra da proporção de atrasos anteriores | 73,10% | 0,7300 | 69,83% |

O modelo acertou **38.492 das 49.025 previsões**. A regra histórica acertou 35.839. Essa regra sinaliza risco quando pelo menos 25% das entregas anteriores atrasaram ou ficaram sem envio. Sem histórico, ela prevê entrega no prazo.

O modelo sinalizou 17.940 dos 23.486 casos de atraso ou não entrega. Deixou 5.546 casos sem alerta e sinalizou 4.987 entregas que chegaram no prazo. O alerta ajuda a ordenar a semana. A decisão sobre a prioridade fica com o aluno.

## Reproduzir a análise e verificar a qualidade

Abra o [notebook no Google Colab](https://colab.research.google.com/github/Alex-Jeronimo/mvp-qualidade/blob/main/notebooks/risco_atraso.ipynb) e use **Ambiente de execução → Executar tudo** em uma sessão com internet. O [arquivo do notebook](notebooks/risco_atraso.ipynb) também pode ser aberto no Colab por meio da opção de upload. As saídas incluídas no arquivo foram produzidas em um kernel Jupyter limpo com download direto da UCI. A execução do treinamento é independente do Flask.

O notebook exporta `pipeline.joblib`, `metadata.json` e `holdout.npz` em `saida_risco_atraso/`.

### Conferir a acurácia do modelo

Na raiz do projeto, execute o [teste de qualidade](meu_app_api/tests/test_model_quality.py) com `-s` para ver o número de acertos e as métricas no terminal. Ele usa os arquivos locais e dispensa o treinamento e a inicialização do Flask.

~~~powershell
$env:PYTHONPATH = "$PWD\meu_app_api"
.\.venv\Scripts\python.exe -X utf8 -m pytest -q -s meu_app_api/tests/test_model_quality.py
~~~

O teste recalcula as previsões do modelo e da regra histórica nos mesmos 49.025 casos. Para passar, o modelo precisa superar a regra em **acurácia e F1 macro**, atingir **F1 macro ≥ 0,76** e identificar **pelo menos 73%** dos atrasos e não entregas.

### Executar todos os testes

~~~powershell
$env:PYTHONPATH = "$PWD\meu_app_api"
$env:DATABASE_PATH = Join-Path $env:TEMP ("organizador-testes-" + [guid]::NewGuid() + ".sqlite")
.\.venv\Scripts\python.exe -m pytest meu_app_api/tests -q
~~~

Para conferir a interface, execute o teste abaixo se tiver o Node.js instalado.

~~~powershell
node --test meu_app_front/tests/scripts.test.cjs
~~~

O conjunto de teste contém as entradas agregadas, as classes e os índices técnicos do experimento. [Privacidade e limites](docs/seguranca.md)
