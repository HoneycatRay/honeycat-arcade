#!/usr/bin/env python3
"""Lightweight static and browser smoke tests for Honeycat Arcade.

Static checks rely exclusively on the Python standard library so they can run
anywhere without extra dependencies. Pass ``--browser`` (used in CI) to also
execute an end-to-end Playwright Chromium smoke test against a local HTTP
server.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

EXTERNAL_SCHEMES = (
    "http://",
    "https://",
    "//",
    "mailto:",
    "tel:",
    "data:",
    "javascript:",
)


class _AssetReferenceParser(HTMLParser):
    """Collect local ``<link href>`` and ``<script src>`` references from HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.references: list[tuple[str, str]] = []

    def handle_starttag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        tag_lower = tag.lower()
        attr_map = {name.lower(): value for name, value in attrs}
        if tag_lower == "link" and attr_map.get("href"):
            self.references.append(("link[href]", attr_map["href"] or ""))
        elif tag_lower == "script" and attr_map.get("src"):
            self.references.append(("script[src]", attr_map["src"] or ""))


def _is_external_or_anchor(target: str) -> bool:
    stripped = target.strip()
    if not stripped or stripped.startswith("#"):
        return True
    lowered = stripped.lower()
    return any(lowered.startswith(prefix) for prefix in EXTERNAL_SCHEMES)


def _resolve_local_path(base_dir: Path, raw_target: str) -> Path | None:
    """Resolve a local relative target inside REPO_ROOT, or return None if external."""
    target = raw_target.strip()
    if target.startswith("<") and target.endswith(">"):
        target = target[1:-1].strip()
    else:
        # Strip optional Markdown link title such as: (path/to/file.md "title")
        target = target.split()[0] if target else ""

    if _is_external_or_anchor(target):
        return None

    parsed = urllib.parse.urlsplit(target)
    if parsed.scheme or parsed.netloc:
        return None

    rel_path = urllib.parse.unquote(parsed.path)
    if not rel_path:
        return None

    if rel_path.startswith("/"):
        candidate = (REPO_ROOT / rel_path.lstrip("/")).resolve()
    else:
        candidate = (base_dir / rel_path).resolve()

    return candidate


def _is_within_repo(path: Path) -> bool:
    try:
        path.relative_to(REPO_ROOT.resolve())
        return True
    except ValueError:
        return False


def check_index_assets() -> list[str]:
    """Verify all local <link href> and <script src> assets in index.html exist."""
    index_path = REPO_ROOT / "index.html"
    if not index_path.is_file():
        return [f"Missing entry file: {index_path}"]

    parser = _AssetReferenceParser()
    parser.feed(index_path.read_text(encoding="utf-8"))

    errors: list[str] = []
    checked = 0

    for tag_desc, raw_ref in parser.references:
        resolved = _resolve_local_path(index_path.parent, raw_ref)
        if resolved is None:
            continue
        checked += 1
        if not _is_within_repo(resolved):
            errors.append(
                f"index.html {tag_desc} points outside repository: {raw_ref}"
            )
        elif not resolved.is_file():
            errors.append(
                f"index.html {tag_desc} target does not exist: {raw_ref}"
            )

    if checked == 0:
        errors.append("No local <link href> or <script src> assets found in index.html")

    print(f"[static] index.html asset check: {checked} local reference(s) checked")
    return errors


def _strip_markdown_code(markdown_text: str) -> str:
    """Remove fenced code blocks and inline code spans before link extraction."""
    without_fences = re.sub(r"```[\s\S]*?```", "", markdown_text)
    without_inline = re.sub(r"`[^`\n]*`", "", without_fences)
    return without_inline


def check_readme_links() -> list[str]:
    """Verify all local Markdown links in README.md point to existing files."""
    readme_path = REPO_ROOT / "README.md"
    if not readme_path.is_file():
        return [f"Missing documentation file: {readme_path}"]

    content = _strip_markdown_code(readme_path.read_text(encoding="utf-8"))
    link_pattern = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")

    errors: list[str] = []
    checked = 0

    for match in link_pattern.finditer(content):
        raw_target = match.group(1)
        resolved = _resolve_local_path(readme_path.parent, raw_target)
        if resolved is None:
            continue
        checked += 1
        if not _is_within_repo(resolved):
            errors.append(
                f"README.md link points outside repository: {raw_target}"
            )
        elif not resolved.exists():
            errors.append(
                f"README.md link target does not exist: {raw_target}"
            )

    print(f"[static] README.md link check: {checked} local link(s) checked")
    return errors


def _wait_for_server(url: str, proc: subprocess.Popen[bytes], timeout: float = 10.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            raise RuntimeError(
                f"Local HTTP server exited prematurely with code {proc.returncode}"
            )
        try:
            with urllib.request.urlopen(url, timeout=1.0) as response:
                if response.status == 200:
                    return
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.1)
    raise RuntimeError(f"Timed out waiting for local HTTP server at {url}")


