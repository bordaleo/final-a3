"""Coleta as duas APIs agora e grava os arquivos de segurança (radar/fallback/).

Uso:  python manage.py coletar_dados

Rode antes de uma apresentação: se a GDELT ou a Câmara estiverem fora do ar
durante a demonstração, o painel usa a última coleta salva (plano B).
A GDELT limita as consultas; se falhar, o comando espera e tenta de novo.
"""
import time

from django.core.cache import cache
from django.core.management.base import BaseCommand

from radar.camara import fonte_normas
from radar.fontes import FonteIndisponivel
from radar.gdelt import fonte_reputacao


class Command(BaseCommand):
    help = "Coleta Câmara e GDELT e salva os arquivos de segurança."

    def add_arguments(self, parser):
        parser.add_argument("--tentativas", type=int, default=4)
        parser.add_argument("--espera", type=int, default=45, help="segundos entre tentativas")

    def handle(self, *args, **opcoes):
        for rotulo, fonte in (("Câmara dos Deputados", fonte_normas), ("GDELT", fonte_reputacao)):
            self.stdout.write(f"Coletando {rotulo}...")
            for tentativa in range(1, opcoes["tentativas"] + 1):
                cache.delete(fonte.chave_cache)
                try:
                    dados = fonte.obter()
                except FonteIndisponivel:
                    dados = None
                if dados and dados["fonte"] == "ao vivo":
                    self.stdout.write(self.style.SUCCESS(f"  OK (tentativa {tentativa}): salvo em {fonte.arquivo}"))
                    break
                self.stdout.write(self.style.WARNING(f"  tentativa {tentativa} falhou"))
                if tentativa < opcoes["tentativas"]:
                    self.stdout.write(f"  aguardando {opcoes['espera']} s...")
                    time.sleep(opcoes["espera"])
            else:
                self.stdout.write(self.style.ERROR(f"  Não foi possível coletar {rotulo} agora. Tente mais tarde."))
