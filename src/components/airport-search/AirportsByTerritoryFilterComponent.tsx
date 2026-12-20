import { useEffect, useState } from 'react'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import { blue } from '@mui/material/colors'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import List from '@mui/material/List'
import ListSubheader from '@mui/material/ListSubheader'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useContinents } from '../../hooks/data/useContinents'
import { useTerritories } from '../../hooks/data/useTerritories'
import type { Continent, ContinentCode } from '../../models/continent.model'
import type { Territory } from '../../models/territory.model'
import './AirportsByTerritoryFilterComponent.css'

// The accordion sections; only one is open at a time
type Section = 'nameOrCode' | 'continents' | 'countries'

type CodeAndName = { code: string; name: string }

// Chosen items are shown in the theme's primary colour with white text,
// rather than with a checkbox (the same colour as the Search button)
const chosenItemSx = {
  '&.Mui-selected': { bgcolor: 'primary.main', color: 'primary.contrastText' },
  '&.Mui-selected:hover': { bgcolor: 'primary.dark' },
}

const byName = (a: CodeAndName, b: CodeAndName) => a.name.localeCompare(b.name)

// The names of the chosen items, for a section title
function namesOfChosen(chosenCodes: Set<string>, items: CodeAndName[]): string[] {
  return items.filter((i) => chosenCodes.has(i.code)).map((i) => i.name)
}

// The tooltip as a pale blue card (matching the blue of the chosen items),
// with an arrow pointing at the title
const tooltipCardSlotProps = {
  tooltip: {
    sx: {
      bgcolor: blue[50],
      color: blue[900],
      border: `1px solid ${blue[200]}`,
      boxShadow: 2,
      fontSize: '0.85rem',
      padding: '0.5rem 0.75rem',
    },
  },
  arrow: {
    sx: {
      color: blue[50],
      '&::before': { border: `1px solid ${blue[200]}` },
    },
  },
}

// A section title, e.g. "Continents: Europe, Africa", on one line and cut short
// with an ellipsis if needed. When something is chosen, a tooltip shows the
// label with the chosen names on separate lines, on hover, or on a long press
// on a touch screen.
function SectionTitle({ label, chosen }: { label: string; chosen: string[] }) {
  const title = chosen.length ? `${label}: ${chosen.join(', ')}` : label
  const tooltip = chosen.length ? (
    <>
      <strong>{label}</strong>
      {chosen.map((name) => <div key={name} className="search-filter-tooltip-item">{name}</div>)}
    </>
  ) : ''

  return (
    <Tooltip title={tooltip} arrow slotProps={tooltipCardSlotProps}>
      <Typography noWrap>{title}</Typography>
    </Tooltip>
  )
}

// A copy of the list with the code added, or removed if it was already there
function toggleCode(codes: string[], code: string): string[] {
  if (codes.includes(code)) {
    return codes.filter((c) => c !== code)
  }
  return [...codes, code]
}

// What the filter is set to. Continents and countries add together (a union)
export type TerritoryFilter = {
  nameOrCode: string
  continentCodes: string[]
  // Countries and territories in one list: an item listed under two
  // continents (e.g. Turkey) shows as chosen in both places
  countryCodes: string[]
}

type Props = {
  // What to show as chosen; the host owns it
  value: TerritoryFilter
  // Each keystroke or click, with the whole filter as it would be after it
  onChange: (value: TerritoryFilter) => void
  // The Search button was clicked. The button only shows if this is given:
  // a host searching on several filters at once has its own button
  onSearch?: () => void
  // Whether to show the name or code section (default true). A host that
  // leaves it out should keep value.nameOrCode blank
  showNameOrCode?: boolean
}

