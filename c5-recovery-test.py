"""Only disposable fixtures. Does not read the installation or run services."""
from pathlib import Path
import tempfile, sqlite3, json, runpy, os, time
from contextlib import closing
tools=runpy.run_path(str(Path(__file__).with_name('c5-backup.py')))
with tempfile.TemporaryDirectory() as td:
    root=Path(td)
    db=root/'panel.db'
    snapshots=root/'backups'
    with closing(sqlite3.connect(db)) as conn:
        conn.execute('PRAGMA journal_mode=WAL')
        conn.execute('CREATE TABLE items(k TEXT PRIMARY KEY, v TEXT NOT NULL)')
        for i in range(3):
            conn.execute('INSERT OR REPLACE INTO items VALUES (?,?)',('history',json.dumps([{'value':i}])))
            conn.commit()
            tools['snapshot'](db,snapshots,keep=2)
            time.sleep(.02)
    files=sorted(snapshots.glob('*.sqlite'))
    assert len(files)==2
    assert tools['restore_test'](files[-1],root/'fresh.db')==1
    with closing(sqlite3.connect(root/'fresh.db')) as restored:
        assert json.loads(restored.execute('SELECT v FROM items').fetchone()[0])==[{'value':2}]
    corrupt=root/'bad.db'
    corrupt.write_bytes(b'broken backup data')
    try:tools['restore_test'](corrupt,root/'rejected.db')
    except sqlite3.DatabaseError:pass
    else:raise AssertionError('Corrupt snapshot accepted')
    print('OK: online WAL snapshot, rotation, isolated recovery and corrupt copy rejection')
