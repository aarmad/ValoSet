package presets

import (
	"backend/storage"
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"sync"
	"time"

	"github.com/truearken/valclient/valclient"
)

const (
	backupDirName    = "backups"
	backupTimeLayout = "20060102-150405.000"
	// The newest versions are always kept, plus the last version of each recent
	// day: a burst of small edits can't push out yesterday's good copy.
	keepRecentBackups = 10
	keepDailyBackups  = 14
)

var (
	// ErrInvalidPresets means the data is not a usable list of presets.
	ErrInvalidPresets = errors.New("invalid presets data")
	// ErrBackupNotFound means the requested backup does not exist.
	ErrBackupNotFound = errors.New("backup not found")

	backupNamePattern = regexp.MustCompile(`^presets_(\d{8}-\d{6})-(\d{3})\.json$`)

	// fileMu serializes every read-modify-write of the presets file.
	fileMu sync.Mutex
)

// Backup describes one saved version of the presets file.
type Backup struct {
	ID        string    `json:"id"`
	CreatedAt time.Time `json:"createdAt"`
	Names     []string  `json:"names"`
}

// ListBackups returns the saved versions, newest first.
func ListBackups(val *valclient.ValClient) ([]Backup, error) {
	path, err := getPath(val)
	if err != nil {
		return nil, err
	}
	fileMu.Lock()
	defer fileMu.Unlock()
	return listBackups(path)
}

// RestoreBackup makes a saved version current again. The version it replaces is
// itself backed up first, so a restore can always be undone.
func RestoreBackup(val *valclient.ValClient, id string) error {
	path, err := getPath(val)
	if err != nil {
		return err
	}
	fileMu.Lock()
	defer fileMu.Unlock()
	return restoreBackup(path, id, time.Now())
}

func restoreBackup(path, id string, now time.Time) error {
	// The pattern also guarantees the id can't escape the backup folder.
	if !backupNamePattern.MatchString(id) {
		return ErrBackupNotFound
	}
	data, err := os.ReadFile(filepath.Join(filepath.Dir(path), backupDirName, id))
	if errors.Is(err, os.ErrNotExist) {
		return ErrBackupNotFound
	}
	if err != nil {
		return err
	}
	return save(path, data, now)
}

// save validates data, backs up the current version, then replaces the file.
func save(path string, data []byte, now time.Time) error {
	if _, err := parse(data); err != nil {
		return err
	}

	current, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	if err == nil {
		if bytes.Equal(current, data) {
			return nil
		}
		if err := backup(path, current, now); err != nil {
			return fmt.Errorf("presets not saved, backup failed: %w", err)
		}
	}

	return storage.WriteAtomic(path, data)
}

func parse(data []byte) ([]*PresetV1, error) {
	var list []*PresetV1
	if err := json.Unmarshal(data, &list); err != nil {
		return nil, fmt.Errorf("%w: %v", ErrInvalidPresets, err)
	}
	if list == nil {
		return nil, fmt.Errorf("%w: not a list", ErrInvalidPresets)
	}
	for _, p := range list {
		if p == nil || p.Uuid == "" {
			return nil, fmt.Errorf("%w: preset without uuid", ErrInvalidPresets)
		}
	}
	return list, nil
}

func backup(path string, data []byte, now time.Time) error {
	// Nothing worth keeping in an empty or unreadable file.
	if list, err := parse(data); err != nil || len(list) == 0 {
		return nil
	}

	dir := filepath.Join(filepath.Dir(path), backupDirName)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}
	stamp := now.Format(backupTimeLayout)
	name := "presets_" + stamp[:15] + "-" + stamp[16:] + ".json"
	if err := storage.WriteAtomic(filepath.Join(dir, name), data); err != nil {
		return err
	}
	return prune(path)
}

func prune(path string) error {
	backups, err := listBackups(path)
	if err != nil {
		return err
	}
	days := map[string]bool{}
	for i, b := range backups {
		day := b.CreatedAt.Format(time.DateOnly)
		lastOfDay := !days[day]
		days[day] = true
		if i < keepRecentBackups || (lastOfDay && len(days) <= keepDailyBackups) {
			continue
		}
		if err := os.Remove(filepath.Join(filepath.Dir(path), backupDirName, b.ID)); err != nil {
			return err
		}
	}
	return nil
}

func listBackups(path string) ([]Backup, error) {
	dir := filepath.Join(filepath.Dir(path), backupDirName)
	entries, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return []Backup{}, nil
	}
	if err != nil {
		return nil, err
	}

	backups := make([]Backup, 0, len(entries))
	for _, e := range entries {
		m := backupNamePattern.FindStringSubmatch(e.Name())
		if m == nil {
			continue
		}
		created, err := time.ParseInLocation(backupTimeLayout, m[1]+"."+m[2], time.Local)
		if err != nil {
			continue
		}
		data, err := os.ReadFile(filepath.Join(dir, e.Name()))
		if err != nil {
			return nil, err
		}
		list, err := parse(data)
		if err != nil {
			continue
		}
		names := make([]string, 0, len(list))
		for _, p := range list {
			names = append(names, p.Name)
		}
		backups = append(backups, Backup{ID: e.Name(), CreatedAt: created, Names: names})
	}
	sort.Slice(backups, func(i, j int) bool { return backups[i].ID > backups[j].ID })
	return backups, nil
}
