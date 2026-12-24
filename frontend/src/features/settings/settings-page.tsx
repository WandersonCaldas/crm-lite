import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Page } from '@/components/page'
import { useFilters } from '@/lib/hooks'
import { useMe } from '@/lib/query'
import { CompanyTab } from './company-tab'
import { ProfileTab } from './profile-tab'
import { StagesTab } from './stages-tab'
import { UsersTab } from './users-tab'

export default function SettingsPage() {
  const { data: me } = useMe()
  const { filters, setFilter } = useFilters(['aba'])
  if (!me) return null
  const admin = me.role === 'Admin'
  return (
    <Page title="Configurações">
      <Tabs value={filters.aba || 'perfil'} onValueChange={(value) => setFilter('aba', value)} className="gap-5">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0">
          {[
            ['perfil', 'Seu perfil'],
            ...(admin
              ? [
                  ['empresa', 'Empresa'],
                  ['equipe', 'Equipe'],
                  ['funil', 'Etapas do funil'],
                ]
              : []),
          ].map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-11 flex-none rounded-b-none border-0 px-4 font-semibold text-muted-foreground data-[state=active]:bg-brand data-[state=active]:text-brand-foreground data-[state=active]:shadow-none dark:data-[state=active]:bg-brand dark:data-[state=active]:text-brand-foreground"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="perfil">
          <ProfileTab me={me} />
        </TabsContent>
        {admin && (
          <>
            <TabsContent value="empresa">
              <CompanyTab />
            </TabsContent>
            <TabsContent value="equipe">
              <UsersTab me={me} />
            </TabsContent>
            <TabsContent value="funil">
              <StagesTab />
            </TabsContent>
          </>
        )}
      </Tabs>
    </Page>
  )
}
