"""Exercise the publisher without changing any served file or running Blender."""
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from unittest.mock import patch

from viewer import refresh


class Publication(unittest.TestCase):
    def setUp(self):
        tree = tempfile.TemporaryDirectory()
        self.addCleanup(tree.cleanup)
        self.root = Path(tree.name)
        self.stage = self.root / 'stage'
        self.names = ('viewer/model.glb', 'viewer/fallback.js', 'viewer/index.html')
        for folder in (self.root, self.stage):
            (folder / 'viewer').mkdir(parents=True)
        for name in self.names:
            (self.root / name).write_text('current')
            (self.stage / name).write_text('next')

    def check_all(self, text):
        self.assertEqual([(self.root / name).read_text() for name in self.names], [text] * 3)

    def test_existing_readers_finish_on_previous_version(self):
        with (self.root / self.names[0]).open() as reader:
            refresh.publish(self.stage, self.root, self.names)
            self.assertEqual(reader.read(), 'current')
        self.check_all('next')
        with patch.object(os, 'replace') as replace:
            refresh.publish(self.stage, self.root, self.names)
            replace.assert_not_called()

    def test_missing_output_does_not_replace_any_artifact(self):
        (self.stage / self.names[-1]).unlink()
        with self.assertRaises(FileNotFoundError):
            refresh.publish(self.stage, self.root, self.names)
        self.check_all('current')

    def test_error_during_commit_restores_last_good_release(self):
        replace = os.replace

        def fail_page(src, dst):
            if dst.name == 'index.html':
                raise OSError('cannot install page')
            replace(src, dst)

        with patch.object(os, 'replace', fail_page), self.assertRaises(OSError):
            refresh.publish(self.stage, self.root, self.names)
        self.check_all('current')

    def test_snapshot_is_independent_and_removes_obsolete_sources_only(self):
        source = self.root / 'ship.json'
        source.write_text('revision one')
        refresh.snapshot(self.root, self.stage, refresh.inputs(self.root))
        source.write_text('revision two')
        self.assertEqual((self.stage / 'ship.json').read_text(), 'revision one')
        self.assertEqual(refresh.changed(refresh.inputs(self.root), refresh.inputs(self.stage)), ['ship.json'])
        source.unlink()
        refresh.snapshot(self.root, self.stage, refresh.inputs(self.root))
        self.assertFalse((self.stage / 'ship.json').exists())
        self.assertTrue((self.stage / self.names[0]).exists())

    def test_live_edits_wait_for_next_release_and_ui_only_edits_reuse_mesh(self):
        ship = self.root / 'ship.json'
        ship.write_text('one')
        model = 'viewer/payload/Intrepid.glb'
        page = 'viewer/index.html'
        for folder in (self.root, self.stage):
            (folder / 'viewer/payload').mkdir()

        def export():
            (self.stage / model).write_text((self.stage / 'ship.json').read_text())

        def bundle():
            (self.stage / page).write_text((self.stage / model).read_text())
            ship.write_text('two')

        with patch.multiple(refresh, ROOT=self.root, STAGE=self.stage, MESH=(model,),
                            OUTPUTS=(model, page)), \
                patch.object(refresh, 'build_mesh', side_effect=export) as build, \
                patch.object(refresh, 'bundle_and_verify', side_effect=bundle) as verify:
            log = StringIO()
            with redirect_stdout(log):
                refresh.refresh(False)
            self.assertIn('pending for the next refresh: ship.json', log.getvalue())
            self.assertEqual(refresh.stale(), ['ship.json'])
            self.assertEqual((self.root / page).read_text(), 'one')
            self.assertEqual((self.root / model).read_text(), 'one')
            refresh.refresh(True)
            self.assertEqual((self.root / page).read_text(), 'one')
            refresh.refresh(False)
            self.assertEqual((self.root / model).read_text(), 'two')
            self.assertEqual(refresh.stale(), [])
            self.assertEqual(build.call_count, 2)
            (self.root / 'viewer/presets.js').write_text('new camera')
            refresh.refresh(False)
            refresh.refresh(False)
            self.assertEqual(verify.call_count, 4)
            self.assertEqual(build.call_count, 2)
            (self.root / page).write_text('outdated bundle')
            self.assertEqual(refresh.stale(), [page])
            refresh.refresh(False)
            self.assertEqual(refresh.stale(), [])
            self.assertEqual(build.call_count, 2)

    def test_bad_copy_is_detected_and_restores_the_previous_files(self):
        def corrupt(_src, dest):
            dest.write_text('truncated')

        with patch.object(refresh.shutil, 'copyfile', corrupt), self.assertRaises(RuntimeError):
            refresh.publish(self.stage, self.root, self.names)
        self.check_all('current')


if __name__ == '__main__':
    unittest.main()
