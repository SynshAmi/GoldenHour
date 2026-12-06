"""UI regression checks for the static frontend (no browser needed).

They guard two things DESIGN.md makes binding: the selector contract that the guided demo and
scripts/screenshots.mjs depend on (DESIGN.md §16.2), and the hard visual constraints (DESIGN.md §14.1),
so later changes cannot silently drift back to pills, uppercase labels, glows or a third font family.
"""
import re
from dataclasses import replace
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from core.settings import get_settings

STATIC = Path(__file__).resolve().parents[1] / "app" / "static"
CSS = (STATIC / "css" / "app.css").read_text(encoding="utf-8") + (STATIC / "css" / "landing.css").read_text(encoding="utf-8")
CONSOLE_HTML = (STATIC / "console.html").read_text(encoding="utf-8")
INDEX_HTML = (STATIC / "index.html").read_text(encoding="utf-8")
CONSOLE_JS = (STATIC / "js" / "console.js").read_text(encoding="utf-8")
COMMON_JS = (STATIC / "js" / "common.js").read_text(encoding="utf-8")


def test_header_controls_and_tabs_exist():
    for needle in ('id="demo"', 'id="present"', 'id="theme"', 'id="role"', 'id="kill"', 'id="autonomy"',
                   'id="kill-banner"', 'id="toasts"', 'id="caption-slot"', 'id="live-status"'):
        assert needle in CONSOLE_HTML, needle
    for tab in ("inbox", "case", "dashboard", "audit"):
        assert f'data-tab="{tab}"' in CONSOLE_HTML
    assert 'role="tab"' not in CONSOLE_HTML  # navigation links use aria-current, not tab semantics
    assert "aria-current" in CONSOLE_JS
    for level in ("1", "2", "3"):
        assert f'data-level="{level}"' in CONSOLE_HTML


def test_selector_contract_used_by_demo_and_screenshots():
    for needle in ("case-row", "class=\"ledger\"", "quarantine", 'id="sim-upload"', 'id="day-chart"', 'id="dash-replay"',
                   'id="verify"', "verify-banner ok", "verify-banner bad", 'data-mode="model"', 'id="c-outbox"',
                   "class=\"block ", "data-id=", "data-process="):
        assert needle in CONSOLE_JS, needle


def test_theme_and_presentation_are_independent_and_persisted():
    assert "gh.theme" in CONSOLE_HTML and "gh.present" in CONSOLE_HTML  # applied before first paint
    assert "gh.theme" in INDEX_HTML
    assert 'html[data-theme="light"]' in CSS
    presentation_block = re.search(r"html\.presentation \{([^}]*)\}", CSS).group(1)
    assert "--color-bg" not in presentation_block and "--color-text" not in presentation_block  # scale only, no palette


def test_type_system_is_archivo_plus_geist_mono():
    families = set(re.findall(r'font-family:\s*"([^"]+)"', CSS))
    assert families == {"Archivo", "Geist Mono"}, families
    fonts = {p.name for p in (STATIC / "fonts").iterdir()}
    assert fonts == {"Archivo-Variable.woff2", "Archivo-Italic-Variable.woff2", "Archivo-OFL.txt",
                     "GeistMono-Variable.woff2", "Geist-OFL.txt"}, fonts
    for url in re.findall(r'url\("\.\./fonts/([^"]+)"\)', CSS):
        assert url in fonts, url
    assert "--stretch-identity" in CSS and "font-style: italic" in CSS  # the expanded italic identity voice
    for gone in ("Instrument Serif", "Plex", "JetBrains", '"Geist",', "Inter,"):
        assert gone not in CSS + CONSOLE_JS + INDEX_HTML + CONSOLE_HTML, gone


def test_design_hard_constraints():
    assert "999px" not in CSS and "var(--pill)" not in CSS
    assert "text-transform: uppercase" not in CSS and "text-transform:uppercase" not in CONSOLE_JS
    assert "backdrop-filter" not in CSS and "text-shadow" not in CSS and "drop-shadow" not in CSS
    assert "radial-gradient" not in CSS
    infinite = re.findall(r"[^;{}]*infinite[^;{}]*", CSS)
    assert all("shimmer" in rule for rule in infinite), infinite  # only the loading skeleton may loop
    radii = set(re.findall(r"border-radius:\s*([^;]+);", CSS))
    allowed = {"var(--radius-xs)", "var(--radius-sm)", "var(--radius-md)", "var(--radius-lg)", "50%", "2px", "3px",
               "var(--radius-md) var(--radius-md) var(--radius-md) var(--radius-xs)", "0 var(--radius-xs) var(--radius-xs) 0"}
    assert radii <= allowed, radii - allowed


def test_retired_tokens_are_gone_from_the_frontend():
    for token in ("--coral", "--teal", "--violet", "--sky", "--gold-", "--ink-", "--accent", "--faint", "--muted)"):
        assert token not in CSS + CONSOLE_JS + COMMON_JS, token


def test_pages_and_fonts_are_served(tmp_path):
    settings = replace(get_settings(), llm_mode="mock", db_path=tmp_path / "ui.db", seed_history=False, live_feed=False, day_backfill=False)
    client = TestClient(create_app(settings))
    for path in ("/", "/console", "/static/css/app.css", "/static/css/landing.css", "/static/js/console.js",
                 "/static/fonts/Archivo-Variable.woff2", "/static/fonts/Archivo-Italic-Variable.woff2", "/static/fonts/GeistMono-Variable.woff2",
                 "/static/vendor/icons.svg"):
        assert client.get(path).status_code == 200, path
    sprite = client.get("/static/vendor/icons.svg").text
    for symbol in ("i-sun", "i-moon", "i-pause", "i-check", "i-alert", "i-x", "logo"):
        assert f'id="{symbol}"' in sprite, symbol


def test_landing_pipeline_has_accessible_playback_controls():
    for needle in ('id="pipe-prev"', 'id="pipe-play"', 'id="pipe-next"', 'id="pipe-controls"', 'aria-label="Previous stage"', 'aria-label="Next stage"'):
        assert needle in INDEX_HTML, needle
    assert "prefers-reduced-motion" in INDEX_HTML  # no autoplay under reduced motion
    assert INDEX_HTML.count("requestAnimationFrame(frame)") == 1  # one loop drives playback: no competing timers
    sprite = (STATIC / "vendor" / "icons.svg").read_text(encoding="utf-8")
    assert 'id="i-step-prev"' in sprite and 'id="i-step-next"' in sprite


def test_trace_keeps_every_event_state_distinct():
    for state in ("st-ok", "st-alert", "st-blocked", "st-error", "st-paused"):
        assert f".line.{state}" in CSS or state == "st-ok", state
    for state in ("running", "done", "flagged", "blocked", "failed", "waiting"):
        assert f'data-state="{state}"' in CSS, state