def run_browser_smoke_test(port: int) -> list[str]:
    """Run Playwright Chromium smoke test against a local Python HTTP server."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        return [
            "Playwright is not installed. Install it with: "
            "python3 -m pip install playwright && python3 -m playwright install chromium"
        ]

    base_url = f"http://127.0.0.1:{port}"
    server_proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
        cwd=str(REPO_ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    errors: list[str] = []
    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        _wait_for_server(f"{base_url}/index.html", server_proc)

        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            try:
                context = browser.new_context(
                    viewport={"width": 1280, "height": 800}
                )
                page = context.new_page()

                def handle_route(route) -> None:
                    hostname = urllib.parse.urlsplit(route.request.url).hostname
                    if hostname in {"127.0.0.1", "localhost"}:
                        route.continue_()
                    else:
                        # Stub external requests (e.g. GTM) so offline runs stay clean.
                        route.fulfill(
                            status=200,
                            content_type="application/javascript",
                            body="",
                        )

                page.route("**/*", handle_route)
                page.on(
                    "console",
                    lambda msg: console_errors.append(msg.text)
                    if msg.type == "error"
                    else None,
                )
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))

                page.goto(f"{base_url}/index.html", wait_until="load")

                registered_games = page.evaluate(
                    """() => {
                        const registry = window.MiniArcadeGames || {};
                        return Object.entries(registry).map(([key, game]) => ({
                            key,
                            id: game && game.id ? String(game.id) : "",
                            name: game && game.name ? String(game.name) : ""
                        }));
                    }"""
                )

                if not registered_games:
                    errors.append("window.MiniArcadeGames is empty")
                    return errors

                print(
                    f"[browser] Found {len(registered_games)} registered game(s): "
                    + ", ".join(g["id"] or g["key"] for g in registered_games)
                )

                card_count = page.locator("#gameGrid .game-card").count()
                if card_count != len(registered_games):
                    errors.append(
                        f"Rendered game card count ({card_count}) does not match "
                        f"registered games ({len(registered_games)})"
                    )

                for game in registered_games:
                    game_label = game["id"] or game["key"]
                    game_name = game["name"]
                    if not game_name:
                        errors.append(f"Game '{game_label}' is missing a name")
                        continue

                    exact_name = re.compile(rf"^\s*{re.escape(game_name)}\s*$")
                    card = page.locator("#gameGrid .game-card").filter(
                        has=page.locator("h3", has_text=exact_name)
                    )
                    if card.count() != 1:
                        errors.append(
                            f"Expected 1 card for game '{game_name}', found {card.count()}"
                        )
                        continue

                    # Launch game
                    card.first.click()
                    page.wait_for_selector("#gameModal.is-open", state="visible", timeout=5000)

                    modal_title = page.locator("#gameTitle").inner_text().strip()
                    if modal_title != game_name:
                        errors.append(
                            f"Modal title '{modal_title}' did not match '{game_name}'"
                        )

                    child_count = page.locator("#gameContainer").evaluate(
                        "el => el.childElementCount"
                    )
                    if child_count == 0:
                        errors.append(
                            f"Game '{game_label}' rendered an empty #gameContainer on launch"
                        )

                    page.wait_for_timeout(150)

                    # Pause game
                    page.locator("#pauseButton").click()
                    page.wait_for_timeout(100)

                    # Restart game
                    page.locator("#restartButton").click()
                    page.wait_for_timeout(150)

                    restarted_children = page.locator("#gameContainer").evaluate(
                        "el => el.childElementCount"
                    )
                    if restarted_children == 0:
                        errors.append(
                            f"Game '{game_label}' rendered an empty #gameContainer after restart"
                        )

                    # Close game
                    page.locator("#closeGameButton").click()
                    page.wait_for_selector("#gameModal.hidden", state="attached", timeout=5000)

                    remaining_children = page.locator("#gameContainer").evaluate(
                        "el => el.childElementCount"
                    )
                    if remaining_children != 0:
                        errors.append(
                            f"Game '{game_label}' left {remaining_children} element(s) in #gameContainer after close"
                        )

                    print(
                        f"[browser] Verified lifecycle (launch -> pause -> restart -> close): {game_label}"
                    )
            finally:
                browser.close()
    finally:
        server_proc.terminate()
        try:
            server_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server_proc.kill()
            server_proc.wait(timeout=5)

    for err in console_errors:
        errors.append(f"Browser console error: {err}")
    for err in page_errors:
        errors.append(f"Uncaught pageerror: {err}")

    if not console_errors and not page_errors:
        print("[browser] Zero console errors and zero pageerror exceptions")

    return errors


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(
        description="Run static and optional Playwright browser smoke tests for Honeycat Arcade."
    )
    parser.add_argument(
        "--browser",
        action="store_true",
        help="Also run Playwright Chromium end-to-end smoke tests.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8000,
        help="Port for the temporary local HTTP server in --browser mode (default: 8000).",
    )
    args = parser.parse_args()

    errors: list[str] = []
    errors.extend(check_index_assets())
    errors.extend(check_readme_links())

    if args.browser:
        errors.extend(run_browser_smoke_test(args.port))

    if errors:
        print("\nSmoke test FAILED:", file=sys.stderr)
        for error in errors:
            print(f"  - {error}", file=sys.stderr)
        return 1

    print("\nSmoke test PASSED.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
