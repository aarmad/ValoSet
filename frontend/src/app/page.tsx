"use client";

import { useState, useEffect, useCallback } from 'react';
import TitleBar, { AppView } from '@/components/TitleBar';
import WeaponGrid from '@/features/gun-skins/WeaponGrid';
import PresetList from '@/features/presets/PresetList';
import AgentAssigner from '@/features/agents/AgentAssigner';
import Footer from '@/components/Footer';
import PresetNameModal from '@/components/PresetNameModal';
import ErrorModal from '@/components/ErrorModal';
import Toast from '@/components/Toast';
import SettingsModal from '@/components/SettingsModal';
import BackgroundFX from '@/components/BackgroundFX';
import BoutiqueView from '@/features/store/BoutiqueView';
import ConfirmationModal from '@/components/ConfirmationModal';
import UnsavedChangesModal from '@/components/UnsavedChangesModal';
import { getPlayerLoadout, getPresets, getFavorites, restorePresetBackup } from '@/services/api';
import { getSettings, saveSettings } from '@/services/settings';
import { LocalClientError } from '@/lib/errors';
import { Preset, LoadoutItemV1, PresetBackup, isVariant } from '@/lib/types';
import { useData } from '@/context/DataContext';
import { usePresets, NamingMode, defaultPreset } from '@/hooks/usePresets';
import { useLoadout } from '@/hooks/useLoadout';
import { useUiPreferences } from '@/hooks/useUiPreferences';
import { useStoreAlert } from '@/hooks/useStoreAlert';
import { getRandomFavoriteSentinel, isRandomFavorite } from '@/lib/randomFavorite';

