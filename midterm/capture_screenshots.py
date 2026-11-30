"""Capture the current prototype and record the exact example used in the paper.

The example starts from Indranil Gupta, a researcher a CS student would know from
class, and must have ten suggestions that each appear on more than one UIUC paper.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'prototype'))
from serve import make_server

EXAMPLE_SEED = 'https://openalex.org/A5027240302'  # Indranil Gupta


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--out', type=Path, default=ROOT / 'midterm/review/screenshots',
                        help='folder for the three screenshots and capture.json (final report: final/latex/figures)')
    parser.add_argument('--chromium', default=next((p for p in ('/usr/bin/chromium', '/opt/pw-browsers/chromium') if Path(p).exists()), '/usr/bin/chromium'))
    args = parser.parse_args()
    bundle = json.loads((ROOT / 'prototype/web/data.json').read_text())
    authors = json.loads((ROOT / 'prototype/uiuc_data_scaled.json').read_text())['authors']
    seed = next(row for row in bundle['seeds'] if row['id'] == EXAMPLE_SEED)
    suggestions = bundle['recommendations'][seed['id']]
    assert all(authors[row['id']]['paper_count'] > 1 for row in suggestions), 'example must avoid one-paper authors'
    candidate = suggestions[0]
    people = {row['id']: row['name'] for row in bundle['graph']['nodes']}
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    server = make_server(port=0)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as engine:
            browser = engine.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
            page = browser.new_page(viewport={'width': 1440, 'height': 1000}, device_scale_factor=3)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/web/')
            page.wait_for_selector('.person-row')
            # Step 1: the top of the page, with the first few researchers, at a narrower width so it reads in print.
            page.set_viewport_size({'width': 1100, 'height': 1000})
            page.screenshot(path=str(out / '01-seeds.png'), clip={'x': 0, 'y': 0, 'width': 1100, 'height': 700})
            page.set_viewport_size({'width': 1440, 'height': 1000})
            page.locator(f'.select-seed-btn[data-seed-id="{seed["id"]}"]').click()
            page.wait_for_selector('.map-node')
            page.wait_for_timeout(1500)
            # Step 2: the list and the map together, as the student sees them.
            box = page.locator('.overview').bounding_box()
            map_clip = {'x': box['x'], 'y': box['y'], 'width': box['width'], 'height': min(box['height'], 640)}
            page.screenshot(path=str(out / '02-map.png'), clip=map_clip)
            # Step 3: a narrower window keeps the person page legible in print.
            page.set_viewport_size({'width': 1100, 'height': 1000})
            page.locator('.suggestion').first.click()
            page.wait_for_selector('#personCard .chain')
            assert page.locator('#personCard h1').inner_text() == candidate['name']
            names = page.locator('#personCard .chain .who').all_inner_texts()
            assert names == [people[node] for node in candidate['path_ids']], names
            # Keep the heading, the reasons and the introduction route; the drafts follow below.
            page.evaluate('window.scrollTo(0, 0)')
            card = page.locator('#personCard').bounding_box()
            route = page.locator('#personCard .person-section').nth(1).bounding_box()
            page.screenshot(path=str(out / '03-recommendation.png'), full_page=True, clip={
                'x': card['x'] - 8, 'y': card['y'] - 4, 'width': card['width'] + 16,
                'height': route['y'] + route['height'] - card['y'] + 12})
            assert page.locator('.ranking-details').get_attribute('open') is None
            page.locator('.ranking-details summary').click()
            assert page.locator('.ranking-details .metrics').is_visible()
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    record = {
        'dataset_sha256': hashlib.sha256((ROOT / 'prototype/uiuc_data_scaled.json').read_bytes()).hexdigest(),
        'model_version': bundle['metadata']['model_version'],
        'seed_id': seed['id'], 'seed_name': seed['name'],
        'candidate_id': candidate['id'], 'candidate_name': candidate['name'],
        'path_ids': candidate['path_ids'], 'path_names': [people[node] for node in candidate['path_ids']],
        'viewport': {'width': 1440, 'card_width': 1100, 'height': 1000, 'device_scale_factor': 3},
        'map_crop': map_clip,
        'screenshot_sha256': {name: hashlib.sha256((out / name).read_bytes()).hexdigest()
                              for name in ['01-seeds.png', '02-map.png', '03-recommendation.png']},
        'source_sha256': {name: hashlib.sha256((ROOT / 'prototype/web' / name).read_bytes()).hexdigest()
                          for name in ['data.json', 'app.js', 'index.html', 'styles.css']},
    }
    (out / 'capture.json').write_text(json.dumps(record, indent=2) + '\n')
    print('Captured current example:', ' → '.join(record['path_names']))


if __name__ == '__main__':
    main()
