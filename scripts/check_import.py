"""Import the integration with stubbed Home Assistant modules to catch module-level errors."""
import importlib, sys, types
try:  # real voluptuous in CI; a tiny stand-in elsewhere is enough to catch import errors
    import voluptuous  # noqa: F401
except ImportError:
    sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent / "fakes"))
from unittest.mock import MagicMock

class StubModule(types.ModuleType):
    def __getattr__(self, name):
        if name.startswith("__"):
            raise AttributeError(name)
        m = MagicMock(name=f"{self.__name__}.{name}")
        setattr(self, name, m)
        return m

def stub(name):
    parts = name.split(".")
    for i in range(1, len(parts) + 1):
        n = ".".join(parts[:i])
        if n not in sys.modules:
            mod = StubModule(n)
            mod.__path__ = []
            sys.modules[n] = mod
            if i > 1:
                setattr(sys.modules[".".join(parts[:i-1])], parts[i-1], mod)

for n in ["homeassistant.components.http.auth", "homeassistant.components.websocket_api",
          "homeassistant.components.frontend", "homeassistant.components.panel_custom",
          "homeassistant.config_entries", "homeassistant.core", "homeassistant.exceptions",
          "homeassistant.helpers.device_registry", "homeassistant.helpers.entity_registry",
          "homeassistant.helpers.event", "homeassistant.helpers.entity_platform", "homeassistant.components.switch", "homeassistant.components.sensor", "homeassistant.components.event", "homeassistant.const", "homeassistant.helpers.storage", "homeassistant.helpers.aiohttp_client",
          "homeassistant.helpers.config_validation", "homeassistant.helpers.typing", "homeassistant.helpers.http",
          "homeassistant.util.dt",
          "homeassistant", "music_assistant_models.enums"]:
    stub(n)
sys.modules["homeassistant.exceptions"].HomeAssistantError = type("HomeAssistantError", (Exception,), {})
sys.modules["homeassistant.core"].callback = lambda f: f
class _View: pass
sys.modules["homeassistant.components.http"].HomeAssistantView = _View
class _Flow:
    def __init_subclass__(cls, **kw): pass
sys.modules["homeassistant.config_entries"].ConfigFlow = _Flow
class _Entity:
    def async_on_remove(self, f): pass
sys.modules["homeassistant.components.switch"].SwitchEntity = _Entity
sys.modules["homeassistant.components.sensor"].SensorEntity = _Entity
sys.modules["homeassistant.components.event"].EventEntity = _Entity

try:
    import aiohttp  # noqa: F401
except ImportError:
    stub("aiohttp")

sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else "custom_components")
for m in ["bestmediacard", "bestmediacard.manager", "bestmediacard.websocket", "bestmediacard.image", "bestmediacard.local", "bestmediacard.config_flow", "bestmediacard.switch", "bestmediacard.sensor", "bestmediacard.event", "bestmediacard.services"]:
    importlib.import_module(m)
from bestmediacard.manager import CONFIG_SCHEMA, normalize_uri
assert normalize_uri("https://open.spotify.com/playlist/2eAJKoGXzQHsXlFr8aFmLI?si=x") == "spotify://playlist/2eAJKoGXzQHsXlFr8aFmLI"
print("IMPORT_OK")
