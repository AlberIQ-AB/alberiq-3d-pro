# AlberiQ 3D Pro · Recovery drill

On Linux run `python3 -I -B c5-recovery-test.py` from the source directory. The test creates temporary WAL data, rotates snapshots, restores a copy and checks that corrupted data is rejected.

For an installation, configure the [backup timer](INSTALL.md#roll-assignments-and-database-backups). Keep a second protected copy including configuration, jobs and media separately. Treat backups as sensitive.

1. Stop all writers including MCP, watcher, meter and panel. Save the original journal with sidecars and retain the current software and configuration.
2. Work in an isolated offline directory. Use a new destination and a copy of the snapshot. From the project root run

```sh
python3 -I -B -c "import runpy,pathlib,sys; p=pathlib.Path; target=p(sys.argv[2]); assert not target.exists(); print(runpy.run_path('c5-backup.py')['restore_test'](p(sys.argv[1]).resolve(),target))" snapshot.db recovered.db
```

3. Compare history and inventory with known records. Check outstanding jobs against the actual device. Do not replay actions. Use a new journal directory without stale WAL files and restore permissions for the service user.
4. Restart with control disabled. Verify telemetry, subscriptions and totals before resuming monitoring. If checks fail, stop writers again and roll back the entire preserved set.
