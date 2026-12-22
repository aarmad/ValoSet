// Package storehistory remembers which skins each store rotation offered.
package storehistory

import (
	"backend/storage"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"sync"
	"time"
)

const fileName = "history_v1.json"

// Offer is one skin seen in the store. Price is what the player would have paid.
type Offer struct {
	SkinLevelID string `json:"skinLevelId"`
	Price       int    `json:"price"`
}

// Rotation is one daily store, or one night market.
type Rotation struct {
	// Start is the UTC day a daily store opened, or the UTC day a night market
	// was first seen.
	Start string `json:"start"`
	// End is the UTC day the rotation closes; it identifies the rotation.
	End    string  `json:"end"`
	Offers []Offer `json:"offers"`
}

// History lists past rotations, newest first.
type History struct {
	Daily       []Rotation `json:"daily"`
	NightMarket []Rotation `json:"nightMarket"`
}

var mu sync.Mutex

// Get returns the history of one player.
func Get(playerUuid string) (*History, error) {
	path, err := getPath(playerUuid)
	if err != nil {
		return nil, err
	}
	mu.Lock()
	defer mu.Unlock()
	return read(path)
}

// Record adds the current store to the player's history. Recording the same
// rotation again changes nothing.
func Record(playerUuid string, now time.Time, daily []Offer, dailyLeft time.Duration, night []Offer, nightLeft time.Duration) error {
	path, err := getPath(playerUuid)
	if err != nil {
		return err
	}
	mu.Lock()
	defer mu.Unlock()
	return record(path, now, daily, dailyLeft, night, nightLeft)
}

func record(path string, now time.Time, daily []Offer, dailyLeft time.Duration, night []Offer, nightLeft time.Duration) error {
	h, err := read(path)
	if err != nil {
		return err
	}

	changed := false
	if len(daily) > 0 && dailyLeft > 0 {
		// Rounding absorbs the few seconds of drift between two fetches.
		end := now.Add(dailyLeft).UTC().Round(time.Hour)
		if add(&h.Daily, day(end.Add(-24*time.Hour)), day(end), daily) {
			changed = true
		}
	}
	if len(night) > 0 && nightLeft > 0 {
		end := now.Add(nightLeft).UTC().Round(time.Hour)
		if add(&h.NightMarket, day(now.UTC()), day(end), night) {
			changed = true
		}
	}
	if !changed {
		return nil
	}

	data, err := json.Marshal(h)
	if err != nil {
		return err
	}
	return storage.WriteAtomic(path, data)
}

func day(t time.Time) string { return t.Format(time.DateOnly) }

// add inserts or refreshes a rotation and reports whether anything changed.
func add(list *[]Rotation, start, end string, offers []Offer) bool {
	for i, r := range *list {
		if r.End != end {
			continue
		}
		if slices.Equal(r.Offers, offers) {
			return false
		}
		(*list)[i].Offers = offers
		return true
	}
	*list = append(*list, Rotation{Start: start, End: end, Offers: offers})
	sort.Slice(*list, func(i, j int) bool { return (*list)[i].End > (*list)[j].End })
	return true
}

func read(path string) (*History, error) {
	h := &History{Daily: []Rotation{}, NightMarket: []Rotation{}}
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return h, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(data, h); err != nil {
		return nil, err
	}
	return h, nil
}

func getPath(playerUuid string) (string, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(configDir, "valovault", "store", playerUuid)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return "", err
	}
	return filepath.Join(dir, fileName), nil
}
