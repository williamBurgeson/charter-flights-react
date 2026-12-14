import { useEffect, useState } from 'react'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import List from '@mui/material/List'
import ListSubheader from '@mui/material/ListSubheader'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Checkbox from '@mui/material/Checkbox'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useContinents } from '../../hooks/data/useContinents'
import { useTerritories } from '../../hooks/data/useTerritories'
import type { Continent, ContinentCode } from '../../models/continent.model'
import type { Territory } from '../../models/territory.model'
import './AirportsByTerritoryFilterComponent.css'

// The accordion sections; only one is open at a time
type Section = 'nameOrCode' | 'continents' | 'countries'

type CodeAndName = { code: string; name: string }

const byName = (a: CodeAndName, b: CodeAndName) => a.name.localeCompare(b.name)

// Text for a section title: the names of the chosen items, or nothing
function describeChosen(chosenCodes: Set<string>, items: CodeAndName[]): string {
  const names = items.filter((i) => chosenCodes.has(i.code)).map((i) => i.name)
  return names.length ? `: ${names.join(', ')}` : ''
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

export default function AirportsByTerritoryFilterComponent() {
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
  const [nameOrCode, setNameOrCode] = useState('')
  const [continentCodes, setContinentCodes] = useState<Set<string>>(new Set())
  // One set for countries and territories: an item listed under two
  // continents (e.g. Turkey) shows as ticked in both places
  const [countryCodes, setCountryCodes] = useState<Set<string>>(new Set())

  const handleSectionChange = (section: Section) => (_: unknown, isExpanded: boolean) => {
    setOpenSection(isExpanded ? section : false)
  }

  // Wired up in the next step: write the filter to the url and show Results
  const handleSearch = () => {}

  const trimmedNameOrCode = nameOrCode.trim()

  return (
    <div className="airports-by-territory-filter search-filter">
      <div className="search-filter-actions">
        <Button variant="contained" size="small" onClick={handleSearch}>Search</Button>
      </div>

      <div className="search-filter-sections">
        <Accordion disableGutters expanded={openSection === 'nameOrCode'} onChange={handleSectionChange('nameOrCode')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography noWrap>Name or code{trimmedNameOrCode ? `: ${trimmedNameOrCode}` : ''}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TextField fullWidth size="small" placeholder="e.g. Heathrow or LHR"
              value={nameOrCode} onChange={(e) => setNameOrCode(e.target.value)} />
          </AccordionDetails>
        </Accordion>

        <Accordion disableGutters className="search-filter-list-section"
          expanded={openSection === 'continents'} onChange={handleSectionChange('continents')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography noWrap>Continents{describeChosen(continentCodes, continents)}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <List dense disablePadding>
              {continents.map((c) => (
                <ListItemButton key={c.code} onClick={() => setContinentCodes(toggleCode(continentCodes, c.code))}>
                  <ListItemIcon className="search-filter-checkbox">
                    <Checkbox size="small" edge="start" tabIndex={-1} disableRipple checked={continentCodes.has(c.code)} />
                  </ListItemIcon>
                  <ListItemText primary={c.name} />
                </ListItemButton>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>

        <Accordion disableGutters className="search-filter-list-section"
          expanded={openSection === 'countries'} onChange={handleSectionChange('countries')}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography noWrap>Countries and territories{describeChosen(countryCodes, territories)}</Typography>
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
                        <ListItemButton key={t.code} className="search-filter-group-item"
                          onClick={() => setCountryCodes(toggleCode(countryCodes, t.code))}>
                          <ListItemIcon className="search-filter-checkbox">
                            <Checkbox size="small" edge="start" tabIndex={-1} disableRipple checked={countryCodes.has(t.code)} />
                          </ListItemIcon>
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
