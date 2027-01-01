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

## Application rollback drill

Use verified offline copies and trusted [release inventories](RELEASE.md#release-inventories) for two distinct versions of the same scope. Run from the 15.0 source checkout.

~~~sh
node quality/release.mjs rehearse ../previous ../previous.json ../candidate ../candidate.json
~~~

The tool validates both inputs before staging any files. It copies only listed files to a fresh temporary directory, verifies the previous version, installs and verifies the candidate there, then restores and verifies the previous bytes. The result lists the sequence and changed names. The temporary directory is removed on exit. Never use a manifest of unknown origin as a trusted reference.

This checks application files only. It never runs the staged code, restarts services or restores databases. Test database recovery separately. A live rollback requires idle maintenance, a verified backup and a fresh check of the panel, queue, cameras and telemetry.
