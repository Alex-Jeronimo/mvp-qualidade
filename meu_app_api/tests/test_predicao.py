import pytest

from app import app, metadata


@pytest.fixture
def cliente():
    return app.test_client()


def exemplo(classe='1'):
    return dict(zip(metadata['features'], metadata['exemplos'][classe]))


@pytest.mark.parametrize('classe', ['0', '1'])
def test_predicao_real_e_ordem(cliente, classe):
    dados = exemplo(classe)
    resposta = cliente.post('/predict', json=dados)
    assert resposta.status_code == 200
    assert resposta.json['codigo'] == int(classe)
    assert resposta.json['classe'] == metadata['classes'][classe]
    assert resposta.json['versao_modelo'] == 'risco-entrega-1.0'
    assert cliente.post('/predict', json=dict(reversed(list(dados.items())))).json == resposta.json


@pytest.mark.parametrize('mudanca', [
    {'entregas_no_prazo': -1}, {'entregas_no_prazo': '1'}, {'entregas_no_prazo': True},
    {'entregas_atrasadas_ou_pendentes': 101}, {'dias_desde_inicio': 0.5}, {'dias_desde_inicio': 367},
    {'peso_atividade': 101}, {'peso_atividade': float('nan')}, {'peso_atividade': float('inf')},
    {'outros_prazos_na_semana': -1}, {'nota_1': 17},
])
def test_rejeita_entrada_invalida(cliente, mudanca):
    assert cliente.post('/predict', json={**exemplo(), **mudanca}).status_code == 422


def test_peso_fracionario_e_aviso(cliente):
    dados = {**exemplo(), 'peso_atividade': 12.5, 'dias_desde_inicio': 366}
    resposta = cliente.post('/predict', json=dados)
    assert resposta.status_code == 200
    assert resposta.json['aviso']


def test_contrato_e_encaminhamento(cliente):
    assert cliente.post('/predict', json={}).status_code == 422
    assert cliente.get('/classificar').location.endswith('/organizador/#risco-entrega')
    assert cliente.get('/organizador/classificar.js').status_code == 200
    assert cliente.post('/predict', data='x' * 17000, content_type='application/json').status_code == 413
    info = cliente.get('/modelo').json
    assert info['antecedencia_dias'] == 7
    assert info['features'] == metadata['features']
    assert info['exemplos'] == metadata['exemplos']


def test_indisponibilidade(cliente, monkeypatch):
    monkeypatch.setattr('app.pipeline', None)
    assert cliente.post('/predict', json=exemplo()).status_code == 503
    assert cliente.get('/atividades').status_code == 200