export default function Home() {
    const { agents, weapons, loading: dataContextLoading, isClientHealthy } = useData();

    // Native Windows notification + taskbar badge when a wishlisted skin is in the store.
    useStoreAlert(weapons, isClientHealthy);
    const { preferences, updatePreferences, resetColors, toggleBuddyFavorite } = useUiPreferences();
    const [initialData, setInitialData] = useState<{ presets: Preset[], playerLoadout: Record<string, LoadoutItemV1> }>({ presets: [], playerLoadout: {} });
    const [autoSelectAgent, setAutoSelectAgent] = useState<boolean>();
    const [showSettings, setShowSettings] = useState(false);
    // Presets column + agent-assigner are hidden by default so the weapon
    // collection gets the full width; the title-bar toggle reveals them.
    const [showPanels, setShowPanels] = useState(false);
    // Which view fills the main area: the loadout collection or the Boutique.
    const [view, setView] = useState<AppView>('loadout');
    const [isLoading, setIsLoading] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState('Loading application data...');
    const [error, setError] = useState<Error | null>(null);

    // If there's an error, throw it during render to trigger ErrorBoundary
    if (error) {
        throw error;
    }

    const {
        showErrorModal,
        errorMessage,
        handleApplyLoadout,
        handleCloseErrorModal,
        showToast,
        toastMessage,
        handleCloseToast,
        showToastMessage,
        setShowErrorModal,
        setErrorMessage
    } = useLoadout();

    const {
        presets,
        selectedPreset,
        isEditing,
        hasUnsavedChanges,
        presetToDelete,
        refreshPlayerLoadout,
        editingPreset,
        originalPreset,
        showPresetNameModal,
        dropdownPreset,
        namingMode,
        showConfirmationModal,
        currentLoadout,
        handleSave,
        handleSavePresetName,
        handlePresetSelect,
        handlePresetDelete,
        handleConfirmDelete,
        handleCloseConfirmationModal,
        handleCancel,
        handleOpenPresetNameModal,
        handleOpenRenameModal,
        handleDropdownVariant,
        handleCopyPreset,
        handleVariant,
        handleClosePresetNameModal,
        handleTogglePreset,
        handleReorder,
        handleAgentAssignment,
        handleItemChange,
        removeAllBuddies,
        applyBulkItems,
        importPresets,
        exportablePresets,
    } = usePresets(initialData.presets, initialData.playerLoadout, (err) => {
        if (err instanceof LocalClientError) {
            setErrorMessage(err.message);
            setShowErrorModal(true);
        } else {
            // Store error in state to trigger ErrorBoundary on next render
            setError(err instanceof Error ? err : new Error(String(err)));
        }
    });

    const loadInitialData = useCallback(async () => {
        try {
            setIsLoading(true);
            const [playerLoadout, fetchedPresets, settings] = await Promise.all([
                getPlayerLoadout(),
                getPresets(),
                getSettings(),
            ]);
            setInitialData({ playerLoadout, presets: Array.isArray(fetchedPresets) ? fetchedPresets : [] });
            setAutoSelectAgent(settings?.autoSelectAgent);
            setIsLoading(false);
        } catch (err) {
            if (err instanceof LocalClientError) {
                setIsLoading(true);
            } else {
                // Store error in state to trigger ErrorBoundary on next render
                setError(err instanceof Error ? err : new Error(String(err)));
            }
        }
    }, []);

    useEffect(() => {
        if (isClientHealthy) {
            setLoadingMessage('Loading application data...');
            loadInitialData();
        } else {
            setIsLoading(true);
            setLoadingMessage("Waiting for VALORANT to start...");
        }
    }, [isClientHealthy, loadInitialData]);

    useEffect(() => {
        if (autoSelectAgent !== undefined) {
            saveSettings({ autoSelectAgent: autoSelectAgent });
        }
    }, [autoSelectAgent]);

    const panelsVisible = showPanels;

    // --- Unsaved changes guard -------------------------------------------------
    // Actions that would leave the current edit go through guardNavigation. If
    // there are unsaved changes, the action is parked until the user decides.
    const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

    const canSaveEditing = !!editingPreset && editingPreset.uuid !== defaultPreset.uuid;

    const guardNavigation = (action: () => void) => {
        if (hasUnsavedChanges) {
            setPendingAction(() => action);
        } else {
            action();
        }
    };

    const handleUnsavedKeepEditing = useCallback(() => setPendingAction(null), []);

    const handleUnsavedDiscard = () => {
        const action = pendingAction;
        setPendingAction(null);
        handleCancel();
        action?.();
    };

    const handleUnsavedSave = async () => {
        const action = pendingAction;
        setPendingAction(null);
        await handleSave();
        action?.();
    };

    // Download all saved sets as a JSON backup file.
    const handleExportSets = () => {
        if (exportablePresets.length === 0) {
            showToastMessage('No sets to export yet.');
            return;
        }
        try {
            const json = JSON.stringify(exportablePresets, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const stamp = new Date().toISOString().slice(0, 10);
            const a = document.createElement('a');
            a.href = url;
            a.download = `valovault-sets-${stamp}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToastMessage(`Exported ${exportablePresets.length} set${exportablePresets.length === 1 ? '' : 's'}.`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to export sets.');
            setShowErrorModal(true);
        }
    };

    // Load sets from a JSON backup file and merge them into the current ones.
    const handleImportSets = async (file: File) => {
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const added = await importPresets(parsed);
            showToastMessage(added > 0 ? `Imported ${added} new set${added === 1 ? '' : 's'}.` : 'Sets up to date — nothing new to import.');
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to import sets. Make sure it is a valid ValoVault export.');
            setShowErrorModal(true);
        }
    };

    // Bring back an automatic backup, then reload everything from the backend.
    const handleRestoreBackup = async (backup: PresetBackup) => {
        setShowSettings(false);
        try {
            await restorePresetBackup(backup.id);
            await handlePresetSelect(defaultPreset); // the open preset may no longer exist
            await loadInitialData();
            showToastMessage(`${backup.names.length} preset${backup.names.length > 1 ? 's' : ''} restauré${backup.names.length > 1 ? 's' : ''}.`);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Impossible de restaurer cette sauvegarde.');
            setShowErrorModal(true);
        }
    };

    // Ctrl+S saves the preset being edited.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (isEditing && canSaveEditing && !showPresetNameModal && !pendingAction) {
                    handleSave();
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isEditing, canSaveEditing, showPresetNameModal, pendingAction, handleSave]);

    const handleSkinSelect = (weaponId: string, skinId: string, levelId: string, chromaId: string) => {
        // Picking a concrete skin clears any previous "random favorite" state.
        handleItemChange(weaponId, { skinId, skinLevelId: levelId, chromaId, randomFavorite: false, favorites: undefined });
    };

    const handleRandomFavoriteSelect = (weaponId: string) => {
        // Native random favorite: store THIS weapon's sentinel skin (so the card shows
        // the grey icon) and mark the item; VALORANT randomizes among the player's
        // in-game favorites for this weapon. Each weapon has its own sentinel.
        const sentinel = getRandomFavoriteSentinel(weaponId);
        if (!sentinel) {
            return;
        }
        handleItemChange(weaponId, {
            skinId: sentinel.skinId,
            skinLevelId: sentinel.skinLevelId,
            chromaId: sentinel.chromaId,
            randomFavorite: true,
            favorites: undefined,
        });
    };

    const handleBuddySelect = (weaponId: string, charmID: string, charmLevelID: string) => {
        handleItemChange(weaponId, { charmID, charmLevelID });
    };

    const handleSkinReset = (weaponId: string) => {
        handleItemChange(weaponId, null);
    };

    // Number of weapons in the active loadout that currently carry a gun buddy.
    const buddyCount = Object.values(currentLoadout).filter(item => item.charmID).length;

    const handleRemoveAllBuddies = () => {
        const removed = removeAllBuddies();
        showToastMessage(
            removed > 0
                ? `Removed gun buddies from ${removed} weapon${removed === 1 ? '' : 's'}. Apply or save to keep it.`
                : 'No gun buddies to remove.'
        );
    };

    // Set every weapon that has at least one in-game favorited skin to Random
    // Favorite, in one go. Weapons without any favorite are skipped (VALORANT would
    // just show the default skin for those).
    const handleAllRandomFavorite = async () => {
        let favIds: Set<string>;
        try {
            favIds = new Set(await getFavorites());
        } catch {
            showToastMessage('Impossible de lire tes favoris VALORANT (le jeu est-il lancé ?).');
            return;
        }
        const entries: Record<string, Partial<LoadoutItemV1>> = {};
        let skipped = 0;
        for (const weapon of weapons) {
            const sentinel = getRandomFavoriteSentinel(weapon.uuid);
            if (!sentinel) continue;
            const hasFav = weapon.skins.some(s => s.chromas.some(c => favIds.has(c.uuid)));
            if (!hasFav) {
                skipped++;
                continue;
            }
            entries[weapon.uuid] = {
                skinId: sentinel.skinId,
                skinLevelId: sentinel.skinLevelId,
                chromaId: sentinel.chromaId,
                randomFavorite: true,
                favorites: undefined,
            };
        }
        const applied = applyBulkItems(entries);
        showToastMessage(
            applied > 0
                ? `${applied} arme${applied === 1 ? '' : 's'} en Random Favorite${skipped > 0 ? ` · ${skipped} sans favori ignorée${skipped === 1 ? '' : 's'}` : ''}. Applique ou sauvegarde pour garder.`
                : 'Aucune arme avec un skin favori : étoile d’abord des skins.'
        );
    };

    const handleApply = async () => {
        const presetToApply = editingPreset || selectedPreset;
        if (!presetToApply) return;

        const isEditingDefault = isEditing && presetToApply.uuid === defaultPreset.uuid;
        if (isEditing && !isEditingDefault) {
            // Saving also leaves edit mode and selects the saved preset.
            await handleSave();
        }

        const loadoutToApply = buildApplyLoadout(presetToApply)
        const applied = await handleApplyLoadout(loadoutToApply, presetToApply.name);
        if (!applied) return; // keep unsaved edits of the current loadout so the user can retry

        if (isEditingDefault) {
            handleCancel();
        }
        await refreshPlayerLoadout(isEditingDefault || selectedPreset?.uuid === defaultPreset.uuid);
    };

    const handlePresetApply = async (preset: Preset) => {
        const loadoutToApply = buildApplyLoadout(preset);
        const applied = await handleApplyLoadout(loadoutToApply, preset.name);
        if (applied) {
            // Refresh the "Current Loadout" view, unless the user is editing something.
            await refreshPlayerLoadout(!isEditing && selectedPreset?.uuid === defaultPreset.uuid);
        }
    }

    // A "random favorite" item applies Valorant's NATIVE "Random Favorite Skin":
    // a fixed sentinel skin that makes the game show the grey random-favorite icon
    // and pick among the player's in-game favorites itself (re-rolled by Valorant,
    // not by us). Each weapon has its OWN sentinel skin, keyed by weapon UUID.
    const resolveItem = (weaponId: string, item: LoadoutItemV1): LoadoutItemV1 => {
        if (isRandomFavorite(item)) {
            // Always re-derive from the weapon's own sentinel. This also repairs older
            // presets that stored the Classic sentinel for every weapon.
            const sentinel = getRandomFavoriteSentinel(weaponId);
            if (sentinel) {
                return {
                    skinId: sentinel.skinId,
                    skinLevelId: sentinel.skinLevelId,
                    chromaId: sentinel.chromaId,
                    charmID: item.charmID,
                    charmLevelID: item.charmLevelID,
                };
            }
        }
        return item;
    };

    const buildApplyLoadout = (preset: Preset) => {
        const loadoutToApply = { ...preset.loadout };
        if (preset.parentUuid) {
            const parentLoadout = getParent(preset);
            for (const [gun, item] of Object.entries(parentLoadout!)) {
                if (loadoutToApply[gun]) {
                    continue
                }
                loadoutToApply[gun] = item
            }
        }
        const resolved: Record<string, LoadoutItemV1> = {};
        for (const [gun, item] of Object.entries(loadoutToApply)) {
            resolved[gun] = resolveItem(gun, item);
        }
        return resolved;
    }

    const getParent = (preset: Preset) => {
        return presets.find(p => p.uuid == preset.parentUuid)?.loadout
    }

    // Full-screen loader only while the core skin data loads, or while VALORANT is
    // connected but the initial loadout/presets fetch is still running. When
    // VALORANT isn't running we still render the app shell so the Boutique and
    // wishlist work offline; the loadout view shows its own waiting message.
    if (dataContextLoading || (isClientHealthy && isLoading)) {
        return (
            <>
                <TitleBar />
                <div className="loading-screen d-flex flex-column justify-content-center align-items-center vh-100">
                    <div className="spinner-border spinner-signal" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-3 loading-status">{loadingMessage}</p>
                </div>
            </>
        );
    }

    return (
        <>
            <BackgroundFX style={preferences.backgroundStyle} />
            <TitleBar
                onOpenSettings={() => setShowSettings(true)}
                onTogglePanels={() => setShowPanels(v => !v)}
                panelsOpen={panelsVisible}
                view={view}
                onViewChange={setView}
            />
            <main className="container-fluid pt-4 pb-4">
                {view === "store" ? (
                    <BoutiqueView />
                ) : !isClientHealthy ? (
                    <div className="panel" style={{ margin: "0 auto", maxWidth: 480, textAlign: "center", color: "var(--ash)" }}>
                        Lance VALORANT pour voir et gérer ton loadout.
                    </div>
                ) : (
                <div className="app-layout">
                    <div className="app-layout-main mb-3 scrollable-col">
                        {(() => {
                            const activePreset = editingPreset || selectedPreset;
                            const isDisabled = !activePreset || activePreset.uuid === defaultPreset.uuid || !!activePreset.parentUuid;
                            const parentPreset = activePreset?.parentUuid
                                ? presets.find(p => p.uuid === activePreset.parentUuid)
                                : null;
                            const displayAgents = activePreset?.parentUuid
                                ? (parentPreset?.agents || [])
                                : (activePreset?.agents || []);
                            let loadoutName = (editingPreset || selectedPreset)?.name || 'Loadout'
                            if (parentPreset) {
                                loadoutName = loadoutName + ' - ' + parentPreset.name
                            }
                            return (
                                <div className="panel h-100 d-flex flex-column">
                                    <div className="panel-title">
                                        <span><span className="dot" aria-hidden="true" />{loadoutName}</span>
                                        {hasUnsavedChanges && <small className="unsaved-indicator">Unsaved changes{canSaveEditing ? ' · Ctrl+S to save' : ''}</small>}
                                    </div>
                                    <div className="d-flex flex-grow-1" style={{ minHeight: 0 }}>
                                        {panelsVisible && (
                                            <AgentAssigner
                                                agents={agents}
                                                assignedAgents={displayAgents}
                                                onAssignmentChange={handleAgentAssignment}
                                                disabled={isDisabled}
                                            />
                                        )}
                                        <div className="flex-grow-1 py-2" style={{ overflowY: 'auto', minWidth: 0 }}>
                                            <WeaponGrid onSkinSelectAction={handleSkinSelect}
                                                onRandomFavoriteSelectAction={handleRandomFavoriteSelect}
                                                onBuddySelectAction={handleBuddySelect} currentLoadout={currentLoadout}
                                                onSkinResetAction={handleSkinReset}
                                                favoriteBuddies={preferences.favoriteBuddies}
                                                onToggleBuddyFavoriteAction={toggleBuddyFavorite}
                                                parent={getParent(editingPreset || selectedPreset!)} />
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                    {panelsVisible && (
                        <div className="app-layout-side scrollable-col">
                            <div className="panel">
                                <div className="panel-title">
                                    <span>Presets</span>
                                    <button className="btn btn-primary btn-sm" onClick={() => guardNavigation(() => handleOpenPresetNameModal(NamingMode.New))}>+ New</button>
                                </div>
                                <PresetList presets={presets} onPresetSelect={(preset) => guardNavigation(() => handlePresetSelect(preset))}
                                    selectedPreset={selectedPreset} defaultPreset={defaultPreset}
                                    onPresetApply={handlePresetApply} onPresetDelete={handlePresetDelete}
                                    onPresetRename={handleOpenRenameModal} onCreateVariant={(preset) => guardNavigation(() => handleDropdownVariant(preset))}
                                    onCopyPreset={(preset) => guardNavigation(() => handleCopyPreset(preset))} onTogglePreset={handleTogglePreset} onReorder={handleReorder} agents={agents} compactAgents={preferences.compactPresetAgents} />
                            </div>
                        </div>
                    )}
                </div>
                )}
            </main>
            {isEditing && <Footer onSaveAction={handleSave} onCancelAction={handleCancel}
                onSaveAsNewAction={() => handleOpenPresetNameModal(NamingMode.SaveAsNew)}
                onApplyAction={handleApply} onVariantAction={handleVariant}
                isVariant={isVariant(originalPreset)}
                isDefaultPreset={originalPreset?.uuid === defaultPreset.uuid} />}
            <PresetNameModal show={showPresetNameModal} onCloseAction={handleClosePresetNameModal}
                onSaveAction={handleSavePresetName} initialName={dropdownPreset?.name} namingMode={namingMode} />
            <ErrorModal show={showErrorModal} onClose={handleCloseErrorModal} message={errorMessage} />
            <Toast show={showToast} onClose={handleCloseToast} message={toastMessage} />
            <ConfirmationModal
                show={showConfirmationModal}
                onClose={handleCloseConfirmationModal}
                onConfirm={handleConfirmDelete}
                title="Delete Preset"
                message={(() => {
                    const name = presetToDelete?.name ? `"${presetToDelete.name}"` : 'this preset';
                    const variantCount = presetToDelete ? presets.filter(p => p.parentUuid === presetToDelete.uuid).length : 0;
                    const variantNote = variantCount > 0 ? ` Its ${variantCount} variant${variantCount > 1 ? 's' : ''} will be deleted as well.` : '';
                    return `Are you sure you want to delete ${name}?${variantNote}`;
                })()}
            />
            <UnsavedChangesModal
                show={!!pendingAction}
                presetName={editingPreset?.name}
                canSave={canSaveEditing}
                onSave={handleUnsavedSave}
                onDiscard={handleUnsavedDiscard}
                onKeepEditing={handleUnsavedKeepEditing}
            />
            <SettingsModal
                show={showSettings}
                onClose={() => setShowSettings(false)}
                autoSelectAgent={autoSelectAgent}
                onAutoSelectAgentChange={setAutoSelectAgent}
                compactPresetAgents={preferences.compactPresetAgents}
                onCompactPresetAgentsChange={(value) => updatePreferences({ compactPresetAgents: value })}
                roundedCorners={preferences.roundedCorners}
                onRoundedCornersChange={(value) => updatePreferences({ roundedCorners: value })}
                accentColor={preferences.accentColor}
                secondaryColor={preferences.secondaryColor}
                onAccentColorChange={(value) => updatePreferences({ accentColor: value })}
                onSecondaryColorChange={(value) => updatePreferences({ secondaryColor: value })}
                onResetColors={resetColors}
                backgroundStyle={preferences.backgroundStyle}
                onBackgroundStyleChange={(value) => updatePreferences({ backgroundStyle: value })}
                onExportSets={handleExportSets}
                onImportSets={handleImportSets}
                setCount={exportablePresets.length}
                onRemoveAllBuddies={handleRemoveAllBuddies}
                buddyCount={buddyCount}
                onAllRandomFavorite={handleAllRandomFavorite}
                onRestoreBackup={(backup) => guardNavigation(() => handleRestoreBackup(backup))}
                isLoading={isLoading}
            />
        </>
    );
}
