"""Run with Python Playwright and installed Chromium, from any working directory."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(15000)
    click = page.click

    def shot(phase):
        page.wait_for_function(
            "phase => document.querySelector('.battlefield').dataset.ascension === phase",
            arg=phase,
        )

    def result():
        page.wait_for_selector(".complete")
        assert "1,820" in page.inner_text(".result")
        assert page.locator(".combat-log p").count() == 5
        assert page.locator(".evo-event").count() == 2
        assert page.locator('.ki-meter[aria-valuenow="100"]').count() == 2
        assert not page.locator("[data-ascension]").count()

    click(".nav:nth-child(3)")
    click(".evo-option:last-child")
    assert page.locator('.ki-meter[aria-valuenow="0"]').count() == 2
    start = ".battle-controls .primary"
    pause = ".battle-controls button:nth-child(2)"
    skip = ".battle-controls button:nth-child(3)"
    click(start)
    shot("gather")
    click(pause)
    assert page.locator(".evo-option:disabled").count() == 2
    assert not page.locator(".rig[data-evolved]").count()
    before = page.locator(".rig1").evaluate("node=>node.style.transform")
    page.wait_for_timeout(250)
    assert page.locator(".rig1").evaluate("node=>node.style.transform") == before
    click(skip)
    result()

    click(start)
    shot("release")
    click(pause)
    assert "11,700" in page.inner_text(".evo-delta")
    assert page.locator(".move-caption").evaluate("node=>node.scrollWidth<=node.clientWidth")
    assert page.locator(".rig1 .golden").count() == 1
    page.select_option('[aria-label="Playback speed"]', "4× speed")
    click(pause)
    result()

    click(".result .outline")
    page.wait_for_selector(".damage-detail")
    rows = page.locator(".evo-outcomes tbody tr")
    assert rows.count() == 4
    for row, expected in enumerate([
        ["P1", "7", "1,338", "0"], ["P1", "5", "3,760", "0"],
        ["P2", "6", "0", "1,584"], ["P1", "5", "1,820", "0"],
    ]):
        assert rows.nth(row).locator("td").all_text_contents() == expected
    assert page.locator(".form-mark").count() == 2
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    click(".evo-jump")
    assert page.input_value(".scrub") == "3"
    assert "Super Saiyan Vegeta" in page.inner_text(".energy-readout")
    assert "P2 Vegeta" in page.inner_text(".damage-detail")
    page.keyboard.press("ArrowRight")
    assert "P2 Super Saiyan Vegeta" in page.inner_text(".damage-detail")
    assert "Super Saiyan Goku" in page.inner_text(".energy-readout")
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("""() => {
        window.reveals = 0;
        new MutationObserver(changes => window.reveals += changes.length)
          .observe(document.querySelector('#app'), {attributes:true, subtree:true,
                   attributeFilter:['data-ascension']});
    }""")
    click(".report-head button")
    result()
    assert page.evaluate("window.reveals") == 0
    assert not errors, errors


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            tab = browser.new_page(viewport={"width": 320, "height": 800})
            tab.goto(f"http://127.0.0.1:{server.server_port}/")
            verify(tab)
            print("Evolution browser checks passed")
        finally:
            browser.close()
            server.shutdown()
