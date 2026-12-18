# Privacidade, segurança e limites de uso

A previsão usa contagens de entregas, dias de curso, peso da atividade e quantidade de outros prazos. O painel envia esses valores à API quando o aluno pede a estimativa. A mudança de prioridade passa pelo cadastro de atividades. O SQLite guarda a prioridade confirmada, junto com o título, a disciplina e os demais campos da atividade.

No treinamento, os identificadores anônimos da base são necessários para ligar tabelas e separar alunos. O conjunto distribuído para teste contém atributos agregados, classes e índices técnicos. Como o KNN retém os vetores de treinamento, esses vetores também foram limitados às cinco entradas do experimento. Mesmo com dados agregados, combinações raras podem revelar informações em turmas pequenas.

A API limita o corpo das requisições a 16 KiB e valida o tipo e o intervalo dos campos. Antes de desserializar o pipeline, confere a versão do scikit-learn e compara o SHA-256 com os metadados. O hash detecta mudanças no arquivo quando os metadados são confiáveis. A reprodução do teste usa os artefatos distribuídos com o código. [Carregamento e previsão](../meu_app_api/inference.py)

Em uma implantação para vários alunos, seria preciso controlar o acesso ao painel e aos registros, proteger a comunicação e definir por quanto tempo os dados são guardados. O alerta é uma orientação para a agenda. Os resultados medem seu desempenho na base histórica e podem mudar em outros contextos de ensino.
