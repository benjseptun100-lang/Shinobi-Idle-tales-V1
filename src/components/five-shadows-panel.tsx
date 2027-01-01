import { Check, Shield, Sparkles, Swords } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import type { Ninja } from '@/src/lib/game';
import {
  getDailyShadowBoss,
  getShadowEffectivePower,
  saveFiveShadowsProgress,
  type FiveShadowsProgress,
} from '@/src/lib/five-shadows';
import type { ActionResult, GameAction } from '@/src/lib/game-actions';

export function FiveShadowsPanel({
  team,
  teamPower,
  progress,
  onProgressChange,
  act,
  busy,
  notify,
  onSound,
}: {
  team: Ninja[];
  teamPower: number;
  progress: FiveShadowsProgress;
  onProgressChange: (next: FiveShadowsProgress) => void;
  act: (action: GameAction) => Promise<ActionResult | null>;
  busy: boolean;
  notify: (msg: string) => void;
  onSound: (kind: 'victory' | 'ui') => void;
}) {
  const { boss, nextBoss } = getDailyShadowBoss(progress.dayKey);
  const { effectivePower, hasWeaknessBonus } = getShadowEffectivePower(
    teamPower,
    team.map((n) => n.element),
    boss
  );

  const handleChallenge = async (tier: 1 | 2 | 3) => {
    if (busy || progress.claimedTiers.includes(tier)) return;
    const tierDef = boss.tiers.find((t) => t.tier === tier);
    if (!tierDef) return;
    if (effectivePower < tierDef.requiredPower) {
      notify(
        `Puissance insuffisante (${effectivePower.toLocaleString('fr-FR')} / ${tierDef.requiredPower.toLocaleString('fr-FR')}).`
      );
      return;
    }
    const res = await act({ type: 'five-shadows-claim', bossId: boss.id, tier });
    if (res) {
      const next: FiveShadowsProgress = {
        ...progress,
        claimedTiers: [...progress.claimedTiers, tier],
        totalCleared: progress.totalCleared + 1,
      };
      onProgressChange(next);
      saveFiveShadowsProgress(next);
      onSound('victory');
      if (res.message) notify(res.message);
    }
  };

  return (
    <section
      className={`five-shadows-panel tone-${boss.tone}`}
      aria-label="Boss quotidiens des 5 Ombres"
    >
      <div className="fs-head">
        <div className="fs-seal" aria-hidden="true">
          <span>{boss.kanji}</span>
        </div>
        <div className="fs-head-copy">
          <span className="fs-kicker">
            <Swords size={12} />
            Rotation quotidienne · Les 5 Ombres
          </span>
          <h3>
            {boss.name} · {boss.title}
          </h3>
          <p>{boss.modifier}</p>
        </div>
        <div className="fs-power-box">
          <small>Puissance effective</small>
          <strong>{effectivePower.toLocaleString('fr-FR')}</strong>
          <span className={hasWeaknessBonus ? 'is-active' : ''}>
            {hasWeaknessBonus
              ? `Bonus ${boss.weakness} +35 %`
              : `Faiblesse : ${boss.weakness}`}
          </span>
        </div>
      </div>

      <div className="fs-tiers">
        {boss.tiers.map((t) => {
          const cleared = progress.claimedTiers.includes(t.tier);
          const canBeat = effectivePower >= t.requiredPower;
          return (
            <div
              key={t.tier}
              className={`fs-tier-card ${cleared ? 'is-done' : canBeat ? 'is-ready' : ''}`}
            >
              <div className="fs-tier-top">
                <strong>
                  Palier {t.tier} · {t.label}
                </strong>
                <span>Req. {t.requiredPower.toLocaleString('fr-FR')}</span>
              </div>
              <div className="fs-rewards">
                <span>+{t.gems} gemmes</span>
                <span>+{t.gold.toLocaleString('fr-FR')} ryō</span>
                <span>+{t.chakra} chakra</span>
                <span>+{t.medals} médaille{t.medals > 1 ? 's' : ''}</span>
              </div>
              <Button
                size="sm"
                variant={cleared ? 'outline' : canBeat ? 'default' : 'outline'}
                disabled={busy || cleared || !canBeat}
                onClick={() => void handleChallenge(t.tier)}
              >
                {cleared ? (
                  <>
                    <Check size={13} />
                    Vaincu
                  </>
                ) : canBeat ? (
                  <>
                    <Sparkles size={13} />
                    Affronter
                  </>
                ) : (
                  <>
                    <Shield size={13} />
                    Puissance requise
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="fs-footer">
        <span>
          Demain : <strong>{nextBoss.kanji} {nextBoss.name}</strong> ({nextBoss.title})
        </span>
        <span>Total vaincus : {progress.totalCleared}</span>
      </div>
    </section>
  );
}
