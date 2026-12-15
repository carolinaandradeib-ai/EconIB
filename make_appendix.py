"""make_appendix.py: prints all my source code with line numbers into appendix.html,
so the "See Appendix: FILE, lines X-Y" references in my documentation can be checked.
AI help (Claude): this script was written by Claude; I ran it to make my code appendix."""
import html
import os

files = ["app.py", "datastore.py", "models.py", "leitner.py", "grade_calculator.py",
         "gen_diagrams.py", "make_appendix.py", "static/js/app.js", "static/css/style.css"]
files += sorted(os.path.join("templates", f) for f in os.listdir("templates")
                if f.endswith(".html"))

parts = ["<html><head><meta charset='utf-8'><title>EconIB code appendix</title><style>"
         "body{font-family:Menlo,Consolas,monospace;font-size:8.5pt}"
         "h2{font-family:Arial,sans-serif;font-size:12pt;page-break-before:always}"
         "h1{font-family:Arial,sans-serif}h1+h2{page-break-before:avoid}"
         "pre{white-space:pre-wrap;margin:0}.n{color:#888;user-select:none}"
         "</style></head><body><h1>Appendix: EconIB source code</h1>"]
for name in files:
    with open(name, encoding="utf-8") as f:
        lines = f.read().split("\n")
    parts.append(f"<h2>{html.escape(name)}</h2><pre>")
    for i, line in enumerate(lines, 1):
        parts.append(f"<span class='n'>{i:>4}</span>  {html.escape(line)}\n")
    parts.append("</pre>")
parts.append("</body></html>")

with open("appendix.html", "w", encoding="utf-8") as f:
    f.write("".join(parts))
print("appendix.html written")
