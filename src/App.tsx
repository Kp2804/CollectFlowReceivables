import { AppProvider, useApp } from './store'
import { Shell } from './components/Shell'
import { InvoiceDrawer, DraftModal, ScheduleModal } from './components/invoice'
import { AddInvoiceModal, ImportModal } from './components/importer'
import Overview from './pages/Overview'
import Invoices from './pages/Invoices'
import Projects from './pages/Projects'
import Customers from './pages/Customers'
import Followups from './pages/Followups'
import Retainage from './pages/Retainage'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

function Router() {
  const { route } = useApp()
  const P = { overview: Overview, invoices: Invoices, projects: Projects, customers: Customers, followups: Followups, retainage: Retainage, reports: Reports, settings: Settings }[route.page]
  return <P key={route.nonce} />
}

export default function App() {
  return (
    <AppProvider>
      <Shell><Router /></Shell>
      <InvoiceDrawer />
      <DraftModal />
      <ScheduleModal />
      <ImportModal />
      <AddInvoiceModal />
    </AppProvider>
  )
}
