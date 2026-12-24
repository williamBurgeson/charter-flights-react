import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { newPageVisitState } from '../utils/page-visit'

// Router paths: BrowserRouter's basename adds the site prefix (e.g. /charter-flights-react/)
const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/map', label: 'Map' },
  { to: '/airports', label: 'Airports' },
  { to: '/flight-search?asOf=now&page=1&pageSize=6', label: 'Flight Search' },
  { to: '/book-flight', label: 'Book a Flight' },
  { to: '/flight-route', label: 'Flight Animation' },
  { to: '/acknowledgements', label: 'Acknowledgements' },
  // Test entries, hidden for now
  // { to: '/settings', label: 'Settings' },
  // { to: '/empty', label: 'Empty' },
]

export default function LeftNavMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const drawerWidth = 260
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))

  const variant = isDesktop ? 'permanent' : 'temporary'
  const navigate = useNavigate()

  // Each menu click starts a new page visit, which AppRouter uses to mount the
  // page fresh, even if it is the page already showing (see page-visit.ts).
  // Stamped at click time, so clicking the same item twice gives two stamps.
  // Ctrl/Shift/middle clicks are left to the link (open in new tab etc.).
  const handleMenuClick = (e: React.MouseEvent, to: string) => {
    onClose()
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
      return
    }
    e.preventDefault()
    navigate(to, { state: newPageVisitState() })
  }

  return (
    <Drawer
      variant={variant}
      open={isDesktop ? true : open}
      onClose={onClose}
      ModalProps={isDesktop ? undefined : { keepMounted: true }}
      sx={{
        // Prevent horizontal scrollbar by hiding x-overflow on the drawer paper.
        '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box', overflowX: 'hidden' },
      }}
    >
      <Box sx={{ width: drawerWidth }} role="presentation">
        <Box sx={{ p: 2, fontWeight: 'bold', overflowX: 'hidden' }}>App Menu</Box>
        <Divider />
        <List>
          {NAV_ITEMS.map((it) => (
            <ListItem key={it.to} disablePadding>
              <ListItemButton component={RouterLink} to={it.to} onClick={(e: React.MouseEvent) => handleMenuClick(e, it.to)}>
                <ListItemText primary={it.label} primaryTypographyProps={{ noWrap: true }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>
    </Drawer>
  )
}
