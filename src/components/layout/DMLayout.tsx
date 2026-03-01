import { Outlet } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'

export default function DMLayout() {
  return (
    <div className="dm-layout">
      <Header />
      <div className="dm-layout-body">
        <Sidebar />
        <main className="dm-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
