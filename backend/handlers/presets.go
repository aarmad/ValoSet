package handlers

import (
	"backend/presets"
	"bytes"
	"errors"
	"io"
	"net/http"
	"os"
)

func (h *Handler) GetPresets(w http.ResponseWriter, r *http.Request) {
	data, err := presets.GetRaw(h.Val)
	if err != nil {
		if os.IsNotExist(err) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			w.Write([]byte("[]"))
			return
		}
		h.returnError(w, err)
		return
	}

	if len(data) == 0 {
		data = []byte("[]")
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(data)
}

func (h *Handler) PostPresets(w http.ResponseWriter, r *http.Request) {
	body := new(bytes.Buffer)
	if _, err := io.Copy(body, r.Body); err != nil {
		h.returnError(w, err)
		return
	}

	if err := presets.SaveRaw(h.Val, body.Bytes()); err != nil {
		if errors.Is(err, presets.ErrInvalidPresets) {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		h.returnError(w, err)
		return
	}

	h.returnAny(w, "success")
}

func (h *Handler) GetPresetBackups(w http.ResponseWriter, r *http.Request) {
	backups, err := presets.ListBackups(h.Val)
	if err != nil {
		h.returnError(w, err)
		return
	}
	h.returnAny(w, backups)
}

func (h *Handler) PostRestorePresetBackup(w http.ResponseWriter, r *http.Request) {
	if err := presets.RestoreBackup(h.Val, r.PathValue("id")); err != nil {
		if errors.Is(err, presets.ErrBackupNotFound) {
			http.Error(w, err.Error(), http.StatusNotFound)
			return
		}
		h.returnError(w, err)
		return
	}
	h.returnAny(w, "success")
}
