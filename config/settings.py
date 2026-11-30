"""Configurações do projeto EcoRadar.

O projeto não usa banco de dados: os dados internos são simulados em
radar/dados.py e os dados externos vêm de APIs públicas (com cache).
"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Para uso acadêmico/local. Em produção, defina DJANGO_SECRET_KEY e DJANGO_DEBUG=0.
SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY", "ecoradar-chave-apenas-para-desenvolvimento-local"
)
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]"]

# Modo demonstração (desligado por padrão): se uma API externa estiver fora do ar e não
# houver coleta salva, mostra dados de EXEMPLO, sempre identificados como tal na interface.
# Para ligar:  PowerShell  $env:ECORADAR_MODO_DEMO="1"   |   Mac/Linux  export ECORADAR_MODO_DEMO=1
MODO_DEMO = os.environ.get("ECORADAR_MODO_DEMO", "0") == "1"

INSTALLED_APPS = [
    "radar",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

# Sem banco de dados.
DATABASES = {}

# Cache em memória (LocMemCache). Usado pelas duas APIs externas.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "ecoradar",
    }
}

LANGUAGE_CODE = "pt-br"
TIME_ZONE = "America/Sao_Paulo"
USE_I18N = True
USE_TZ = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"radar": {"handlers": ["console"], "level": "INFO"}},
}
