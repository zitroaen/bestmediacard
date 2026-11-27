"""Constants for Best Media Card."""

DOMAIN = "bestmediacard"
VERSION = "0.1.0"

MA_DOMAIN = "music_assistant"

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.config"
RESUME_STORAGE_KEY = f"{DOMAIN}.resume"

STATIC_URL = f"/{DOMAIN}_static"
CARD_URL = f"{STATIC_URL}/bestmediacard-card.js"
PANEL_URL = f"{STATIC_URL}/bestmediacard-panel.js"
IMAGE_URL = f"/api/{DOMAIN}/image"

PANEL_PATH = DOMAIN
PANEL_TITLE = "Kinder-Player"
PANEL_ICON = "mdi:teddy-bear"

NODE_FOLDER = "folder"
NODE_MEDIA = "media"

SOURCE_MANUAL = "manual"
SOURCE_PLAYLIST = "playlist"
SOURCE_ARTIST = "artist"
SOURCE_ALBUM = "album"
SOURCES = [SOURCE_MANUAL, SOURCE_PLAYLIST, SOURCE_ARTIST, SOURCE_ALBUM]

SORTS = ["natural", "year", "year_desc", "source"]
RESUME_MODES = ["inherit", "on", "off"]

DEFAULT_SETTINGS = {
    "volume_step": 0.05,
    "default_speaker": "",
    "default_resume": False,
    "idle_timeout": 120,
    "tile_size": 220,
    "show_names": False,
    "volume_dots": 6,
    "tap_guard_ms": 700,
}

# Separator between folder id and media uri for items of dynamic folders.
REF_SEP = "::"

CACHE_SECONDS = 600
