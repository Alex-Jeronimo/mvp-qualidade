import importlib
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


class TesteFluxoDaAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pasta = tempfile.TemporaryDirectory()
        cls.banco_anterior = os.environ.get("DATABASE_PATH")
        os.environ["DATABASE_PATH"] = str(Path(cls.pasta.name) / "atividades.sqlite3")
        cls.modulo = importlib.import_module("app")
        cls.cliente = cls.modulo.app.test_client()

    @classmethod
    def tearDownClass(cls):
        import model

        model.motor.dispose()
        if cls.banco_anterior is None:
            os.environ.pop("DATABASE_PATH", None)
        else:
            os.environ["DATABASE_PATH"] = cls.banco_anterior
        cls.pasta.cleanup()

    def test_crud_e_integracao_com_feriados(self):
        criado = self.cliente.post(
            "/atividades",
            data={
                "titulo": "Trabalho final",
                "disciplina": "Língua Portuguesa",
                "descricao": "Entregar relatório",
                "data_entrega": "2026-09-07",
                "prioridade": "Alta",
                "status": "Pendente",
            },
        )
        self.assertEqual(criado.status_code, 201, criado.get_json())
        self.assertEqual(criado.get_json()["disciplina"], "Língua Portuguesa")
        identificador = criado.get_json()["id"]

        listado = self.cliente.get("/atividades")
        self.assertEqual(listado.status_code, 200)
        self.assertEqual(len(listado.get_json()["atividades"]), 1)
        self.assertEqual(self.cliente.get(f"/atividades/{identificador}").status_code, 200)

        resumo = self.cliente.get("/atividades/resumo")
        self.assertEqual(resumo.status_code, 200)
        self.assertEqual(resumo.get_json()["total"], 1)
        self.assertEqual(resumo.get_json()["pendentes"], 1)

        with patch.object(
            self.modulo,
            "consultar_feriados",
            return_value=[{"data": "2026-09-07", "nome": "Independência do Brasil"}],
        ):
            planejamento = self.cliente.get("/planejamento/feriados?ano=2026")
        self.assertEqual(planejamento.status_code, 200, planejamento.get_json())
        self.assertEqual(planejamento.get_json()["total_conflitos"], 1)

        alterado = self.cliente.put(
            f"/atividades/{identificador}", data={"status": "Concluída"}
        )
        self.assertEqual(alterado.status_code, 200, alterado.get_json())
        self.assertEqual(self.cliente.get("/atividades/resumo").get_json()["concluidas"], 1)

        with patch.object(
            self.modulo,
            "consultar_feriados",
            return_value=[{"data": "2026-09-07", "nome": "Independência do Brasil"}],
        ):
            planejamento = self.cliente.get("/planejamento/feriados?ano=2026")
        self.assertEqual(planejamento.get_json()["total_conflitos"], 0)

        excluido = self.cliente.delete(f"/atividades/{identificador}")
        self.assertEqual(excluido.status_code, 200)
        self.assertEqual(self.cliente.get("/atividades").get_json()["atividades"], [])
        self.assertEqual(self.cliente.get("/openapi/swagger").status_code, 200)
        caminhos = self.cliente.get("/openapi/openapi.json").get_json()["paths"]
        self.assertGreaterEqual(len(caminhos), 4)
        self.assertIn("/atividades/resumo", caminhos)

    def test_descricao_omitida_preserva_e_vazia_apaga(self):
        criado = self.cliente.post("/atividades", data={
            "titulo": "Teste de edição", "disciplina": "Matemática",
            "descricao": "Texto original", "data_entrega": "2026-10-12",
            "prioridade": "Alta", "status": "Pendente",
        })
        self.assertEqual(criado.status_code, 201, criado.get_json())
        rota = f"/atividades/{criado.get_json()['id']}"
        try:
            resposta = self.cliente.put(rota, data={"status": "Em andamento"})
            self.assertEqual(resposta.status_code, 200, resposta.get_json())
            self.assertEqual(self.cliente.get(rota).get_json()["descricao"], "Texto original")
            resposta = self.cliente.put(rota, data={"descricao": ""})
            self.assertEqual(resposta.status_code, 200, resposta.get_json())
            self.assertEqual(self.cliente.get(rota).get_json()["descricao"], "")
        finally:
            self.cliente.delete(rota)

    def test_falha_externa_nao_bloqueia_o_crud(self):
        from feriados import FalhaConsultaFeriados

        with patch.object(self.modulo, "consultar_feriados", side_effect=FalhaConsultaFeriados()):
            resposta = self.cliente.get("/planejamento/feriados?ano=2026")
        self.assertEqual(resposta.status_code, 502)
        self.assertEqual(self.cliente.get("/atividades").status_code, 200)

    def test_disciplina_digitada_no_cadastro_na_edicao_e_no_filtro(self):
        campos = {"titulo": "Entrega do projeto", "data_entrega": "2026-12-15"}
        resposta = self.cliente.post(
            "/atividades", data={**campos, "disciplina": "  Engenharia    de Software  "}
        )
        self.assertEqual(resposta.status_code, 201, resposta.get_json())
        self.assertEqual(resposta.get_json()["disciplina"], "Engenharia de Software")
        rota = f"/atividades/{resposta.get_json()['id']}"
        try:
            alterada = self.cliente.put(rota, data={"disciplina": "  Gestão de Projetos  "})
            self.assertEqual(alterada.status_code, 200, alterada.get_json())
            self.assertEqual(alterada.get_json()["disciplina"], "Gestão de Projetos")
            listada = self.cliente.get("/atividades", query_string={"disciplina": "GESTAO   DE"})
            self.assertEqual(listada.status_code, 200, listada.get_json())
            self.assertEqual(len(listada.get_json()["atividades"]), 1)
            self.assertEqual(listada.get_json()["atividades"][0]["disciplina"], "Gestão de Projetos")
            literal = self.cliente.get("/atividades", query_string={"disciplina": "%"})
            self.assertEqual(literal.get_json()["atividades"], [])
        finally:
            self.cliente.delete(rota)

    def test_disciplina_vazia_ou_acima_do_limite(self):
        campos = {"titulo": "Exemplo", "data_entrega": "2026-12-15"}
        vazia = self.cliente.post("/atividades", data={**campos, "disciplina": "   "})
        self.assertEqual(vazia.status_code, 400, vazia.get_json())
        longa = self.cliente.post("/atividades", data={**campos, "disciplina": "x" * 121})
        self.assertEqual(longa.status_code, 422, longa.get_json())

    def test_atividade_anterior_mantem_a_disciplina_ao_editar_outro_campo(self):
        from datetime import date
        from model import Atividade, Sessao

        with Sessao() as sessao:
            antiga = Atividade("Leitura", "Português", "", date(2026, 12, 15), "Média")
            sessao.add(antiga)
            sessao.commit()
            rota = f"/atividades/{antiga.id}"
        try:
            mantida = self.cliente.put(rota, data={"status": "Concluída"})
            self.assertEqual(mantida.status_code, 200, mantida.get_json())
            self.assertEqual(mantida.get_json()["disciplina"], "Português")
        finally:
            self.cliente.delete(rota)


if __name__ == "__main__":
    unittest.main()
