from pydantic import BaseModel, ConfigDict, Field


class PredicaoSchema(BaseModel):
    """Restringe a consulta ao histórico conhecido sete dias antes do prazo."""

    model_config = ConfigDict(extra='forbid', strict=True, allow_inf_nan=False)
    entregas_no_prazo: int = Field(ge=0, le=100, description='Atividades anteriores da disciplina entregues no prazo')
    entregas_atrasadas_ou_pendentes: int = Field(ge=0, le=100, description='Atividades anteriores com prazo vencido e sem entrega pontual')
    dias_desde_inicio: int = Field(ge=0, le=366, description='Dias decorridos desde o início da disciplina até a consulta')
    peso_atividade: float = Field(ge=0, le=100, description='Peso percentual da atividade na avaliação da disciplina')
    outros_prazos_na_semana: int = Field(ge=0, le=100, description='Outras atividades abertas na disciplina que vencem até a entrega analisada')


class PredicaoResposta(BaseModel):
    classe: str
    codigo: int
    versao_modelo: str
    aviso: str | None = None
