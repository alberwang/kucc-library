import json
from pathlib import Path

import openpyxl


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "KUCC LIB.xlsx"
OUTPUT = ROOT / "books-data.js"


def clean(value):
    if value is None:
        return ""
    return str(value).strip()


def main():
    workbook = openpyxl.load_workbook(SOURCE, data_only=True)
    sheet = workbook["Sheet1"]
    rows = list(sheet.iter_rows(values_only=True))
    headers = [clean(cell) for cell in rows[0]]

    books = []
    issues = []

    for excel_row, values in enumerate(rows[1:], start=2):
        if not any(clean(value) for value in values):
            continue

        record = dict(zip(headers, values))
        title = clean(record.get("书名"))
        volume = clean(record.get("卷"))
        author = clean(record.get("作者"))
        publisher = clean(record.get("出版社"))
        raw_count = clean(record.get("保有数"))
        location = clean(record.get("位置"))

        if raw_count and not raw_count.isdigit() and not location:
            location = raw_count
            raw_count = ""
            issues.append({"row": excel_row, "fix": "moved_count_to_location", "location": location})

        copies = int(raw_count) if raw_count.isdigit() else 1
        if not raw_count:
            issues.append({"row": excel_row, "fix": "default_count_to_1"})

        books.append(
            {
                "id": f"KUCC-{len(books) + 1:04d}",
                "title": title,
                "volume": volume,
                "author": author,
                "publisher": publisher,
                "copies": copies,
                "location": location,
                "status": "available",
                "borrower": "",
                "borrowedAt": "",
                "dueAt": "",
                "notes": "",
                "sourceRow": excel_row,
            }
        )

    payload = {
        "source": SOURCE.name,
        "generatedAt": "2026-05-31",
        "books": books,
        "importIssues": issues,
    }

    OUTPUT.write_text(
        "window.KUCC_LIBRARY_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    print(json.dumps({"books": len(books), "issues": len(issues), "output": str(OUTPUT)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
