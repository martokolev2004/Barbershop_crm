#!/usr/bin/env python3
"""Builds dist/testvane-batch.zip with the catalog, izbor.php and every approved template
(index.html + thumb.jpg), at the paths they get under public_html."""
import json, pathlib, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
codes = json.loads((root / '_kit' / 'approved.json').read_text())
out = root / 'dist'; out.mkdir(exist_ok=True)
z = out / 'testvane-batch.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    f.write(root / 'index.html', 'index.html')
    f.write(root / 'izbor.php', 'izbor.php')
    for c in codes:
        d = root / 'barber' / c.lower()
        for fp in sorted(d.rglob('*')):
            if fp.is_file() and fp.name != 'meta.json' and not fp.name.startswith('.'):
                f.write(fp, f'barber/{c.lower()}/{fp.relative_to(d).as_posix()}')
print(z, z.stat().st_size, 'bytes,', len(codes), 'templates:', ', '.join(codes))
for i in zipfile.ZipFile(z).infolist(): print(' ', i.filename, i.file_size)
