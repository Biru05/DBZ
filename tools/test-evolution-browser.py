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
        assert page.inner_text(".result h2") == "Super Saiyan Goku"
        assert page.inner_text(".hp-label strong") == "1,820"
        assert page.locator(".verdict-stats strong").all_text_contents() == [
            "5", "3,895", "3,315", "580",
        ]
        assert not page.locator(".result.reveal").count()  # skip, 4x or reduced motion
        assert page.locator(".result").evaluate("e => e.scrollWidth <= e.clientWidth")
        assert page.locator(".combat-log p").count() == 5
        assert page.locator(".evo-event").count() == 2
        assert page.locator('.ki-meter[aria-valuenow="100"]').count() == 2
        assert not page.locator("[data-ascension]").count()

    if page.locator("#skip").is_visible():
        click("#skip")
    page.wait_for_selector(".fighter-card")
    click(".nav:nth-child(3)")
    start = ".battle-controls .primary"
    pause = ".battle-controls button:nth-child(2)"
    skip = ".battle-controls button:nth-child(3)"
    click(start)
    page.wait_for_function("document.querySelectorAll('.articulated').length === 2")
    bodies = page.locator(".duel-body")
    assert bodies.count() == 2 and bodies.first.is_visible()
    assert not page.locator(".rig0 .pose").is_visible()
    pixels = "nodes => nodes.map(node => node.toDataURL())"
    guard = bodies.evaluate_all(pixels)
    page.wait_for_timeout(380)
    assert all(a != b for a,b in zip(guard, bodies.evaluate_all(pixels)))
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_selector("#app.motion-off", state="attached")
    assert not bodies.first.is_visible() and page.locator(".rig0 .pose").is_visible()
    page.emulate_media(reduced_motion="no-preference")
    bodies.first.wait_for(state="visible")
    page.wait_for_selector(".impact-stop", timeout=30000)
    page.wait_for_selector(".result.reveal")
    page.wait_for_selector(".counting", state="detached")
    assert page.inner_text(".hp-label strong") == "1,942"
    assert page.inner_text(".finisher b") == "Final Flash"
    assert page.locator(".verdict-stats strong").all_text_contents() == [
        "8", "3,430", "763", "2,667",
    ]
    assert page.locator(".result").evaluate(
        "e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight"
    )
    original = page.inner_text(".result")
    click(".result .primary")
    click(skip)
    assert page.inner_text(".result") == original
    assert not page.locator(".result.reveal").count()

    click(".evo-option:last-child")
    assert page.locator('.ki-meter[aria-valuenow="0"]').count() == 2
    click(start)
    shot("gather")
    click(pause)
    assert page.locator(".evo-option:disabled").count() == 2
    assert not page.locator(".rig[data-evolved]").count()
    before = page.locator(".rig1").evaluate("node=>node.style.transform")
    assert bodies.count() == 2 and bodies.last.is_visible()
    held = bodies.evaluate_all(pixels)
    page.wait_for_timeout(250)
    assert bodies.evaluate_all(pixels) == held
    assert page.locator(".rig1").evaluate("node=>node.style.transform") == before
    click(skip)
    result()

    click(start)
    shot("release")
    click(pause)
    assert "11,700" in page.inner_text(".evo-delta")
    assert page.locator(".move-caption").evaluate("node=>node.scrollWidth<=node.clientWidth")
    assert page.locator(".rig1 .golden").count() == 1
    assert page.locator(".rig1.articulated .duel-body").is_visible()
    page.select_option('[aria-label="Playback speed"]', "4× speed")
    click(pause)
    result()

    click(".result .outline")
    page.get_by_role("tab", name="What If").click()
    rows = page.locator(".evo-outcomes tbody tr")
    assert rows.count() == 4
    for row, expected in enumerate([
        ["P1", "7", "1,338", "0"], ["P1", "5", "3,760", "0"],
        ["P2", "6", "0", "1,584"], ["P1", "5", "1,820", "0"],
    ]):
        assert rows.nth(row).locator("td").all_text_contents() == expected
    page.get_by_role("tab", name="Battle Timeline").click()
    page.wait_for_selector(".form-mark")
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
    page.emulate_media(reduced_motion="no-preference")
    for mode in ["Dokkan", "Pettan", "Saga Power"]:
        click(".nav:first-child")
        if mode != "Dokkan":
            page.get_by_text(mode, exact=True).first.click()
        # Mirror match. Both fighters must remain visible on a draw.
        for _ in range(2):
            page.locator(".fighter-card").first.click()
        click(".nav:nth-child(3)")
        click(skip)
        assert page.inner_text(".verdict-word") == "DRAW"
        assert page.locator(".champion .result-art").count() == 2
        assert not page.locator(".victory-meter").count()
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
