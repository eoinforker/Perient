import { useTranslate } from '@/i18n/use-translate'
import { BotSharedLinksList } from '../../bots/sharing/BotSharedLinksList'
import { SkillSharedLinksView } from '../../skills/sharing/SkillSharedLinksView'
import { useOwnedSkillShares } from '../../skills/sharing/use-owned-skill-shares'
import { useCerudenCloudOffered } from '../../bots/ceruden-cloud-signed-out'
import { useBotsEnabled } from '@/lib/bot-catalog'
import { useCerudenTeamFeatureBlocked } from '@/lib/ceruden-team-policy'
import { CERUDEN_CLOUD_TEAM_POLICY_FLAGS } from '../../../../../shared/ceruden-profiles/ceruden-cloud-team-policy'
import { appStoreActions } from '@/store/actions'
import { Button } from '../../ui/button'

/** Settings → Shared links: every link the owner published, bots beside skills. */
export function SharedLinksSettingsPane(): React.JSX.Element {
  const t = useTranslate()
  return useCerudenCloudOffered() ? (
    <SharedLinks />
  ) : (
    <p className="rounded-lg border border-border px-4 py-3 text-sm text-muted-foreground">
      {t(
        'settings.sharedLinks.notOpenYet',
        "Sharing isn't open yet. Public links need a Ceruden account, and accounts are coming later."
      )}
    </p>
  )
}

function SharedLinks(): React.JSX.Element {
  const t = useTranslate()
  const skillShares = useOwnedSkillShares()
  const botsEnabled = useBotsEnabled()
  const teamBlocked = useCerudenTeamFeatureBlocked(CERUDEN_CLOUD_TEAM_POLICY_FLAGS.bots)
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">
          {t('settings.sharedLinks.bots', 'Bots')}
        </h3>
        {botsEnabled ? (
          <BotSharedLinksList />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {teamBlocked
                ? t('settings.bots.teamDisabled', 'Bots are turned off by your team.')
                : t(
                    'settings.sharedLinks.botsOff',
                    'Turn on bots to see the bot links you’ve published.'
                  )}
            </p>
            {teamBlocked ? null : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => appStoreActions.openSettingsTarget({ pane: 'bots', repoId: null })}
              >
                {t('settings.sharedLinks.openBots', 'Open Bots')}
              </Button>
            )}
          </div>
        )}
      </section>
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">
          {t('settings.sharedLinks.skills', 'Skills')}
        </h3>
        <SkillSharedLinksView query="" shares={skillShares} bounded />
      </section>
    </div>
  )
}
