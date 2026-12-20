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
	"strings"

	"github.com/truearken/valclient/valclient"
)

func main() {
	c, err := valclient.NewClient()
	if err != nil {
		fmt.Fprintln(os.Stderr, "NewClient error (is VALORANT running?):", err)
		os.Exit(1)
	}

	if len(os.Args) >= 2 && os.Args[1] == "version" {
		fmt.Println("valclient X-Riot-ClientVersion:", c.Header.Get("X-Riot-ClientVersion"))
		fmt.Println("valclient X-Riot-ClientPlatform set:", c.Header.Get("X-Riot-ClientPlatform") != "")
		return
	}

	favBase := "https://pd.{shard}.a.pvp.net/favorites/v1/players/{puuid}/favorites"

	// Subcommands to confirm the favorites write API: `add <chromaId>` / `del <chromaId>`.
	if len(os.Args) >= 3 {
		cmd, id := os.Args[1], os.Args[2]
		switch cmd {
		case "add":
			// Fix valclient's malformed client version ("shipping-shipping") which
			// otherwise makes the favorites POST fail with "no content for version".
			cv := c.Header.Get("X-Riot-ClientVersion")
			c.Header.Set("X-Riot-ClientVersion", strings.Replace(cv, "shipping-shipping", "shipping", 1))
			var out json.RawMessage
			if err := c.RunRequest("POST", c.BuildUrl(favBase), map[string]string{"ItemID": id}, &out); err != nil {
				fmt.Fprintln(os.Stderr, "add error:", err)
				os.Exit(1)
			}
			fmt.Println("ADD OK:", string(out))
			return
		case "del":
			var out json.RawMessage
			if err := c.RunRequest("DELETE", c.BuildUrl(favBase+"/"+id), nil, &out); err != nil {
				fmt.Fprintln(os.Stderr, "del error:", err)
				os.Exit(1)
			}
			fmt.Println("DEL OK:", string(out))
			return
		}
	}

	dump(c, "LOADOUT", "https://pd.{shard}.a.pvp.net/personalization/v3/players/{puuid}/playerloadout")
	dump(c, "FAVORITES", favBase)
}

func dump(c *valclient.ValClient, label, template string) {
	url := c.BuildUrl(template)
	var raw json.RawMessage
	if err := c.RunRequest("GET", url, nil, &raw); err != nil {
		fmt.Fprintf(os.Stderr, "%s request error: %v\n", label, err)
		return
	}
	fmt.Printf("===== %s =====\n", label)
	var pretty any
	if err := json.Unmarshal(raw, &pretty); err != nil {
		os.Stdout.Write(raw)
		fmt.Println()
		return
	}
	b, _ := json.MarshalIndent(pretty, "", "  ")
	os.Stdout.Write(b)
	fmt.Println()
}
