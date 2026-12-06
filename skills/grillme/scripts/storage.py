"""Grillme's SQLite archive. Run with 'latest', 'list', or 'show ID' to read it."""
import argparse
import hashlib
import json
import os
import re
import sqlite3
import sys
from pathlib import Path


def database_path():
    if "GRILLME_DB" in os.environ:
        return Path(os.environ["GRILLME_DB"]).expanduser().resolve()
    if sys.platform == "darwin":
        data = Path.home() / "Library/Application Support"
    else:
        data = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share"))
    return data / "grillme/answers.sqlite3"


def connect():
    path = database_path()
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.close(os.open(path, os.O_CREAT | os.O_WRONLY, 0o600))
    db = sqlite3.connect(path, timeout=15)
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript("""
        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY, source TEXT NOT NULL, title TEXT NOT NULL,
            saved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            request_id TEXT, brief TEXT NOT NULL, UNIQUE(source, request_id)
        );
        CREATE TABLE IF NOT EXISTS draft_revisions (
            submission_id INTEGER PRIMARY KEY REFERENCES submissions(id),
            revision INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS selected_details (
            submission_id INTEGER NOT NULL REFERENCES submissions(id),
            position INTEGER NOT NULL, detail TEXT NOT NULL, PRIMARY KEY(submission_id, position)
        );
        CREATE TABLE IF NOT EXISTS answers (
            submission_id INTEGER NOT NULL REFERENCES submissions(id),
            position INTEGER NOT NULL, question TEXT NOT NULL, options_json TEXT NOT NULL,
            selected TEXT, note TEXT NOT NULL, PRIMARY KEY(submission_id, position)
        );
    """)
    return db


def unpack(data):
    if not isinstance(data, dict) or not isinstance(data.get("brief"), str) or not data["brief"].strip():
        raise ValueError("Missing decision brief")
    brief = data["brief"]
    if "questions" not in data:  # Older generated pages posted only the readable brief.
        lines = brief.splitlines()
        rows = []
        for line in lines[1:]:
            prompt, sep, answer = line.partition(" — ")
            if not sep:
                continue
            prompt = re.sub(r"^\d+\. ", "", prompt)
            match = re.fullmatch(r"([A-D]) · (.*?)(?: / (.*))?", answer)
            if match:
                selected, label, note = match.groups()
                rows.append((prompt, {selected: label}, selected, note or ""))
            else:
                rows.append((prompt, {}, None, "" if answer == "Open" else answer))
        return lines[0], None, brief, rows
    title, key, questions = (data.get(k) for k in ("title", "requestId", "questions"))
    if not all(isinstance(s, str) and s.strip() for s in (title, key)) or not isinstance(questions, list) or not questions:
        raise ValueError("Invalid questionnaire")
    rows = []
    for q in questions:
        if not isinstance(q, dict):
            raise ValueError("Invalid question")
        prompt, options, selected, note = (q.get(k) for k in ("prompt", "options", "selected", "note"))
        if (not isinstance(q.get("selectedDetail", ""), str) or not isinstance(prompt, str) or not prompt.strip() or not isinstance(note, str)
                or not isinstance(options, dict) or not 2 <= len(options) <= 26
                or any(not re.fullmatch("[A-Z]", k) or not isinstance(v, str) for k, v in options.items())
                or selected is not None and (not isinstance(selected, str) or selected not in options)):
            raise ValueError("Invalid answer")
        rows.append((prompt, options, selected, note))
    return title, key, brief, rows


