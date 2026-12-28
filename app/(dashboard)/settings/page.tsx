import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { mockUserProfile } from '@/lib/mock-data';

export const metadata: Metadata = { title: 'Settings' };

type SettingsSectionProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

function SettingsSection({ title, description, children }: SettingsSectionProps): React.JSX.Element {
  return (
    <Card>
      <div className="mb-5">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">{description}</p>
      </div>
      {children}
    </Card>
  );
}

export default function SettingsPage(): React.JSX.Element {
  const user = mockUserProfile;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your account preferences and privacy." />

      {/* Profile settings */}
      <SettingsSection title="Profile" description="Update your display name, bio, and timezone.">
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              defaultValue={user.displayName}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Username
            </label>
            <div className="flex items-center">
              <span className="h-10 px-3 flex items-center bg-[var(--bg-secondary)] border border-r-0 border-[var(--border-default)] rounded-l-lg text-sm text-[var(--text-muted)]">
                dsa-streak.app/u/
              </span>
              <input
                type="text"
                defaultValue={user.username}
                className="flex-1 h-10 px-3 rounded-r-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Bio
            </label>
            <textarea
              defaultValue={user.bio}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-brand-500/50 transition-colors resize-none"
              placeholder="Tell people about your coding journey…"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Timezone
            </label>
            <select
              defaultValue={user.timezone}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-brand-500/50 transition-colors"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
              <option value="America/New_York">America/New_York (EST/EDT)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="Asia/Tokyo">Asia/Tokyo (JST, UTC+9)</option>
            </select>
          </div>

          <Button variant="primary" size="md">Save Changes</Button>
        </div>
      </SettingsSection>

      {/* Privacy */}
      <SettingsSection title="Privacy" description="Control who can see your activity and profile.">
        <div className="space-y-4 max-w-md">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">Public Profile</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                Allow anyone to view your streak, heatmap, and platform stats at <code className="text-brand-400">/u/{user.username}</code>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={user.isPublic}
              className={[
                'relative flex-shrink-0 h-6 w-11 rounded-full transition-colors duration-200',
                user.isPublic ? 'bg-brand-500' : 'bg-[var(--bg-hover)] border border-[var(--border-default)]',
              ].join(' ')}
            >
              <span
                className={[
                  'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200',
                  user.isPublic ? 'translate-x-5' : 'translate-x-0',
                ].join(' ')}
              />
            </button>
          </div>
        </div>
      </SettingsSection>

      {/* Account */}
      <SettingsSection title="Account" description="Email, password, and account management.">
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email</label>
            <input
              type="email"
              defaultValue="karthik@example.com"
              disabled
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-default)] text-sm text-[var(--text-muted)] cursor-not-allowed"
            />
            <p className="text-xs text-[var(--text-muted)] mt-1">Email changes require re-verification.</p>
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" size="md">Change Password</Button>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <Button variant="danger" size="md">Delete Account</Button>
            <p className="text-xs text-[var(--text-muted)] mt-2">
              This permanently deletes all your data and cannot be undone.
            </p>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
