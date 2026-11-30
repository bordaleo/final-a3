import os
import sys
import threading

from django.apps import AppConfig


class RadarConfig(AppConfig):
    name = "radar"

    def ready(self):
        """Ao subir o servidor, já começa a coletar as fontes externas em segundo plano.

        Assim, quando a primeira pessoa abrir a tela, o cache costuma estar pronto. Só roda no
        ``runserver`` (no processo que atende as requisições), nunca em testes ou outros comandos.
        """
        if "runserver" not in sys.argv:
            return
        if os.environ.get("RUN_MAIN") != "true" and "--noreload" not in sys.argv:
            return  # processo "pai" do recarregamento automático
        threading.Thread(target=self._aquecer, daemon=True).start()

    @staticmethod
    def _aquecer():
        from .camara import fonte_normas
        from .gdelt import fonte_reputacao

        for fonte in (fonte_normas, fonte_reputacao):
            try:
                fonte.obter_sem_bloquear()
            except Exception:  # noqa: BLE001 - aquecimento é só uma otimização
                pass
