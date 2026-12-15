# EconIB
EconIB is an offline revision hub that runs locally for IB Economics students that stores definitions, diagrams and real-world examples once, links them into Study Kits, and adds Leitner flashcards, personal notes and a grade calculator.

## How to run
1. Install Python 3.
2. In the EconIB folder: pip3 install -r requirements.txt
3. python3 app.py
4. Open http://127.0.0.1:5001 in a browser.

## What is in the folder
- app.py: the Flask server. It connects each URL to a Python function, sends the pages to the browser and handles every add, edit, delete, kit, flashcard, note, library and grade request.
- datastore.py: the storage layer. It reads the built-in content and the user's content and merges them, but only ever writes to user_data.json, through a temporary file so a crash cannot half-write it. Deleting an item also removes everything that linked to it.
- models.py: the classes (such as StudyKit and Flashcard). Each object keeps its own data and methods, such as to_dict() and from_dict() for saving and loading, and validate() for Study Kits.
- leitner.py: the Leitner spaced-repetition algorithm. Again/Hard/Good/Easy move a card between 5 boxes and set its next review date.
- grade_calculator.py: turns SL or HL paper marks into a weighted percentage using the IB weightings, clamps each mark to its maximum, and gives a 1-7 grade using the May 2026 boundaries.
- gen_diagrams.py: draws the 15 built-in IB Economics diagrams as SVG files. This script was written with Claude (Anthropic).
- templates/ and static/: the HTML pages (base.html holds the sidebar), the CSS, app.js (server requests, filters and flashcards) and the diagram images.
- requirements.txt: the only package the app needs (Flask).
- data/dev_data.json: built-in content (read-only)
- data/user_data.json: your own data (created empty if missing)

## Author
Carolina Andrade De Paula, IB Computer Science IA, 2027