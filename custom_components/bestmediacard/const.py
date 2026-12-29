"""Constants for Best Media Card."""

DOMAIN = "bestmediacard"
VERSION = "0.23.0"

MA_DOMAIN = "music_assistant"

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.config"
RESUME_STORAGE_KEY = f"{DOMAIN}.resume"
LOCKS_STORAGE_KEY = f"{DOMAIN}.locks"
STATS_STORAGE_KEY = f"{DOMAIN}.stats"

STATIC_URL = f"/{DOMAIN}_static"
CARD_URL = f"{STATIC_URL}/bestmediacard-card.js"
PANEL_URL = f"{STATIC_URL}/bestmediacard-panel.js"
IMAGE_URL = f"/api/{DOMAIN}/image"
LOCAL_URL = f"/api/{DOMAIN}/local"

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
# what happens when a daily limit is used up while something plays
LIMIT_ENDS = ["now", "chapter", "episode"]
# after a tile has finished: nothing, or the other tiles of the same folder
AFTER_MODES = ["inherit", "stop", "continue"]
# auto = the child decides for songs, chapters always stay in order
ORDER_MODES = ["auto", "child", "fixed", "random"]
SHUFFLE_STORAGE_KEY = f"{DOMAIN}.shuffle"
RESUME_MODES = ["inherit", "on", "off"]

DEFAULT_SETTINGS = {
    "default_resume": False,
}

# Separator between folder id and media uri for items of dynamic folders.
REF_SEP = "::"

CACHE_SECONDS = 600
