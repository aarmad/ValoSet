package storehistory

import (
	"path/filepath"
	"testing"
	"time"
)

func TestRecord(t *testing.T) {
	path := filepath.Join(t.TempDir(), fileName)
	reset := time.Date(2026, 12, 23, 0, 0, 0, 0, time.UTC)
	a, b := []Offer{{"a", 1775}}, []Offer{{"b", 875}}
	rec := func(now time.Time, daily, night []Offer) {
		t.Helper()
		left := now.UTC().Truncate(24 * time.Hour).Add(24 * time.Hour).Sub(now)
		if err := record(path, now, daily, left, night, 10*24*time.Hour-now.Sub(reset.Add(-24*time.Hour))); err != nil {
			t.Fatal(err)
		}
	}
	rec(reset.Add(-23*time.Hour), a, b)
	rec(reset.Add(-10*time.Second), a, b) // same rotation, late in the day
	rec(reset.Add(10*time.Second), b, b)  // next day, same night market
	rec(reset.Add(time.Hour), nil, nil)   // empty answer is ignored

	h, err := read(path)
	if err != nil {
		t.Fatal(err)
	}
	if len(h.Daily) != 2 || h.Daily[0].Start != "2026-12-23" || h.Daily[1].Start != "2026-12-22" {
		t.Errorf("daily = %+v", h.Daily)
	}
	if len(h.NightMarket) != 1 || h.NightMarket[0].Start != "2026-12-22" {
		t.Errorf("night = %+v", h.NightMarket)
	}
}
