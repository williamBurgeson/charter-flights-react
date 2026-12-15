import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { currentPageVisitState } from '../../utils/page-visit'
import { splitCodes, toQueryString } from '../../utils/query-string-utils'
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

// A copy of the set with the code added, or removed if it was already there
function toggleCode(codes: Set<string>, code: string): Set<string> {
  const next = new Set(codes)
  if (next.has(code)) {
    next.delete(code)
  } else {
    next.add(code)
  }
  return next
}

// Set a value in the url, or remove it if blank
function setOrDelete(searchParams: URLSearchParams, name: string, value: string) {
  if (value) {
    searchParams.set(name, value)
  } else {
    searchParams.delete(name)
  }
}

type Props = {
  // Called after Search has written the filter to the url, e.g. to show Results
  onSearch?: () => void
}

export default function AirportsByTerritoryFilterComponent({ onSearch }: Props) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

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

  const [openSection, setOpenSection] = useState<Section | false>('nameOrCode')
  // The draft filter: starts from the filter last searched (in the url) and is
  // only written back to the url by Search. The parent keeps this component
  // mounted while Results is showing, so a draft survives switching tabs.
  const [nameOrCode, setNameOrCode] = useState(() => searchParams.get('q') ?? '')
  const [continentCodes, setContinentCodes] = useState(() => new Set(splitCodes(searchParams.get('continents') ?? '')))
  // One set for countries and territories: an item listed under two
  // continents (e.g. Turkey) shows as ticked in both places
  const [countryCodes, setCountryCodes] = useState(() => new Set(splitCodes(searchParams.get('countries') ?? '')))

  const handleSectionChange = (section: Section) => (_: unknown, isExpanded: boolean) => {
    setOpenSection(isExpanded ? section : false)
  }

  // Write the filter to the url (?q=&continents=EU,AF&countries=FR,UK), keeping
  // the sort, and go back to the first page; a new history entry, so Back
  // returns to the previous search. Then let the parent show the results.
  const handleSearch = () => {
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'q', nameOrCode.trim())
    setOrDelete(next, 'continents', [...continentCodes].sort().join(','))
    setOrDelete(next, 'countries', [...countryCodes].sort().join(','))
    next.delete('page')
    navigate({ search: toQueryString(next) }, { state: currentPageVisitState() })
    onSearch?.()
  }

  const trimmedNameOrCode = nameOrCode.trim()

  return (
    <div className="airports-by-territory-filter search-filter">
      <div className="search-filter-actions">
        <Button variant="contained" size="small" onClick={handleSearch}>Search</Button>
      </div>

      <div className="search-filter-sections">
        <Accordion disableGutters expanded={openSection === 'nameOrCode'} onChange={handleSectionChange('nameOrCode')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <SectionTitle label="Name or code" chosen={trimmedNameOrCode ? [trimmedNameOrCode] : []} />
          </AccordionSummary>
          <AccordionDetails>
            <TextField fullWidth size="small" placeholder="e.g. Heathrow or LHR"
              value={nameOrCode} onChange={(e) => setNameOrCode(e.target.value)} />
          </AccordionDetails>
        </Accordion>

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
                  onClick={() => setContinentCodes((prev) => toggleCode(prev, c.code))}>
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
                          onClick={() => setCountryCodes((prev) => toggleCode(prev, t.code))}>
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
