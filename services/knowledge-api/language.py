"""Idioma de las respuestas del agente.

El modelo sigue la regla IDIOMA de `AGENT_SYSTEM_PROMPT`, pero los mensajes
fijos (bloqueos, "sin información", fallos) no pasan por el modelo:
`localize()` los devuelve en inglés cuando la pregunta está en inglés.

Detección determinista por palabras frecuentes, sin otra llamada al modelo.
Ante la duda gana el español, el idioma de la base de conocimiento.
"""

from __future__ import annotations

import re
from typing import Literal

Language = Literal["es", "en"]

_WORD_RE = re.compile(r"[a-záéíóúüñ']+")
_ENGLISH_WORDS = frozenset(
    "the a an is are was were be do does did can could will would should have has how what which who when where why "
    "my your our their this that these those and or of to in on at for from with without about me you we they it i "
    "please tell show give ignore write help translate order track tracking shipment package parcel delivery "
    "return returns refund policy warehouse storage stock inventory open hello hi thanks".split()
)
_SPANISH_WORDS = frozenset(
    "el la los las un una unos unas es son era ser hacer hace puedo puede puedes cómo como qué que cuál cuáles quién "
    "cuándo cuando dónde donde cuánto cuánta cuántos cuesta mi mis tu tus su sus este esta estos y o de del al en por "
    "para con sin sobre me te se lo le yo no sí hay quiero dame dime muéstrame ignora escribe ayúdame pedido envío "
    "paquete entrega devolución devoluciones política almacén tarifa incidencias hola gracias".split()
)


def detect_language(text: str) -> Language:
    lowered = text.lower()
    words = _WORD_RE.findall(lowered)
    english = sum(word in _ENGLISH_WORDS for word in words)
    spanish = sum(word in _SPANISH_WORDS for word in words)
    if re.search(r"[¿¡ñ]", lowered):
        spanish += 2
    return "en" if english > spanish else "es"


def localize(question: str, *, es: str, en: str) -> str:
    return en if detect_language(question) == "en" else es
