# Origem dos dados

**Kuzilek, J.; Hlosta, M.; Zdrahal, Z. (2015). Open University Learning Analytics Dataset. UCI Machine Learning Repository.** O conjunto anonimizado reúne ofertas de disciplinas a distância no Reino Unido, com dados de 2013 e 2014. O ZIP oficial é baixado diretamente pelo notebook. A licença é CC BY 4.0. [Registro da UCI](https://archive.ics.uci.edu/dataset/349/open+university+learning+analytics+dataset) · [Artigo sobre a base](https://pmc.ncbi.nlm.nih.gov/articles/PMC5704676/) · [Licença](https://creativecommons.org/licenses/by/4.0/)

| Arquivo | Uso no experimento |
| --- | --- |
| `assessments.csv` | Prazos e pesos das avaliações de cada oferta. |
| `studentAssessment.csv` | Dia de envio e sinalização de envios reaproveitados de ofertas anteriores. |
| `studentRegistration.csv` | Inscrição e eventual cancelamento para verificar se o aluno estava matriculado na data da consulta. |

O rótulo considera se houve envio até o prazo. Um cancelamento ocorrido depois da consulta pode resultar em ausência de entrega, como em outros casos em que o aluno estava matriculado ao consultar. A base descreve os prazos registrados no curso. Prorrogações individuais que não estejam registradas podem afetar a interpretação dos casos de atraso.

O notebook obteve 179.597 casos elegíveis. Retirou das ofertas anteriores os alunos presentes em 2014J e sorteou 8.000 exemplos para treino e validação. A oferta cronologicamente mais recente forneceu 49.025 casos para o teste. O pacote distribui o teste preparado, com atributos agregados e classes. [Notebook](../notebooks/risco_atraso.ipynb)
