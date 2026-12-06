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
        options = question["options"]
        if not 2 <= len(options) <= 25:
            raise ValueError(f"Question {number} needs 2–25 alternatives plus Neither")
        letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        recommended = question["recommended"]
        if recommended not in list(letters[:len(options)]) or not question["reason"].strip():
            raise ValueError(f"Question {number} needs a recommendation and reason")
        neither = dict(question.get("neither", {}), label="Neither", detail="Describe your choice in the notes.")
        for letter, option in zip(letters, [*options, neither]):
            if option is neither and "image" not in option:
                path = Path(__file__).resolve().parents[1] / "assets/neither.svg"
                option["alt"] = "A pencil over an empty answer card"
            else:
                path = source.parent / option["image"]
            encoded = base64.b64encode(path.read_bytes()).decode("ascii")
            url = f'data:{MIME[path.suffix.lower()]};base64,{encoded}'
            label, detail, alt = (escape(option[key]) for key in ("label", "detail", "alt"))
            width = option.get("width")
            if width is not None and (type(width) is not int or width <= 0):
                raise ValueError("Display width must be a positive number of CSS pixels")
            size = f' style="width:{width}px"' if width else ""
            badge = ""
            if letter == recommended:
                reason = escape(question["reason"])
                badge = f'<small class="recommend"><b>Recommended</b> · {reason}</small>'
            cards.append(f'''<label class="card"><div class="picture"><img src="{url}" alt="{alt}"{size}></div>
                <span><input type="radio" name="q{number}" value="{letter}">
                <strong>{letter} · {label}</strong></span><small class="detail">{detail}</small>{badge}</label>''')
        prompt = escape(question["prompt"])
        sections.append(f'''<fieldset><legend>{number}. {prompt}</legend>
            <div class="cards">{''.join(cards)}</div>
            <label class="note">Your own answer or adjustment
            <textarea rows="2" name="note{number}"></textarea></label></fieldset>''')
    template = (Path(__file__).resolve().parents[1] / "assets/page.html").read_text()
    title = escape(data["title"])
    key = hashlib.sha256(source.read_bytes()).hexdigest()[:20]
    settled = data.get("settled", [])
    summary = ("<section><h2>Already settled</h2><ul>" +
               "".join(f"<li>{escape(item)}</li>" for item in settled) + "</ul></section>") if settled else ""
    template = template.replace("{{settled}}", summary)
    page = template.replace("{{key}}", key).replace("{{title}}", title)
    destination.write_text(page.replace("{{questions}}", "\n".join(sections)), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    render(args.source, args.destination)