def save(source, data):
    title, key, brief, rows = unpack(data)
    revision = data.get("draftRevision")
    if revision is not None:
        if type(revision) is not int or not 0 < revision <= 2**53 - 1 or not key:
            raise ValueError("Invalid draft revision")
        key = "draft:" + key
    elif key and key.startswith("draft:"):
        raise ValueError("Reserved request ID")
    db = connect()
    try:
        with db:
            cursor = db.execute("""INSERT INTO submissions(source,title,request_id,brief)
                VALUES (?,?,?,?) ON CONFLICT(source,request_id) DO NOTHING""", (source, title, key, brief))
            submission_id = cursor.lastrowid
            if not cursor.rowcount:
                if revision is None:
                    return
                submission_id, previous = db.execute("""
                    SELECT s.id, d.revision FROM submissions s JOIN draft_revisions d
                    ON s.id=d.submission_id WHERE s.source=? AND s.request_id=?
                """, (source, key)).fetchone()
                if previous >= revision:
                    return
                db.execute("""UPDATE submissions SET title=?, brief=?,
                    saved_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?""",
                    (title, brief, submission_id))
                db.execute("DELETE FROM answers WHERE submission_id=?", (submission_id,))
            if revision is not None:
                db.execute("INSERT OR REPLACE INTO draft_revisions VALUES (?,?)", (submission_id, revision))
            db.executemany("INSERT INTO answers VALUES (?,?,?,?,?,?)", [
                (submission_id, i, prompt, json.dumps(options, ensure_ascii=False), pick, note)
                for i, (prompt, options, pick, note) in enumerate(rows, 1)])
            db.execute("DELETE FROM selected_details WHERE submission_id=?", (submission_id,))
            db.executemany("INSERT INTO selected_details VALUES (?,?,?)", [
                (submission_id, i, q["selectedDetail"]) for i, q in enumerate(data.get("questions", []), 1)
                if q.get("selectedDetail") and q.get("selected")])
    finally:
        db.close()


def record(db, submission_id, destination):
    # A single read transaction captures a consistent draft even during autosave.
    db.execute("BEGIN")
    submission = db.execute("SELECT title,brief FROM submissions WHERE id=?", (submission_id,)).fetchone()
    if submission is None:
        raise ValueError("No matching submission")
    title, brief = submission
    details = {}
    if db.execute("SELECT 1 FROM sqlite_master WHERE name='selected_details'").fetchone():
        details = dict(db.execute("SELECT position,detail FROM selected_details WHERE submission_id=?", (submission_id,)))
    blocks = []
    for pos, prompt, options, selected, note in db.execute(
        "SELECT position,question,options_json,selected,note FROM answers WHERE submission_id=? ORDER BY position",
        (submission_id,),
    ):
        choice = f"{selected} · {json.loads(options)[selected]}" if selected else "Open"
        lines = [f"{pos}. {prompt}", choice]
        if pos in details:
            lines.append(details[pos])
        if note:
            lines.extend(["Notes", note])
        blocks.append("\n".join(lines))
    transcript = "\n\n".join(blocks) if blocks else brief
    digest = hashlib.sha256((title + "\n" + transcript).encode()).hexdigest()
    marker = f"<!-- grillme submission {submission_id} {digest} -->"
    fence = "`" * max(3, 1 + max((len(run) for run in re.findall(r"`+", transcript)), default=0))
    with destination.open("a+", encoding="utf-8") as task:
        task.seek(0)
        existing = task.read()
        if marker not in existing.splitlines():
            task.write(("\n\n" if existing else "") + f"{marker}\n## {title}\n\n{fence}text\n{transcript}\n{fence}\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["init", "save", "list", "latest", "show", "record"])
    parser.add_argument("argument", nargs="?")
    parser.add_argument("task_file", nargs="?", type=Path)
    args = parser.parse_args()
    if args.command == "record" and (not args.argument or not args.task_file):
        parser.error("record requires a submission ID and task file")
    if args.command == "save":
        try:
            save(args.argument, json.load(sys.stdin))
        except ValueError as error:
            sys.exit(2)
    elif args.command == "init":
        connect().close()
        print(database_path())
    else:
        path = database_path()
        if not path.exists():
            sys.exit("No saved submissions.")
        db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
        if args.command == "record":
            record(db, args.argument, args.task_file)
        elif args.command == "list":
            for row in db.execute("SELECT id,saved_at,title,source FROM submissions ORDER BY saved_at DESC, id DESC"):
                print(*row, sep=" | ")
        else:
            row = (db.execute("SELECT brief FROM submissions ORDER BY saved_at DESC, id DESC LIMIT 1")
                   if args.command == "latest" else db.execute("SELECT brief FROM submissions WHERE id=?", (args.argument,))).fetchone()
            print(row[0] if row else "No matching submission.")
        db.close()
