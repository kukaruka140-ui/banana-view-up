import { useEffect, useState } from "react";
import VideoPlayer from "../components/VideoPlayer";
import ChatPanel from "../components/ChatPanel";
import MembersBar from "../components/MembersBar";
import ReactionBar from "../components/ReactionBar";
import ReactionsOverlay from "../components/ReactionsOverlay";
import VideoInput from "../components/VideoInput";
import PlaylistPanel from "../components/PlaylistPanel";
import BottomSheet from "../components/BottomSheet";

/**
 * Головний екран кімнати.
 *
 * Layout (вертикальний flex на всю висоту екрана):
 *  - Header (shrink-0): код кімнати, статус з'єднання, кнопки
 *  - Плеєр (flex-1, min-h-0): головний елемент, займає весь доступний
 *    простір; накладка плаваючих реакцій
 *  - Members + reactions (shrink-0): компактний рядок
 *  - Чат (фіксована висота, shrink-0): історія знизу, поле введення
 *
 * Керування відео (зміна посилання, плейлист) винесене в окрему
 * нижню панель (BottomSheet), щоб не конкурувати з чатом за місце.
 */
export default function RoomScreen({ room, tg, haptic, onLeave }) {
  const [showVideoSheet, setShowVideoSheet] = useState(false);

  const {
    code,
    video,
    members,
    chatHistory,
    playlist,
    playback,
    reactions,
    error,
    me,
    isHost,
    syncPlayback,
    sendChat,
    reactToMessage,
    sendReaction,
    setVideo,
    addToPlaylist,
    playNext,
    clearError,
    connected,
  } = room;

  // Якщо хост ще не вибрав відео - автоматично відкриваємо панель керування
  useEffect(() => {
    if (isHost && !video?.url) {
      setShowVideoSheet(true);
    }
  }, [isHost, video?.url]);

  const handleShare = () => {
    haptic?.("light");
    const botUsername = import.meta.env.VITE_BOT_USERNAME;
    const shareText = `Приєднуйся до перегляду на BananaView! Код кімнати: ${code}`;

    if (tg && botUsername) {
      const link = `https://t.me/${botUsername}?start=${code}`;
      tg.openTelegramLink(
        `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`
      );
    } else if (navigator.share) {
      navigator.share({ title: "BananaView", text: shareText });
    } else {
      navigator.clipboard?.writeText(code);
    }
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-3 py-2 border-b border-panel2 shrink-0">
        <button onClick={onLeave} className="text-mist text-sm px-2 py-1 -ml-1">
          ← Вийти
        </button>
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-banana tracking-widest text-base">
            {code}
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-green-400" : "bg-coral animate-pulseDot"
            }`}
            title={connected ? "Підключено" : "Підключення..."}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowVideoSheet(true)}
            className="bg-panel2 text-cream font-display font-semibold rounded-full px-3 py-1.5 text-sm active:scale-95 transition-transform"
          >
            🎬
          </button>
          <button
            onClick={handleShare}
            className="bg-banana text-ink font-display font-semibold rounded-full px-3 py-1.5 text-sm active:scale-95 transition-transform"
          >
            Поділитись
          </button>
        </div>
      </header>

      {/* Error toast */}
      {error && (
        <div
          onClick={clearError}
          className="mx-3 mt-2 bg-coral/15 border border-coral/40 text-coral text-sm rounded-2xl px-4 py-2 text-center shrink-0"
        >
          {error}
        </div>
      )}

      {/* Player - головний елемент, займає весь вільний простір */}
      <div className="relative flex-1 min-h-0 px-3 pt-2 pb-1">
        <VideoPlayer
          video={video}
          playback={playback}
          isHost={isHost}
          onSync={syncPlayback}
        />
        <ReactionsOverlay reactions={reactions} />
      </div>

      {video?.title && (
        <p className="px-3 text-sm text-cream font-medium truncate shrink-0">{video.title}</p>
      )}

      {/* Members + reactions - компактний рядок */}
      <div className="flex items-center gap-2 px-1 shrink-0">
        <div className="flex-1 min-w-0">
          <MembersBar members={members} />
        </div>
        <div className="pr-2">
          <ReactionBar onSend={sendReaction} haptic={haptic} compact />
        </div>
      </div>

      {/* Чат - фіксована висота знизу */}
      <div className="h-[42vh] min-h-[260px] border-t border-panel2 shrink-0">
        <ChatPanel
          chatHistory={chatHistory}
          onSend={sendChat}
          onReact={reactToMessage}
          myUserId={me?.userId}
        />
      </div>

      {/* Керування відео / плейлист */}
      {showVideoSheet && (
        <BottomSheet title="Відео" onClose={() => setShowVideoSheet(false)}>
          <VideoInput
            onSetVideo={(url, title) => {
              setVideo(url, title);
              setShowVideoSheet(false);
            }}
            onAddToPlaylist={addToPlaylist}
            allowPlayNow={isHost}
          />
          {!isHost && (
            <div className="px-4 py-3 bg-panel2 rounded-blob text-sm text-mist">
              Лише хост може змінювати відео зараз. Можеш додати щось у черту 👆
            </div>
          )}
          <PlaylistPanel playlist={playlist} isHost={isHost} onNext={playNext} />
        </BottomSheet>
      )}
    </div>
  );
}
