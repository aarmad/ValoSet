// Debug probe: dumps the player's FULL raw loadout JSON from pvp.net, including
// any fields the typed client drops. Used to check how Valorant's native
// "Random Favorite Skin" is represented. Requires VALORANT to be running.
//
//	cd backend && go run ./cmd/rawloadout
package main

import (
	"encoding/json"
	"fmt"
	"os"

	"github.com/truearken/valclient/valclient"
)

func main() {
	c, err := valclient.NewClient()
	if err != nil {
		fmt.Fprintln(os.Stderr, "NewClient error (is VALORANT running?):", err)
		os.Exit(1)
	}

	url := c.BuildUrl("https://pd.{shard}.a.pvp.net/personalization/v3/players/{puuid}/playerloadout")

	var raw json.RawMessage
	if err := c.RunRequest("GET", url, nil, &raw); err != nil {
		fmt.Fprintln(os.Stderr, "request error:", err)
		os.Exit(1)
	}

	var pretty any
	if err := json.Unmarshal(raw, &pretty); err != nil {
		// Not JSON? print as-is.
		os.Stdout.Write(raw)
		return
	}
	b, _ := json.MarshalIndent(pretty, "", "  ")
	os.Stdout.Write(b)
	fmt.Println()
}
