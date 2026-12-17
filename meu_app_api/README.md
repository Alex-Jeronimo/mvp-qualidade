# API do Organizador de Estudos

O Flask registra as atividades, consulta feriados e serve o modelo de risco de atraso. O objeto de previsão é uma atividade pendente sete dias antes do prazo. A resposta identifica a classe estimada e a versão do modelo.

Na raiz do projeto, siga o [guia de instalação](../README.md#executar-e-experimentar). A documentação interativa fica em [Swagger](http://localhost:5000/openapi/swagger).

## Cadastro e filtro de disciplinas

Em `POST /atividades`, envie em `disciplina` o nome digitado no formulário, com até 120 caracteres. `PUT /atividades/{id}` aceita a troca do nome. A API conserva a grafia e ajusta os espaços. Em `GET /atividades?disciplina=dados`, o filtro procura um trecho literal do nome, ignorando diferenças de acentos, maiúsculas e espaços repetidos.

## Consultar o modelo

`GET /modelo` informa a ordem dos campos, classes, exemplos, limites observados no treino, versão e antecedência adotada. Em `POST /predict`, envie:

~~~json
{
  "entregas_no_prazo": 1,
  "entregas_atrasadas_ou_pendentes": 4,
  "dias_desde_inicio": 130,
  "peso_atividade": 15,
  "outros_prazos_na_semana": 1
}
~~~

Resposta HTTP 200:

~~~json
{
  "classe": "Risco de atraso ou de não entrega",
  "codigo": 1,
  "versao_modelo": "risco-entrega-1.0",
  "aviso": null
}
~~~

| Campo | Valores aceitos |
| --- | --- |
| `entregas_no_prazo` | Inteiro de 0 a 100. Conta as entregas anteriores da mesma disciplina enviadas no prazo. |
| `entregas_atrasadas_ou_pendentes` | Inteiro de 0 a 100. Conta atividades anteriores com prazo vencido sem envio pontual. |
| `dias_desde_inicio` | Inteiro de 0 a 366. Conta os dias entre o início da disciplina e a consulta. |
| `peso_atividade` | Número de 0 a 100. Representa a participação percentual na nota final. |
| `outros_prazos_na_semana` | Inteiro de 0 a 100. Conta outras atividades da mesma disciplina ainda pendentes com prazo até a entrega analisada. |

A classe 0 indica estimativa de entrega no prazo. A classe 1 sinaliza risco de atraso ou de ausência de entrega. Valores válidos que extrapolam as faixas observadas no treino recebem um aviso. Campos extras, tipos inválidos e valores fora do contrato retornam HTTP 422. Se o modelo estiver indisponível, a previsão retorna HTTP 503 e o cadastro de atividades continua disponível.

## Organização

`app.py` concentra as rotas. `schemas/` valida as entradas. `inference.py` verifica a versão do scikit-learn e o SHA-256 antes de carregar `artifacts/pipeline.joblib`. O diretório `model/` define o mapeamento das atividades para SQLite. `feriados.py` cruza feriados nacionais com prazos em aberto.

## Testar o modelo da API

Na raiz do projeto, execute o [teste de qualidade](tests/test_model_quality.py) no PowerShell. A opção `-s` exibe as métricas no terminal.

~~~powershell
$env:PYTHONPATH = "$PWD\meu_app_api"
.\.venv\Scripts\python.exe -X utf8 -m pytest -q -s meu_app_api/tests/test_model_quality.py
~~~

O teste carrega o pipeline da API e usa `prever_codigos` para classificar os 49.025 exemplos de `tests/fixtures/holdout.npz`. Ele aplica a regra histórica aos mesmos casos e confere os resultados com `artifacts/metadata.json`. O modelo acertou 38.492 previsões, com acurácia de **78,52%** contra **73,10%** da regra.

O teste exige acurácia e F1 macro superiores aos da regra histórica, F1 macro de pelo menos 0,76 e revocação da classe 1 de pelo menos 0,73.
