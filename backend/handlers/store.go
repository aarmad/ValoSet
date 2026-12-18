package handlers

import "net/http"

// Currency ids (used to read prices out of the Cost maps and the wallet balances).
const (
	vpCurrencyID        = "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741"
	radianiteCurrencyID = "e59aa87c-4cbf-517a-5983-6e81511be9b7"
	kingdomCurrencyID   = "85ca954a-41f2-ce94-9b45-8ca3dd39a00d"
)

type WalletResponse struct {
	ValorantPoints int `json:"ValorantPoints"`
	Radianite      int `json:"Radianite"`
	KingdomCredits int `json:"KingdomCredits"`
}

// GetWallet returns the player's currency balances (VP, Radianite, Kingdom
// Credits). Read-only.
func (h *Handler) GetWallet(w http.ResponseWriter, r *http.Request) {
	url := h.Val.BuildUrl("https://pd.{shard}.a.pvp.net/store/v1/wallet/{puuid}")

	var raw struct {
		Balances map[string]int `json:"Balances"`
	}
	if err := h.Val.RunRequest(http.MethodGet, url, nil, &raw); err != nil {
		h.returnError(w, err)
		return
	}

	h.returnAny(w, &WalletResponse{
		ValorantPoints: raw.Balances[vpCurrencyID],
		Radianite:      raw.Balances[radianiteCurrencyID],
		KingdomCredits: raw.Balances[kingdomCurrencyID],
	})
}

// storefrontOffer is a single purchasable offer (used for both the daily rotation
// and the night market). Only the fields we need are mapped.
type storefrontOffer struct {
	OfferID string         `json:"OfferID"`
	Cost    map[string]int `json:"Cost"`
	Rewards []struct {
		ItemTypeID string `json:"ItemTypeID"`
		ItemID     string `json:"ItemID"`
		Quantity   int    `json:"Quantity"`
	} `json:"Rewards"`
}

// storefrontResponse mirrors the parts of the /store/v3/storefront payload we read.
type storefrontResponse struct {
	FeaturedBundle struct {
		Bundles []struct {
			DataAssetID                string         `json:"DataAssetID"`
			TotalBaseCost              map[string]int `json:"TotalBaseCost"`
			TotalDiscountedCost        map[string]int `json:"TotalDiscountedCost"`
			DurationRemainingInSeconds int            `json:"DurationRemainingInSeconds"`
		} `json:"Bundles"`
	} `json:"FeaturedBundle"`
	SkinsPanelLayout struct {
		SingleItemStoreOffers                      []storefrontOffer `json:"SingleItemStoreOffers"`
		SingleItemOffersRemainingDurationInSeconds int               `json:"SingleItemOffersRemainingDurationInSeconds"`
	} `json:"SkinsPanelLayout"`
	// BonusStore (Night Market) is only present while a night market is live.
	BonusStore *struct {
		BonusStoreOffers []struct {
			Offer           storefrontOffer `json:"Offer"`
			DiscountPercent int             `json:"DiscountPercent"`
			DiscountCosts   map[string]int  `json:"DiscountCosts"`
		} `json:"BonusStoreOffers"`
		BonusStoreRemainingDurationInSeconds int `json:"BonusStoreRemainingDurationInSeconds"`
	} `json:"BonusStore"`
}

type DailyOffer struct {
	SkinLevelID string `json:"SkinLevelId"`
	Cost        int    `json:"Cost"`
}

type NightMarketOffer struct {
	SkinLevelID     string `json:"SkinLevelId"`
	Cost            int    `json:"Cost"`
	DiscountCost    int    `json:"DiscountCost"`
	DiscountPercent int    `json:"DiscountPercent"`
}

type BundleOffer struct {
	BundleID         string `json:"BundleId"`
	Cost             int    `json:"Cost"`
	DiscountedCost   int    `json:"DiscountedCost"`
	RemainingSeconds int    `json:"RemainingSeconds"`
}

type StoreResponse struct {
	Bundles                     []BundleOffer      `json:"Bundles"`
	Daily                       []DailyOffer       `json:"Daily"`
	DailyRemainingSeconds       int                `json:"DailyRemainingSeconds"`
	NightMarket                 []NightMarketOffer `json:"NightMarket"`
	NightMarketRemainingSeconds int                `json:"NightMarketRemainingSeconds"`
}

// GetStore returns the player's current store: the daily rotation (4 skins + VP
// prices + countdown) and, when live, the night market. Read-only — it never
// buys anything, it just reads the storefront the running client already has.
func (h *Handler) GetStore(w http.ResponseWriter, r *http.Request) {
	url := h.Val.BuildUrl("https://pd.{shard}.a.pvp.net/store/v3/storefront/{puuid}")

	sf := new(storefrontResponse)
	// v3 storefront is a POST with an (empty) JSON body.
	if err := h.Val.RunRequest(http.MethodPost, url, map[string]any{}, sf); err != nil {
		h.returnError(w, err)
		return
	}

	resp := &StoreResponse{
		Bundles:     make([]BundleOffer, 0, len(sf.FeaturedBundle.Bundles)),
		Daily:       make([]DailyOffer, 0, len(sf.SkinsPanelLayout.SingleItemStoreOffers)),
		NightMarket: make([]NightMarketOffer, 0),
	}

	for _, b := range sf.FeaturedBundle.Bundles {
		resp.Bundles = append(resp.Bundles, BundleOffer{
			BundleID:         b.DataAssetID,
			Cost:             b.TotalBaseCost[vpCurrencyID],
			DiscountedCost:   b.TotalDiscountedCost[vpCurrencyID],
			RemainingSeconds: b.DurationRemainingInSeconds,
		})
	}

	for _, o := range sf.SkinsPanelLayout.SingleItemStoreOffers {
		d := DailyOffer{Cost: o.Cost[vpCurrencyID]}
		if len(o.Rewards) > 0 {
			d.SkinLevelID = o.Rewards[0].ItemID
		}
		resp.Daily = append(resp.Daily, d)
	}
	resp.DailyRemainingSeconds = sf.SkinsPanelLayout.SingleItemOffersRemainingDurationInSeconds

	if sf.BonusStore != nil {
		resp.NightMarketRemainingSeconds = sf.BonusStore.BonusStoreRemainingDurationInSeconds
		for _, b := range sf.BonusStore.BonusStoreOffers {
			nm := NightMarketOffer{
				Cost:            b.Offer.Cost[vpCurrencyID],
				DiscountCost:    b.DiscountCosts[vpCurrencyID],
				DiscountPercent: b.DiscountPercent,
			}
			if len(b.Offer.Rewards) > 0 {
				nm.SkinLevelID = b.Offer.Rewards[0].ItemID
			}
			resp.NightMarket = append(resp.NightMarket, nm)
		}
	}

	h.returnAny(w, resp)
}
