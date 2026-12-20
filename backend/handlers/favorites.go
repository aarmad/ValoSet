package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
)

var errMissingItemID = errors.New("missing ItemID")

// Valorant's per-player favorites. For weapon skins the favorited ItemID is the
// skin's chroma UUID; Valorant's native "Random Favorite Skin" randomizes among
// all favorited chromas for a weapon.
const favoritesURL = "https://pd.{shard}.a.pvp.net/favorites/v1/players/{puuid}/favorites"

type favoritedContent struct {
	FavoritedContent map[string]struct {
		FavoriteID string
		ItemID     string
	}
}

type FavoritesResponse struct {
	// ItemIds are the favorited content UUIDs (chroma UUIDs for weapon skins,
	// but also buddies / cards / etc. — the frontend filters to skins it knows).
	ItemIds []string
}

type favoriteRequest struct {
	ItemID string
}

// fixClientVersion works around a valclient bug that emits a malformed
// X-Riot-ClientVersion ("…-shipping-shipping-…"). The favorites write API
// strictly validates the version and otherwise returns FAVORITE_CONTENT_NOT_FOUND
// ("no content for version").
func (h *Handler) fixClientVersion() {
	cv := h.Val.Header.Get("X-Riot-ClientVersion")
	if fixed := strings.Replace(cv, "shipping-shipping", "shipping", 1); fixed != cv {
		h.Val.Header.Set("X-Riot-ClientVersion", fixed)
	}
}

func (h *Handler) GetFavorites(w http.ResponseWriter, r *http.Request) {
	var resp favoritedContent
	if err := h.Val.RunRequest("GET", h.Val.BuildUrl(favoritesURL), nil, &resp); err != nil {
		h.returnError(w, err)
		return
	}

	ids := make([]string, 0, len(resp.FavoritedContent))
	for id := range resp.FavoritedContent {
		ids = append(ids, id)
	}
	h.returnAny(w, &FavoritesResponse{ItemIds: ids})
}

func (h *Handler) PostFavorite(w http.ResponseWriter, r *http.Request) {
	var req favoriteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.returnError(w, err)
		return
	}
	if req.ItemID == "" {
		h.returnError(w, errMissingItemID)
		return
	}

	h.fixClientVersion()

	var out json.RawMessage
	if err := h.Val.RunRequest("POST", h.Val.BuildUrl(favoritesURL), map[string]string{"ItemID": req.ItemID}, &out); err != nil {
		h.returnError(w, err)
		return
	}
	h.returnAny(w, nil)
}

func (h *Handler) DeleteFavorite(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("itemId")
	if id == "" {
		h.returnError(w, errMissingItemID)
		return
	}

	var out json.RawMessage
	if err := h.Val.RunRequest("DELETE", h.Val.BuildUrl(favoritesURL+"/"+id), nil, &out); err != nil {
		h.returnError(w, err)
		return
	}
	h.returnAny(w, nil)
}
