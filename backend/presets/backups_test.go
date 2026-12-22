package presets

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func list(name string) []byte {
	return []byte(fmt.Sprintf(`[{"uuid":"u","name":%q,"loadout":{"w":{"skinId":"s","randomFavorite":true}}}]`, name))
}

func mustSave(t *testing.T, path string, data []byte, now time.Time) {
	t.Helper()
	if err := save(path, data, now); err != nil {
		t.Fatal(err)
	}
}

func content(t *testing.T, path string) string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

func TestSaveRejectsInvalidDataAndKeepsFile(t *testing.T) {
	path := filepath.Join(t.TempDir(), PRESETS_FILE_NAME)
	mustSave(t, path, list("good"), time.Now())
	for _, bad := range []string{"", "null", "{}", `[{"name":"x"}]`, "[null]", `[{"uuid":"u"`} {
		if err := save(path, []byte(bad), time.Now()); !errors.Is(err, ErrInvalidPresets) {
			t.Errorf("%q: got %v", bad, err)
		}
	}
	if got := content(t, path); got != string(list("good")) {
		t.Errorf("file changed: %s", got)
	}
}

func TestRestoreIsExactAndUndoable(t *testing.T) {
	path := filepath.Join(t.TempDir(), PRESETS_FILE_NAME)
	now := time.Date(2026, 12, 22, 10, 0, 0, 0, time.Local)
	mustSave(t, path, list("a"), now)
	mustSave(t, path, []byte("[]"), now.Add(time.Second)) // everything wiped

	backups, err := listBackups(path)
	if err != nil || len(backups) != 1 || backups[0].Names[0] != "a" {
		t.Fatalf("backups = %+v, err = %v", backups, err)
	}
	mustSave(t, path, list("b"), now.Add(2*time.Second))
	if err := restoreBackup(path, backups[0].ID, now.Add(3*time.Second)); err != nil {
		t.Fatal(err)
	}
	if got := content(t, path); got != string(list("a")) {
		t.Errorf("restored %s", got)
	}
	backups, _ = listBackups(path)
	if backups[0].Names[0] != "b" {
		t.Errorf("replaced version not backed up: %+v", backups)
	}
}

func TestRestoreRefusesPathsOutsideBackups(t *testing.T) {
	path := filepath.Join(t.TempDir(), PRESETS_FILE_NAME)
	for _, id := range []string{`..\presets_v1.json`, "../presets_v1.json", "", "presets_20261222-100000-000.json"} {
		if err := restoreBackup(path, id, time.Now()); !errors.Is(err, ErrBackupNotFound) {
			t.Errorf("%q: got %v", id, err)
		}
	}
}

func TestPruneKeepsRecentAndDaily(t *testing.T) {
	path := filepath.Join(t.TempDir(), PRESETS_FILE_NAME)
	start := time.Date(2026, 12, 1, 9, 0, 0, 0, time.Local)
	for d := range 3 {
		mustSave(t, path, list(fmt.Sprintf("day%d", d)), start.AddDate(0, 0, d))
	}
	for i := range 30 { // a burst of edits on the last day
		mustSave(t, path, list(fmt.Sprintf("burst%d", i)), start.AddDate(0, 0, 3).Add(time.Duration(i)*time.Second))
	}
	backups, err := listBackups(path)
	if err != nil {
		t.Fatal(err)
	}
	// 10 from the burst, plus the last version saved on days 1 and 2.
	if len(backups) != 12 || backups[0].Names[0] != "burst28" || backups[11].Names[0] != "day0" {
		t.Errorf("got %d: %+v", len(backups), backups)
	}
}