// Choosing airports by name or code, continents, and countries or territories.
// A controlled component: it shows the value it is given and reports changes;
// the host decides when to search and whether to keep the filter in the url.
export default function AirportsByTerritoryFilterComponent({ value, onChange, onSearch, showNameOrCode = true }: Props) {
  const { getAll: getAllContinents } = useContinents()
  const { getAll: getAllTerritories } = useTerritories()
  const [continents, setContinents] = useState<Continent[]>([])
  const [territories, setTerritories] = useState<Territory[]>([])

  useEffect(() => {
    const load = async () => {
      setContinents([...(await getAllContinents())].sort(byName))
      setTerritories([...(await getAllTerritories())].sort(byName))
    }
    load()
  }, [getAllContinents, getAllTerritories])

  // Which accordion section is open: display state, so it stays in here.
  // Without the name or code section, all start closed
  const [openSection, setOpenSection] = useState<Section | false>(showNameOrCode ? 'nameOrCode' : false)

  const handleSectionChange = (section: Section) => (_: unknown, isExpanded: boolean) => {
    setOpenSection(isExpanded ? section : false)
  }

  // Sets, for looking up whether each listed item is chosen
  const continentCodes = new Set(value.continentCodes)
  const countryCodes = new Set(value.countryCodes)

  const trimmedNameOrCode = value.nameOrCode.trim()

  // Clear empties the filter but doesn't search: like any other change, it
  // only takes effect when the host searches
  const isEmpty = trimmedNameOrCode === '' && value.continentCodes.length === 0 && value.countryCodes.length === 0
  const handleClear = () => {
    onChange({ nameOrCode: '', continentCodes: [], countryCodes: [] })
  }

  return (
    <div className="airports-by-territory-filter search-filter">
      <div className="search-filter-actions">
        <Button size="small" disabled={isEmpty} onClick={handleClear}>Clear</Button>
        {onSearch &&
          <Button variant="contained" size="small" onClick={onSearch}>Search</Button>
        }
      </div>

      <div className="search-filter-sections">
        {showNameOrCode &&
          <Accordion disableGutters expanded={openSection === 'nameOrCode'} onChange={handleSectionChange('nameOrCode')}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <SectionTitle label="Name or code" chosen={trimmedNameOrCode ? [trimmedNameOrCode] : []} />
            </AccordionSummary>
            <AccordionDetails>
              <TextField fullWidth size="small" placeholder="e.g. Heathrow or LHR"
                value={value.nameOrCode} onChange={(e) => onChange({ ...value, nameOrCode: e.target.value })} />
            </AccordionDetails>
          </Accordion>
        }

        <Accordion disableGutters className="search-filter-list-section"
          expanded={openSection === 'continents'} onChange={handleSectionChange('continents')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <SectionTitle label="Continents" chosen={namesOfChosen(continentCodes, continents)} />
          </AccordionSummary>
          <AccordionDetails>
            <List dense disablePadding>
              {continents.map((c) => (
                <ListItemButton key={c.code} sx={chosenItemSx}
                  selected={continentCodes.has(c.code)} aria-pressed={continentCodes.has(c.code)}
                  onClick={() => onChange({ ...value, continentCodes: toggleCode(value.continentCodes, c.code) })}>
                  <ListItemText primary={c.name} />
                </ListItemButton>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>

        <Accordion disableGutters className="search-filter-list-section"
          expanded={openSection === 'countries'} onChange={handleSectionChange('countries')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <SectionTitle label="Countries and territories" chosen={namesOfChosen(countryCodes, territories)} />
          </AccordionSummary>
          <AccordionDetails>
            {/* grouped by continent; an item with two continents appears under both */}
            <List dense disablePadding>
              {continents.map((continent) => (
                <li key={continent.code}>
                  <ul className="search-filter-group">
                    <ListSubheader className="search-filter-group-heading">{continent.name}</ListSubheader>
                    {territories
                      .filter((t) => t.continents?.includes(continent.code as ContinentCode))
                      .map((t) => (
                        <ListItemButton key={t.code} className="search-filter-group-item" sx={chosenItemSx}
                          selected={countryCodes.has(t.code)} aria-pressed={countryCodes.has(t.code)}
                          onClick={() => onChange({ ...value, countryCodes: toggleCode(value.countryCodes, t.code) })}>
                          <ListItemText primary={t.name} />
                        </ListItemButton>
                      ))}
                  </ul>
                </li>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>
      </div>
    </div>
  )
}
