"""Render a visual interview as one offline HTML file."""
import argparse
import base64
import hashlib
import json
from html import escape
from pathlib import Path

MIME = {".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif"}


def render(source, destination):
    data = json.loads(source.read_text(encoding="utf-8"))
    sections = []
    if not data["questions"]:
        raise ValueError("Include at least one question")
    for number, question in enumerate(data["questions"], 1):
        cards = []
        if not 2 <= len(question["options"]) <= 4:
            raise ValueError(f"Question {number} needs two to four alternatives")
        for letter, option in zip("ABCD", question["options"]):
            path = source.parent / option["image"]
            encoded = base64.b64encode(path.read_bytes()).decode("ascii")
            url = f'data:{MIME[path.suffix.lower()]};base64,{encoded}'
            label, detail, alt = (escape(option[key]) for key in ("label", "detail", "alt"))
            cards.append(f'''<label class="card"><img src="{url}" alt="{alt}">
                <span><input type="radio" name="q{number}" value="{letter}">
                <strong>{letter} · {label}</strong></span><small>{detail}</small></label>''')
        prompt = escape(question["prompt"])
        sections.append(f'''<fieldset><legend>{number}. {prompt}</legend>
            <div class="cards">{''.join(cards)}</div>
            <label class="note">Your own answer or adjustment
            <input type="text" name="note{number}"></label></fieldset>''')
    template = (Path(__file__).resolve().parents[1] / "assets/page.html").read_text()
    title = escape(data["title"])
    key = hashlib.sha256(source.read_bytes()).hexdigest()[:20]
    page = template.replace("{{key}}", key).replace("{{title}}", title)
    destination.write_text(page.replace("{{questions}}", "\n".join(sections)), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    render(args.source, args.destination)
