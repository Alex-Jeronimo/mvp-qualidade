"""Carga única do artefato local confiável e contrato de inferência."""
import hashlib
import json
from pathlib import Path
import joblib
import numpy as np
import sklearn

ARTIFACTS = Path(__file__).parent / 'artifacts'

def carregar():
    metadata = json.loads((ARTIFACTS / 'metadata.json').read_text(encoding='utf-8'))
    caminho = ARTIFACTS / 'pipeline.joblib'
    # O hash e a versão da biblioteca são conferidos antes de abrir o modelo local.
    if hashlib.sha256(caminho.read_bytes()).hexdigest() != metadata['pipeline_sha256']:
        raise ValueError('Integridade do modelo inválida')
    if sklearn.__version__ != metadata['sklearn']:
        raise ValueError('Versão de scikit-learn incompatível')
    pipeline = joblib.load(caminho)
    if pipeline.named_steps['modelo'].n_features_in_ != len(metadata['features']):
        raise ValueError('Contrato incompatível')
    return pipeline, metadata


def prever_codigos(pipeline, entradas):
    """Calcula as classes na ordem das entradas, inclusive no teste em lote."""
    return pipeline.predict(entradas)


def prever(pipeline, metadata, valores):
    # Os metadados preservam a ordem das colunas do treino, independentemente da ordem do JSON.
    linha = np.array([[valores[nome] for nome in metadata['features']]], dtype=float)
    classe = str(int(prever_codigos(pipeline, linha)[0]))
    fora = any(v < limites[0] or v > limites[1] for v, limites in zip(linha[0], metadata['limites']))
    return {'classe': metadata['classes'][classe], 'codigo': int(classe),
            'versao_modelo': metadata['versao'],
            'aviso': 'Valores fora do intervalo observado no treino.' if fora else None}
