from django.urls import re_path

from . import views

urlpatterns = [
    re_path(r"^indicadores/?$", views.indicadores, name="indicadores"),
    re_path(r"^lojas/?$", views.lojas, name="lojas"),
    re_path(r"^riscos/?$", views.riscos, name="riscos"),
    re_path(r"^normas/?$", views.normas, name="normas"),
    re_path(r"^reputacao/?$", views.reputacao, name="reputacao"),
    re_path(r"^historico/?$", views.historico, name="historico"),
    # Extras (relatório exportável e saúde das fontes).
    re_path(r"^relatorio/?$", views.relatorio, name="relatorio"),
    re_path(r"^status/?$", views.status, name="status"),
]
