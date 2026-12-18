import hashlib
from pathlib import Path

import numpy as np
import pytest
from sklearn.metrics import accuracy_score, f1_score, recall_score

from inference import carregar, prever_codigos


def regra_historica(entradas, metadata):
    campos = metadata['features']
    em_dia = entradas[:, campos.index('entregas_no_prazo')]
    atrasos = entradas[:, campos.index('entregas_atrasadas_ou_pendentes')]
    total = em_dia + atrasos
    # Sem histórico, a regra prevê entrega no prazo. O limiar foi escolhido na validação.
    proporcao = np.divide(atrasos, total, out=np.zeros(len(total)), where=total > 0)
    return (proporcao >= metadata['referencia']['fracao_minima']).astype(np.uint8)


def test_qualidade_do_artefato_embarcado():
    pipeline, metadata = carregar()
    arquivo = Path(__file__).parent / 'fixtures' / 'holdout.npz'
    assert hashlib.sha256(arquivo.read_bytes()).hexdigest() == metadata['holdout_sha256']
    with np.load(arquivo, allow_pickle=False) as dados:
        entradas, rotulos = dados['X'], dados['y']
        assert not set(dados['indices_treino']) & set(dados['indices_teste'])
        assert len(dados['indices_teste']) == len(rotulos) == metadata['total_teste'] == 49025
        assert entradas.shape == (len(rotulos), len(metadata['features']))
        assert set(rotulos) == set(pipeline.classes_) == {0, 1}

    codigos = prever_codigos(pipeline, entradas)
    referencia = regra_historica(entradas, metadata)
    acertos = np.count_nonzero(codigos == rotulos)
    acuracia = accuracy_score(rotulos, codigos)
    acuracia_regra = accuracy_score(rotulos, referencia)
    f1_macro = f1_score(rotulos, codigos, average='macro')
    f1_regra = f1_score(rotulos, referencia, average='macro')
    revocacao = recall_score(rotulos, codigos)

    print(f'\n{acertos:,} acertos em {len(rotulos):,} casos'.replace(',', '.'))
    print(f'Acurácia do modelo {acuracia:.2%} | Regra histórica {acuracia_regra:.2%}'.replace('.', ','))
    print(f'F1 macro {f1_macro:.4f} | Revocação dos atrasos e não entregas {revocacao:.2%}'.replace('.', ','))

    assert acuracia == pytest.approx(metadata['teste']['acuracia'])
    assert acuracia_regra == pytest.approx(metadata['referencia']['acuracia'])
    assert f1_macro == pytest.approx(metadata['teste']['f1_macro'])
    assert f1_regra == pytest.approx(metadata['referencia']['f1_macro'])
    assert revocacao == pytest.approx(metadata['teste']['revocacao_atraso'])
    assert acuracia > acuracia_regra
    assert metadata['limiar_f1_macro'] == 0.76
    assert metadata['limiar_revocacao'] == 0.73
    assert f1_macro >= metadata['limiar_f1_macro'], f'F1 macro observado: {f1_macro:.4f}'
    assert revocacao >= metadata['limiar_revocacao'], f'Revocação observada: {revocacao:.4f}'
    assert f1_macro > f1_regra
