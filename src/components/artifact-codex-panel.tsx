import { BookMarked, Check, Sparkles } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  ARTIFACT_CODEX,
  saveArtifactCodexState,
  type ArtifactCodexState,
  type ArtifactContext,
  type ArtifactId,
} from '@/src/lib/artifact-codex';
import type { ActionResult, GameAction } from '@/src/lib/game-actions';

export function ArtifactCodexPanel({
  codex,
  onCodexChange,
  ctx,
  act,
  busy,
  notify,
  onSound,
}: {
  codex: ArtifactCodexState;
  onCodexChange: (next: ArtifactCodexState) => void;
  ctx: ArtifactContext;
  act: (action: GameAction) => Promise<ActionResult | null>;
  busy: boolean;
  notify: (msg: string) => void;
  onSound: (kind: 'victory' | 'ui') => void;
}) {
  const claimedSet = new Set(codex.claimedIds);
  const unlockedCount = ARTIFACT_CODEX.filter((a) => claimedSet.has(a.id)).length;

  const handleClaim = async (id: ArtifactId) => {
    if (busy || claimedSet.has(id)) return;
    const res = await act({ type: 'artifact-claim', id });
    if (res) {
      const next: ArtifactCodexState = {
        claimedIds: [...codex.claimedIds, id],
      };
      onCodexChange(next);
      saveArtifactCodexState(next);
      onSound('victory');
      if (res.message) notify(res.message);
    }
  };

  return (
    <section className="codex-panel" aria-label="Codex des artefacts anciens">
      <div className="codex-head">
        <div>
          <span className="codex-kicker">
            <BookMarked size={13} />
            Reliques Passives Permanentes
          </span>
          <h3>Codex des Artefacts</h3>
          <p>
            Débloquez des reliques anciennes au fil de vos victoires pour cumuler
            des bonus d’équipe permanents.
          </p>
        </div>
        <div className="codex-count">
          <strong>
            {unlockedCount}/{ARTIFACT_CODEX.length}
          </strong>
          <small>activés</small>
        </div>
      </div>

      <div className="codex-grid">
        {ARTIFACT_CODEX.map((art) => {
          const prog = art.progress(ctx);
          const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
          const isClaimed = claimedSet.has(art.id);
          const isReady = !isClaimed && prog.current >= prog.target;
          const rarityClass =
            art.rarity === 'Mythique'
              ? 'mythic'
              : art.rarity === 'Épique'
                ? 'epic'
                : 'rare';
          return (
            <div
              key={art.id}
              className={`codex-card rarity-${rarityClass} ${isClaimed ? 'is-claimed' : isReady ? 'is-ready' : ''}`}
            >
              <div className="codex-card-top">
                <div className="codex-seal" aria-hidden="true">
                  {art.kanji}
                </div>
                <div className="codex-info">
                  <span className="codex-rarity">{art.rarity}</span>
                  <strong>{art.name}</strong>
                  <small className="codex-effect">{art.effectLabel}</small>
                </div>
              </div>

              <div className="codex-req">
                <span>{art.requirementLabel}</span>
                <strong>
                  {prog.current}/{prog.target}
                </strong>
              </div>
              <div className="codex-track" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
              </div>

              {isClaimed ? (
                <div className="codex-claimed-tag">
                  <Check size={12} />
                  Actif en permanence
                </div>
              ) : isReady ? (
                <Button
                  size="sm"
                  className="codex-claim-btn"
                  disabled={busy}
                  onClick={() => void handleClaim(art.id)}
                >
                  <Sparkles size={12} />
                  Activer (+{art.gemsReward} gemmes)
                </Button>
              ) : (
                <div className="codex-locked-tag">+{art.gemsReward} gemmes à la découverte</div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
