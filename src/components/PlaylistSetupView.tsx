import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Trash2,
  Play,
  Pause,
  ArrowRight,
  Music,
  Check,
  Clock,
  ShieldAlert,
  Loader2,
  ArrowLeft,
  User,
  LogOut,
  Save,
  Copy,
  X,
  Sparkles,
  Bookmark,
  Lock,
  RotateCw,
} from "lucide-react";
import type { Track } from "../types/game";
import { searchSongs, PRESET_PLAYLISTS } from "../services/itunesApi";
import {
  clearAuth,
  createPlaylist,
  deletePlaylist,
  duplicatePlaylist,
  getStoredUser,
  listPlaylists,
  login,
  register,
  setAuth,
  type AuthUser,
  type SavedPlaylist,
} from "../services/authApi";

interface PlaylistSetupViewProps {
  hostName: string;
  hostAvatar: string;
  initialPlaylist?: Track[];
  initialSettings?: { penaltyOnFail: boolean; responseTimeLimit: number };
  onConfirm: (playlist: Track[], settings: { penaltyOnFail: boolean; responseTimeLimit: number }) => void;
  onBack: () => void;
}

export const PlaylistSetupView: React.FC<PlaylistSetupViewProps> = ({
  hostName: _hostName,
  hostAvatar: _hostAvatar,
  initialPlaylist,
  initialSettings,
  onConfirm,
  onBack,
}) => {
  const [playlist, setPlaylist] = useState<Track[]>(
    initialPlaylist && initialPlaylist.length > 0 ? initialPlaylist : []
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  // Settings
  const [penaltyOnFail, setPenaltyOnFail] = useState(initialSettings?.penaltyOnFail ?? false);
  const [responseTimeLimit, setResponseTimeLimit] = useState(initialSettings?.responseTimeLimit ?? 15);
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<"all" | "itunes" | "deezer" | "audius">("all");

  // Auth + saved playlists
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountMode, setAccountMode] = useState<"login" | "register">("login");
  const [postAuthAction, setPostAuthAction] = useState<"none" | "playlists" | "save">("none");
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [showMyPlaylistsModal, setShowMyPlaylistsModal] = useState(false);
  const [myPlaylists, setMyPlaylists] = useState<SavedPlaylist[]>([]);
  const [playlistsLoading, setPlaylistsLoading] = useState(false);
  const [playlistsError, setPlaylistsError] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [playlistNameInput, setPlaylistNameInput] = useState("");
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");

  const loadMyPlaylists = async () => {
    setPlaylistsLoading(true);
    setPlaylistsError("");
    try {
      const res = await listPlaylists();
      setMyPlaylists(res.playlists);
    } catch (err: any) {
      setPlaylistsError(err.message || "No se pudieron cargar tus playlists.");
    } finally {
      setPlaylistsLoading(false);
    }
  };

  useEffect(() => {
    if (showMyPlaylistsModal && user) void loadMyPlaylists();
  }, [showMyPlaylistsModal, user]);

  useEffect(() => {
    return () => {
      if (audioElement) audioElement.pause();
    };
  }, [audioElement]);

  const openAccountModal = (actionAfterAuth: "none" | "playlists" | "save" = "none") => {
    setAuthError("");
    setPostAuthAction(actionAfterAuth);
    setShowAccountModal(true);
  };

  const handleOpenMyPlaylists = () => {
    setPlaylistsError("");
    if (user) {
      setShowMyPlaylistsModal(true);
    } else {
      openAccountModal("playlists");
    }
  };

  const handleOpenSaveForm = () => {
    setPlaylistsError("");
    setSaveSuccessMsg("");
    if (!user) {
      openAccountModal("save");
      return;
    }
    setShowSaveForm((prev) => !prev);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const fn = accountMode === "register" ? register : login;
      const res = await fn(usernameInput.trim(), passwordInput);
      setAuth(res.token, res.user);
      setUser(res.user);
      setPasswordInput("");
      setShowAccountModal(false);
      if (postAuthAction === "playlists") {
        setShowMyPlaylistsModal(true);
      } else if (postAuthAction === "save") {
        setShowSaveForm(true);
      }
      setPostAuthAction("none");
    } catch (err: any) {
      setAuthError(err.message || "No se pudo autenticar.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setMyPlaylists([]);
    setShowSaveForm(false);
    setShowMyPlaylistsModal(false);
  };

  const handleSavePlaylist = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) {
      openAccountModal("save");
      return;
    }
    const name = playlistNameInput.trim();
    if (!name) {
      setPlaylistsError("Poné un nombre para la playlist.");
      return;
    }
    if (playlist.length === 0) {
      setPlaylistsError("Agregá al menos una canción antes de guardar.");
      return;
    }
    setSavingPlaylist(true);
    setPlaylistsError("");
    setSaveSuccessMsg("");
    try {
      await createPlaylist(name, playlist);
      setPlaylistNameInput("");
      setShowSaveForm(false);
      setSaveSuccessMsg(`"${name}" guardada en tu cuenta`);
      setTimeout(() => setSaveSuccessMsg(""), 3500);
      await loadMyPlaylists();
    } catch (err: any) {
      setPlaylistsError(err.message || "No se pudo guardar la playlist.");
    } finally {
      setSavingPlaylist(false);
    }
  };

  const handleLoadSaved = (p: SavedPlaylist) => {
    setPlaylist((p.tracks || []) as Track[]);
    setShowMyPlaylistsModal(false);
  };

  const handleDuplicateSaved = async (id: number) => {
    setPlaylistsError("");
    try {
      await duplicatePlaylist(id);
      await loadMyPlaylists();
    } catch (err: any) {
      setPlaylistsError(err.message || "No se pudo duplicar.");
    }
  };

  const handleDeleteSaved = async (id: number) => {
    setPlaylistsError("");
    try {
      await deletePlaylist(id);
      await loadMyPlaylists();
    } catch (err: any) {
      setPlaylistsError(err.message || "No se pudo eliminar.");
    }
  };

  // Reproducir preview de audio en la búsqueda
  const togglePreview = (track: Track) => {
    if (audioElement) {
      audioElement.pause();
    }

    if (playingPreviewId === track.id) {
      setPlayingPreviewId(null);
      setAudioElement(null);
      return;
    }

    const audio = new Audio(track.previewUrl);
    audio.play();
    audio.onended = () => setPlayingPreviewId(null);
    setAudioElement(audio);
    setPlayingPreviewId(track.id);
  };

  const executeSearch = async (query: string, filter: "all" | "itunes" | "deezer" | "audius") => {
    if (!query.trim()) return;
    setIsSearching(true);
    setHasSearched(true);
    const results = await searchSongs(query, filter);
    setSearchResults(results);
    setIsSearching(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery, sourceFilter);
  };

  const handleFilterChange = (newFilter: "all" | "itunes" | "deezer" | "audius") => {
    setSourceFilter(newFilter);
    if (searchQuery.trim()) {
      executeSearch(searchQuery, newFilter);
    }
  };

  const addTrack = (track: Track) => {
    if (playlist.some((t) => t.id === track.id)) return;
    setPlaylist([...playlist, track]);
  };

  const removeTrack = (id: string) => {
    setPlaylist(playlist.filter((t) => t.id !== id));
  };

  const selectPreset = (tracks: Track[]) => {
    setPlaylist(tracks);
    setShowPresetsModal(false);
  };

  const handleNext = () => {
    if (audioElement) audioElement.pause();
    onConfirm(playlist, { penaltyOnFail, responseTimeLimit });
  };

  return (
    <div className="min-h-[100dvh] bg-[#0c0b10] text-[#f1f2f6] p-3 sm:p-6 md:p-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Left Column: Playlist Editor */}
        <div className="lg:col-span-2 space-y-5 sm:space-y-6">
          <div className="glass-panel rounded-3xl p-4 sm:p-6 md:p-8 border border-white/10 shadow-xl space-y-5 sm:space-y-6">
            {/* Header: Title + Account status cleanly separated */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">Playlist de la partida</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Buscá canciones para armar tu lista o cargá una ya hecha.
                </p>
              </div>

              {user ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-emerald-200 font-semibold max-w-[130px] truncate">{user.username}</span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ml-1 p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    title="Cerrar sesión"
                    aria-label="Cerrar sesión"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openAccountModal("none")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-gray-200 hover:text-white transition cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Iniciar sesión</span>
                </button>
              )}
            </div>

            {/* Quick-Load Sources: Presets vs Mis Playlists */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowPresetsModal(true)}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#181622] hover:bg-[#1f1c2c] border border-white/10 hover:border-fuchsia-500/40 transition text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-fuchsia-400 group-hover:scale-110 transition-transform" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">Presets</p>
                  <p className="text-[11px] text-gray-400 truncate">Listas armadas para jugar ya</p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOpenMyPlaylists}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#181622] hover:bg-[#1f1c2c] border border-white/10 hover:border-emerald-500/40 transition text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Bookmark className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-white">Mis playlists</p>
                    {!user && <Lock className="w-3 h-3 text-gray-500 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-gray-400 truncate">
                    {user ? "Tus listas guardadas en la nube" : "Iniciá sesión para ver tus listas"}
                  </p>
                </div>
              </button>
            </div>

            {/* Search Input Bar (Single primary input) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  Buscar canciones
                </span>
              </div>
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="flex-1 flex items-center bg-[#181622] rounded-2xl border border-white/10 px-3 sm:px-4 py-2.5 focus-within:border-fuchsia-500 transition min-w-0 gap-2">
                  <Search className="w-4 h-4 text-gray-500 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Canción, artista o remix..."
                    className="w-full bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none min-w-0"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchResults([]);
                        setHasSearched(false);
                      }}
                      className="p-1 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition cursor-pointer shrink-0"
                      title="Limpiar búsqueda"
                      aria-label="Limpiar búsqueda"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="btn-primary px-4 sm:px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-40 shrink-0"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Buscar</span>
                </button>
              </form>

              {/* Multi-provider Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
                <span className="text-gray-500 text-[10px] font-semibold pr-1 shrink-0">Catálogos:</span>
                <button
                  type="button"
                  onClick={() => handleFilterChange("all")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    sourceFilter === "all"
                      ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40"
                      : "bg-white/5 text-gray-400 hover:text-white border border-transparent"
                  }`}
                >
                  ✨ Todos (Global)
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange("audius")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    sourceFilter === "audius"
                      ? "bg-purple-500/25 text-purple-300 border border-purple-500/50"
                      : "bg-white/5 text-gray-400 hover:text-white border border-transparent"
                  }`}
                >
                  ⚡ Audius (Indie & Remixes)
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange("deezer")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    sourceFilter === "deezer"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                      : "bg-white/5 text-gray-400 hover:text-white border border-transparent"
                  }`}
                >
                  🟠 Deezer
                </button>
                <button
                  type="button"
                  onClick={() => handleFilterChange("itunes")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    sourceFilter === "itunes"
                      ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
                      : "bg-white/5 text-gray-400 hover:text-white border border-transparent"
                  }`}
                >
                  🍎 Apple / iTunes
                </button>
              </div>
            </div>

            {/* Search Results Dropdown/Box if open */}
            {searchResults.length > 0 && (
              <div className="bg-[#181622] rounded-2xl border border-white/10 p-3 max-h-64 overflow-y-auto space-y-2">
                <div className="flex items-center justify-between px-2 pb-1 border-b border-white/5">
                  <span className="text-xs text-gray-400 font-medium">
                    {searchResults.length} resultados encontrados
                  </span>
                  <button
                    onClick={() => setSearchResults([])}
                    className="text-xs text-gray-500 hover:text-white"
                  >
                    Cerrar
                  </button>
                </div>
                {searchResults.map((track) => {
                  const isAdded = playlist.some((t) => t.id === track.id);
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition text-xs gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt=""
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-purple-900/40 flex items-center justify-center text-purple-300 shrink-0">
                            <Music className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-white truncate">{track.title}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <p className="text-gray-400 truncate text-[11px]">{track.artist}</p>
                            {track.source === "audius" && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                                Audius
                              </span>
                            )}
                            {track.source === "deezer" && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                                Deezer
                              </span>
                            )}
                            {track.source === "itunes" && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30 shrink-0">
                                Apple
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePreview(track)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 cursor-pointer"
                          title="Escuchar preview"
                        >
                          {playingPreviewId === track.id ? (
                            <Pause className="w-3.5 h-3.5 text-fuchsia-400" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isAdded}
                          onClick={() => addTrack(track)}
                          className={`p-2 rounded-lg flex items-center gap-1 font-semibold ${
                            isAdded
                              ? "bg-green-500/20 text-green-400 cursor-default"
                              : "btn-primary cursor-pointer"
                          }`}
                        >
                          {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hasSearched && !isSearching && searchResults.length === 0 && (
              <div className="bg-[#181622] rounded-2xl border border-white/10 p-4 text-center text-xs text-gray-400">
                No encontramos canciones para <span className="text-white font-semibold">"{searchQuery}"</span>. Probá con otro término o cambiá el catálogo.
              </div>
            )}

            {/* Current Playlist Container */}
            <div className="bg-[#14121d] rounded-2xl border border-white/5 p-4 md:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Playlist actual</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-gray-300 border border-white/10">
                    {playlist.length} {playlist.length === 1 ? "canción" : "canciones"}
                  </span>
                </div>

                {playlist.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenSaveForm}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                      title={user ? "Guardar esta playlist en tu cuenta" : "Iniciá sesión para guardar esta playlist"}
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{showSaveForm && user ? "Cancelar" : "Guardar"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylist([]);
                        setShowSaveForm(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                      title="Vaciar lista"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Vaciar</span>
                    </button>
                  </div>
                )}
              </div>

              {saveSuccessMsg && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{saveSuccessMsg}</span>
                </div>
              )}

              {showSaveForm && user && playlist.length > 0 && (
                <form
                  onSubmit={handleSavePlaylist}
                  className="p-3 rounded-xl bg-[#181622] border border-emerald-500/30 space-y-2"
                >
                  <label className="block text-[11px] font-medium text-emerald-300">
                    Guardar en tu cuenta ({user.username})
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={playlistNameInput}
                      onChange={(e) => setPlaylistNameInput(e.target.value)}
                      placeholder="Nombre de la playlist (ej: Rock Nacional)..."
                      className="flex-1 bg-[#111018] rounded-xl border border-white/10 px-3 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 min-w-0"
                    />
                    <button
                      type="submit"
                      disabled={savingPlaylist || !playlistNameInput.trim()}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-[#0c0b10] flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0 transition"
                    >
                      {savingPlaylist ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>Confirmar</span>
                    </button>
                  </div>
                  {playlistsError && !showMyPlaylistsModal && (
                    <p className="text-xs text-red-400">{playlistsError}</p>
                  )}
                </form>
              )}

              {playlist.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-sm space-y-3">
                  <Music className="w-8 h-8 mx-auto opacity-40 text-fuchsia-400" />
                  <div>
                    <p className="font-semibold text-gray-300">Tu playlist está vacía</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Buscá canciones arriba o elegí una lista ya armada para empezar.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPresetsModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-300 text-xs font-semibold transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ver Presets</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenMyPlaylists}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Mis playlists</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {playlist.map((track, index) => (
                    <div
                      key={track.id + index}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#191724] border border-white/5 hover:border-white/10 transition gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="text-xs font-mono font-bold text-gray-500 w-5 text-center shrink-0">
                          {index + 1}
                        </span>
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-purple-900/30 flex items-center justify-center text-purple-300 shrink-0">
                            <Music className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white leading-tight truncate">{track.title}</p>
                          <p className="text-[11px] text-gray-400 truncate">{track.artist}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePreview(track)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                          title="Preescuchar"
                        >
                          {playingPreviewId === track.id ? (
                            <Pause className="w-3.5 h-3.5 text-fuchsia-400" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTrack(track.id)}
                          className="p-2 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition"
                          title="Eliminar de la lista"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Summary & Next Action Button (Always in view) */}
        <div className="space-y-6 lg:sticky lg:top-8">
          <div className="glass-panel rounded-3xl p-6 md:p-7 border border-white/10 shadow-xl space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Resumen</h3>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs">Modo</span>
                <span className="font-bold text-fuchsia-400 text-xs">En una Nota</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs">Playlist</span>
                <span className="font-semibold text-white text-xs">
                  {playlist.length > 0 ? `${playlist.length} canciones` : "Vacía (sin canciones)"}
                </span>
              </div>
              <div className="space-y-2 pb-2 border-b border-white/5">
                <span className="text-gray-400 text-xs block">Ajustes de sala</span>

                {/* Toggle Penalty */}
                <label className="flex items-center justify-between p-2 rounded-xl bg-white/5 cursor-pointer hover:bg-white/10 transition">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-200">Penalización (-1 pt)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={penaltyOnFail}
                    onChange={(e) => setPenaltyOnFail(e.target.checked)}
                    className="rounded accent-fuchsia-500 w-4 h-4 cursor-pointer"
                  />
                </label>

                {/* Response Timer Select */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-fuchsia-400" />
                    <span className="text-xs text-gray-200">Timer de respuesta</span>
                  </div>
                  <select
                    value={responseTimeLimit}
                    onChange={(e) => setResponseTimeLimit(Number(e.target.value))}
                    className="bg-[#191724] text-xs text-fuchsia-300 font-bold px-2 py-1 rounded-lg border border-white/10 focus:outline-none cursor-pointer"
                  >
                    <option value={15}>15 seg</option>
                    <option value={20}>20 seg</option>
                    <option value={25}>25 seg</option>
                    <option value={30}>30 seg</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Next Button directly here in place of the host card */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={handleNext}
                disabled={playlist.length === 0}
                className="btn-primary w-full py-3.5 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-fuchsia-500/20"
              >
                <span>Siguiente</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={onBack}
                className="w-full py-1.5 text-xs font-semibold text-gray-500 hover:text-gray-300 flex items-center justify-center gap-1 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancelar y volver</span>
              </button>
              {playlist.length === 0 && (
                <p className="text-center text-xs text-gray-500">
                  Agregá canciones o cargá una playlist guardada
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preset Playlists Modal */}
      {showPresetsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-5 sm:p-6 border border-white/10 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-fuchsia-400" />
                  <span>Playlists prediseñadas</span>
                </h3>
                <p className="text-xs text-gray-400 mt-1">Elegí una lista con canciones conocidas y previews oficiales para jugar ya mismo.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPresetsModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 pt-1 overflow-y-auto flex-1 pr-1">
              {PRESET_PLAYLISTS.map((preset, index) => (
                <div key={index} className="p-3.5 sm:p-4 rounded-2xl bg-[#181622] border border-white/5 hover:border-fuchsia-500/40 transition flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-white truncate">{preset.name}</h4>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{preset.description}</p>
                    <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-md bg-fuchsia-500/10 text-fuchsia-400 font-mono">{preset.tracks.length} canciones</span>
                  </div>
                  <button type="button" onClick={() => selectPreset(preset.tracks)} className="btn-primary px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer">Cargar</button>
                </div>
              ))}
            </div>
            <div className="pt-2 flex justify-end border-t border-white/5">
              <button type="button" onClick={() => setShowPresetsModal(false)} className="btn-secondary px-5 py-2 rounded-xl text-xs font-medium cursor-pointer">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Account Modal */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-md rounded-3xl p-5 sm:p-6 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-400" />
                  <span>Tu cuenta</span>
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {postAuthAction === "save"
                    ? "Iniciá sesión o creá una cuenta para guardar esta playlist."
                    : postAuthAction === "playlists"
                    ? "Iniciá sesión o creá una cuenta para ver tus playlists guardadas."
                    : "Cuenta simple (usuario + contraseña, sin mail) para guardar y usar tus playlists."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAccountModal(false);
                  setPostAuthAction("none");
                }}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clear Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#111018] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAccountMode("login");
                  setAuthError("");
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  accountMode === "login"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-gray-400 hover:text-white border border-transparent"
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountMode("register");
                  setAuthError("");
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  accountMode === "register"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-gray-400 hover:text-white border border-transparent"
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Usuario"
                autoComplete="username"
                className="w-full bg-[#181622] rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Contraseña"
                autoComplete={accountMode === "login" ? "current-password" : "new-password"}
                className="w-full bg-[#181622] rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
              {authError && <p className="text-xs text-red-400">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading || !usernameInput.trim() || !passwordInput}
                className="btn-primary w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{accountMode === "login" ? "Entrar" : "Crear cuenta"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* My Playlists Modal */}
      {showMyPlaylistsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-5 sm:p-6 border border-white/10 shadow-2xl space-y-4 max-h-[85dvh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-emerald-400" />
                  <span>Mis playlists</span>
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Guardadas en tu cuenta{user ? ` (${user.username})` : ""}. Podés cargarlas, duplicarlas o borrarlas.
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => void loadMyPlaylists()}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  title="Recargar"
                  aria-label="Recargar"
                >
                  <RotateCw className={`w-4 h-4 ${playlistsLoading ? "animate-spin" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowMyPlaylistsModal(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {playlistsError && <p className="text-xs text-red-400">{playlistsError}</p>}
            <div className="space-y-3 pt-1 overflow-y-auto flex-1 pr-1">
              {playlistsLoading ? (
                <div className="py-10 text-center text-gray-400 text-sm flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Cargando...</div>
              ) : myPlaylists.length === 0 ? (
                <div className="py-10 text-center text-gray-500 text-sm space-y-1">
                  <p className="text-gray-300 font-medium">No tenés playlists guardadas todavía.</p>
                  <p className="text-xs">Armá una lista con canciones y tocá "Guardar" en la playlist actual.</p>
                </div>
              ) : (
                myPlaylists.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-2xl bg-[#181622] border border-white/5 hover:border-emerald-500/30 transition flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-white truncate">{p.name}</h4>
                      <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-mono">{(p.tracks || []).length} canciones</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => handleLoadSaved(p)} className="btn-primary px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">Cargar</button>
                      <button type="button" onClick={() => void handleDuplicateSaved(p.id)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 cursor-pointer" title="Duplicar"><Copy className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => void handleDeleteSaved(p.id)} className="p-2 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 cursor-pointer" title="Eliminar"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="pt-2 flex justify-between items-center border-t border-white/5 gap-2">
              <button type="button" onClick={handleLogout} className="text-xs text-gray-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"><LogOut className="w-3 h-3" /> Cerrar sesión</button>
              <button type="button" onClick={() => setShowMyPlaylistsModal(false)} className="btn-secondary px-5 py-2 rounded-xl text-xs font-medium cursor-pointer">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

