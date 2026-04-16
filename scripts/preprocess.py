#!/usr/bin/env python3
"""Preprocess structured_articles.csv → public/data/headlines.json

Run once before `npm run dev` or before deploying:
  python3 scripts/preprocess.py
"""

import csv
import json
import os

CSV_PATH = os.path.join(
    os.path.dirname(__file__), '..', '..',
    'nyt-mini-vows', 'data', 'processed', 'structured_articles.csv'
)
OUTPUT_PATH = os.path.join(
    os.path.dirname(__file__), '..', 'public', 'data', 'headlines.json'
)


def main():
    with open(CSV_PATH, encoding='utf-8') as f:
        rows = list(csv.DictReader(f))

    articles = []
    for r in rows:
        headline = r.get('headline_main', '').strip()
        if not headline:
            continue
        articles.append({
            'headline': headline,
            'kicker':   r.get('headline_kicker', '').strip(),
            'abstract': r.get('abstract', '').strip(),
            'pub_date': r.get('pub_date', '')[:10],
            'web_url':  r.get('web_url', '').strip(),
            'how_they_met': r.get('how_they_met_category', '').strip(),
            'dating_app':   r.get('dating_app_name', '').strip(),
        })

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(articles, f, ensure_ascii=False, separators=(',', ':'))

    print(f'Wrote {len(articles)} articles → {OUTPUT_PATH}')


if __name__ == '__main__':
    main()
