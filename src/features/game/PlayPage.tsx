import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import type { GameSession } from '../../domain/models';
import { gameModeRegistry } from '../../domain/plugins/registry';
import { db } from '../../storage/dexie/db';
import { storage } from '../../storage/dexie/repositories';
import { ActiveScoreboard } from './ActiveScoreboard';
import { GameSummary } from './GameSummary';
import { NewGameSetup } from './NewGameSetup';

export function PlayPage() {
  const activeSession = useLiveQuery(
    () => db.sessions.where('status').equals('active').first(),
    [],
  );
  const [justFinished, setJustFinished] = useState<GameSession | null>(null);

  const handleStartGame = async (session: GameSession) => {
    setJustFinished(null);
    await storage.sessions.save(session);
  };

  const handleUpdateSession = async (next: GameSession) => {
    await storage.sessions.save(next);
  };

  const handleFinishGame = async (completed: GameSession) => {
    await storage.sessions.save(completed);
    setJustFinished(completed);
  };

  const handleAbandonGame = async (sessionId: string) => {
    await storage.sessions.delete(sessionId);
  };

  const handlePlayAgain = async () => {
    if (!justFinished) return;
    const now = new Date().toISOString();
    const cleanedModeConfig = { ...justFinished.modeConfig };
    delete cleanedModeConfig.draftScores;
    const rematch: GameSession = {
      ...justFinished,
      id: crypto.randomUUID(),
      status: 'active',
      modeConfig: cleanedModeConfig,
      entries: [],
      winnerIds: [],
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    };
    setJustFinished(null);
    await storage.sessions.save(rematch);
  };

  if (justFinished) {
    return (
      <GameSummary
        session={justFinished}
        onPlayAgain={() => void handlePlayAgain()}
        onNewGame={() => setJustFinished(null)}
      />
    );
  }

  if (activeSession) {
    const plugin = gameModeRegistry.getOrDefault(activeSession.gameModeId);
    const Scoreboard = plugin.ScoreboardComponent ?? ActiveScoreboard;
    return (
      <Scoreboard
        session={activeSession}
        onUpdateSession={handleUpdateSession}
        onFinishGame={handleFinishGame}
        onAbandonGame={handleAbandonGame}
      />
    );
  }

  return <NewGameSetup onStartGame={handleStartGame} />;
}
