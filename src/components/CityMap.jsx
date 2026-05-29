import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import 'leaflet/dist/leaflet.css'

const DEFAULT_CITIES = [
  { id: 'mumbai',   name: 'Mumbai',   country: 'India',    position: [19.0760, 72.8777], risk: 'critical', score: 78 },
  { id: 'cairo',    name: 'Cairo',    country: 'Egypt',    position: [30.0444, 31.2357], risk: 'critical', score: 82 },
  { id: 'karachi',  name: 'Karachi',  country: 'Pakistan', position: [24.8607, 67.0011], risk: 'high',     score: 74 },
  { id: 'lagos',    name: 'Lagos',    country: 'Nigeria',  position: [6.5244,  3.3792 ], risk: 'high',     score: 68 },
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey',   position: [41.0082, 28.9784], risk: 'moderate', score: 53 },
]

const colors = {
  critical: '#EF4444', high: '#F59E0B', moderate: '#00E5C3', low: '#22C55E'
}

export default function CityMap({ cities }) {
  const navigate = useNavigate()
  const displayCities = cities ?? DEFAULT_CITIES

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full rounded-2xl overflow-hidden">
      <MapContainer
        center={[20, 20]}
        zoom={2}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ background: '#08111F', height: '100%', minHeight: '420px' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {displayCities.map((city) => {
          const pos = city.position ?? [city.lat, city.lng]
          const col = colors[city.risk] ?? '#00E5C3'
          return (
            <CircleMarker
              key={city.id}
              center={pos}
              radius={14}
              pathOptions={{ color: col, fillColor: col, fillOpacity: 0.75, weight: 2 }}
              eventHandlers={{ click: () => navigate(`/city/${city.id}`) }}
            >
              <Tooltip direction="top" offset={[0, -12]} opacity={1}>
                <div style={{ background: '#08111F', color: 'white', padding: '8px 12px', borderRadius: '10px', border: `1px solid ${col}40`, minWidth: 130 }}>
                  <strong style={{ color: '#E4EEF8' }}>{city.name}</strong><br />
                  <span style={{ color: '#4A6080', fontSize: 11 }}>{city.country}</span><br />
                  <span style={{ color: col, fontWeight: 'bold' }}>Risk: {city.score}</span>
                  <span style={{ color: '#4A6080', fontSize: 10 }}> · {city.risk}</span>
                </div>
              </Tooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </motion.div>
  )
}
