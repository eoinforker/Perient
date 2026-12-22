import { Check, ChevronRight, Compass, FolderOpen, GitBranch } from 'lucide-react'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { useTranslate } from '@/i18n/use-translate'
import { getRepoHostIdentity } from '../../../../shared/repository/repo-host-identity'
import type { Repo } from '../../../../shared/repository/repo-types'
import { OnboardingOptionIcon, OnboardingOptionRow } from './OnboardingOptionRow'

const SHOWN_PROJECTS = 3

export function OnboardingProjectStep({
  project,
  projects,
  adding,
  onPick,
  onOpenFolder,
  onAddOther
}: {
  project: Repo | null
  projects: readonly Repo[]
  adding: boolean
  onPick: (project: Repo | null) => void
  onOpenFolder: () => void
  onAddOther: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const shown = projects.slice(0, SHOWN_PROJECTS)
  if (project && !shown.includes(project)) {
    shown.push(project)
  }
  const next = <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
  return (
    <div className="space-y-2">
      {shown.map((entry) => (
        <OnboardingOptionRow
          key={getRepoHostIdentity(entry)}
          disabled={adding}
          picture={
            <OnboardingOptionIcon>
              <FolderOpen />
            </OnboardingOptionIcon>
          }
          title={entry.displayName}
          detail={<span className="block truncate font-mono">{entry.path}</span>}
          trailing={entry === project ? <Check className="size-4 shrink-0" /> : next}
          onClick={() => onPick(entry)}
        />
      ))}
      <OnboardingOptionRow
        disabled={adding}
        picture={
          <OnboardingOptionIcon>
            {adding ? <LoadingSpinner /> : <FolderOpen />}
          </OnboardingOptionIcon>
        }
        title={t('components.onboarding.project.openFolder', 'Open a folder')}
        detail={t(
          'components.onboarding.project.openFolderDetail',
          'A repo or any folder on this computer'
        )}
        trailing={next}
        onClick={onOpenFolder}
      />
      <OnboardingOptionRow
        disabled={adding}
        picture={
          <OnboardingOptionIcon>
            <GitBranch />
          </OnboardingOptionIcon>
        }
        title={t('components.onboarding.project.clone', 'Clone or connect')}
        detail={t(
          'components.onboarding.project.cloneDetail',
          'From GitHub, a link, or another computer'
        )}
        trailing={next}
        onClick={onAddOther}
      />
      <OnboardingOptionRow
        disabled={adding}
        picture={
          <OnboardingOptionIcon>
            <Compass />
          </OnboardingOptionIcon>
        }
        title={t('components.onboarding.project.fresh', 'Start from nothing')}
        detail={t(
          'components.onboarding.project.freshDetail',
          'Try it in an empty folder and add your project later'
        )}
        trailing={next}
        onClick={() => onPick(null)}
      />
    </div>
  )
}
