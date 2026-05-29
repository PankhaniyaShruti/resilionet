import { motion } from 'framer-motion'
import {
  Globe,
  AlertTriangle,
  Zap,
  TrendingUp,
  Activity,
  RefreshCw
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

import StatCard from '../components/StatCard'
import PageHeader from '../components/PageHeader'
import CityMap from '../components/CityMap'

import {
  fetchWeather,
  computeRiskScores,
  getRiskLevel,
  fetchWorldBankRisk
} from '../api/weatherApi'

import { supabase }
from '../lib/supabase'

const LEVEL_COLOR = {
  critical: '#EF4444',
  high: '#F59E0B',
  moderate: '#00E5C3',
  low: '#22C55E'
}

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07
    }
  }
}

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 18
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      type: 'spring',
      stiffness: 280,
      damping: 28
    }
  }
}

export default function ThreatMap() {

  const navigate = useNavigate()

  const [cities, setCities] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [lastUpdated, setLastUpdated] =
    useState(null)

  const [ticker, setTicker] =
    useState([])

  useEffect(() => {

    loadAllCities()

  }, [])

  async function loadAllCities() {

    setLoading(true)

    try {

      // REAL SUPABASE DATA
      const {
        data,
        error
      } = await supabase
        .from('cities')
        .select('*')

      if (error) {

        console.log(error)

        return
      }

      console.log(
        'SUPABASE DATA:',
        data
      )

      // IF NO DATA
      if (!data || data.length === 0) {

        setCities([])

        setTicker([
          'No cities found in Supabase database'
        ])

        return
      }

      // FETCH REAL WEATHER + WORLD BANK DATA
      const results =
        await Promise.all(

          data.map(async (c) => {

            const [weather, wbData] =
              await Promise.all([
                fetchWeather(c.lat, c.lng),
                fetchWorldBankRisk(c.country),
              ])

            const scores =
              computeRiskScores(
                weather,
                c.name,
                c.country,
                wbData
              )

            const level =
              getRiskLevel(
                scores.overall
              )

            return {
              ...c,
              scores,
              level,
              weather
            }

          })

        )

      setCities(results)

      setLastUpdated(
        new Date()
      )

      // LIVE TICKER
      const ticks =
        results.flatMap((c) => {

          const items = []

          const col =
            c.level === 'critical'
              ? '🔴'
              : c.level === 'high'
              ? '🟡'
              : '🟢'

          if (
            c.scores.water >= 70
          ) {

            items.push(
              `${col} ${c.name.toUpperCase()} · Water risk ${c.scores.water}/100 — ${c.weather?.temperature}°C`
            )
          }

          if (
            c.scores.food >= 65
          ) {

            items.push(
              `${col} ${c.name.toUpperCase()} · Food risk ${c.scores.food}/100`
            )
          }

          if (
            c.scores.energy >= 70
          ) {

            items.push(
              `${col} ${c.name.toUpperCase()} · Energy risk ${c.scores.energy}/100`
            )
          }

          if (
            items.length === 0
          ) {

            items.push(
              `${col} ${c.name.toUpperCase()} · Overall risk ${c.scores.overall}/100`
            )
          }

          return items

        })

      setTicker(ticks)

    } catch (err) {

      console.log(err)

    } finally {

      setLoading(false)
    }
  }

  const totalThreats =
    cities.reduce((acc, c) => {

      return (
        acc +
        (
          c.scores?.overall >= 75
            ? 3
            : c.scores?.overall >= 60
            ? 2
            : 1
        )
      )

    }, 0)

  const criticalAlerts =
    cities.filter(
      c => c.level === 'critical'
    ).length

  const totalPop = '91.5M'

  const STATS = [

    {
      label:
        'Cities Monitored',

      value:
        cities.length || 0,

      icon:
        Globe,

      color:
        '#00E5C3'
    },

    {
      label:
        'Active Threats',

      value:
        totalThreats,

      icon:
        AlertTriangle,

      color:
        '#EF4444'
    },

    {
      label:
        'Critical Alerts',

      value:
        criticalAlerts,

      icon:
        Zap,

      color:
        '#F59E0B'
    },

    {
      label:
        'Pop. at Risk',

      value:
        totalPop,

      icon:
        TrendingUp,

      color:
        '#6366F1'
    }
  ]

  return (

    <div className="p-6 space-y-5">

      <PageHeader
        icon={Globe}

        eyebrow="REAL-TIME INTELLIGENCE"

        title="Global Threat Map"

        subtitle="Live monitoring using Supabase + Open Meteo"

        badge="LIVE"

        actions={

          <button
            onClick={
              loadAllCities
            }

            className="
            flex
            items-center
            gap-2
            px-3
            py-1.5
            rounded-xl
            text-xs
            mono
            cursor-pointer
            "

            style={{
              background:
                'rgba(0,229,195,0.07)',

              border:
                '1px solid rgba(0,229,195,0.2)',

              color:
                '#00E5C3'
            }}
          >

            <RefreshCw
              size={12}

              className={
                loading
                  ? 'animate-spin'
                  : ''
              }
            />

            {
              loading
                ? 'Refreshing...'
                : lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString()}`
                : 'Refresh'
            }

          </button>

        }
      />

      {/* STAT CARDS */}

      <div
        className="
        grid
        grid-cols-2
        lg:grid-cols-4
        gap-4
        "
      >

        {
          STATS.map((s) => (

            <StatCard
              key={s.label}
              {...s}
            />

          ))
        }

      </div>

      {/* MAP + CITY LIST */}

      <div
        className="
        grid
        lg:grid-cols-[1fr_300px]
        gap-4
        "
      >

        <motion.div

          initial={{
            opacity: 0,
            scale: 0.98
          }}

          animate={{
            opacity: 1,
            scale: 1
          }}

          transition={{
            delay: 0.3,
            duration: 0.45
          }}

          className="
          glass
          corner-mark
          rounded-2xl
          relative
          overflow-hidden
          "

          style={{
            minHeight: 420
          }}
        >

          <div
            className="
            absolute
            top-0
            inset-x-0
            flex
            items-center
            justify-between
            px-4
            py-3
            z-[1000]
            "

            style={{
              background:
                'rgba(2,8,16,0.7)',

              backdropFilter:
                'blur(10px)',

              borderBottom:
                '1px solid rgba(28,42,64,0.5)'
            }}
          >

            <div
              className="
              flex
              items-center
              gap-2
              "
            >

              <Activity
                size={13}
                style={{
                  color:'#00E5C3'
                }}
              />

              <span
                className="
                display
                font-semibold
                text-sm
                "

                style={{
                  color:'#E4EEF8'
                }}
              >
                Global Threat Intelligence
              </span>

            </div>

            <div
              className="
              flex
              items-center
              gap-1.5
              px-2.5
              py-1
              rounded-lg
              "

              style={{
                background:
                  'rgba(0,229,195,0.07)',

                border:
                  '1px solid rgba(0,229,195,0.15)'
              }}
            >

              <motion.span
                className="
                w-1.5
                h-1.5
                rounded-full
                "

                style={{
                  background:'#00E5C3'
                }}

                animate={{
                  opacity:[1,0.3,1]
                }}

                transition={{
                  duration:2,
                  repeat:Infinity
                }}
              />

              <span
                className="
                mono
                text-[10px]
                "

                style={{
                  color:'#00E5C3'
                }}
              >
                LIVE
              </span>

            </div>

          </div>

          <div
            className="
            absolute
            inset-0
            pt-14
            "
          >

            <CityMap
              cities={
                cities.map((c) => ({

                  id:
                    c.id,

                  name:
                    c.name,

                  country:
                    c.country,

                  position: [
                    c.lat,
                    c.lng
                  ],

                  risk:
                    c.level,

                  score:
                    c.scores?.overall || 0

                }))
              }
            />

          </div>

        </motion.div>

        {/* CITY LIST */}

        <motion.div

          variants={stagger}

          initial="hidden"

          animate="visible"

          className="space-y-2"
        >

          <p
            className="
            mono
            text-[10px]
            uppercase
            tracking-widest
            mb-3
            "

            style={{
              color:'#2A3A55'
            }}
          >
            Live Risk Scores
          </p>

          {
            cities.map((city) => {

              const col =
                LEVEL_COLOR[
                  city.level
                ] || '#00E5C3'

              const risk =
                city.scores?.overall || 0

              return (

                <motion.div

                  key={city.id}

                  variants={fadeUp}

                  className="
                  glass
                  corner-mark
                  rounded-xl
                  px-4
                  py-3
                  cursor-pointer
                  group
                  "

                  style={{
                    border:
                      '1px solid rgba(28,42,64,0.6)'
                  }}

                  whileHover={{
                    borderColor:
                      col + '40',

                    boxShadow:
                      `0 0 20px ${col}10`,

                    x: 3,

                    transition:{
                      duration:0.15
                    }
                  }}

                  whileTap={{
                    scale:0.98
                  }}

                  onClick={() =>
                    navigate(
                      `/city/${city.id}`
                    )
                  }
                >

                  <div
                    className="
                    flex
                    items-center
                    justify-between
                    "
                  >

                    <div>

                      <p
                        className="
                        display
                        font-semibold
                        text-sm
                        "

                        style={{
                          color:'#E4EEF8'
                        }}
                      >
                        {city.name}
                      </p>

                      <p
                        className="
                        text-[10px]
                        mt-0.5
                        "

                        style={{
                          color:'#4A6080'
                        }}
                      >
                        {city.country}
                        {' · '}
                        {
                          city.weather?.temperature
                        }°C
                      </p>

                    </div>

                    <div className="text-right">

                      <p
                        className="
                        mono
                        font-bold
                        text-lg
                        leading-none
                        "

                        style={{
                          color:col
                        }}
                      >
                        {risk}
                      </p>

                      <p
                        className="
                        mono
                        text-[9px]
                        mt-0.5
                        "

                        style={{
                          color:
                            col + 'AA'
                        }}
                      >
                        {city.level}
                      </p>

                    </div>

                  </div>

                  <div
                    className="
                    mt-2.5
                    data-bar-track
                    "
                  >

                    <motion.div

                      className="
                      data-bar-fill
                      "

                      style={{
                        background:col,

                        boxShadow:
                          `0 0 6px ${col}60`
                      }}

                      initial={{
                        width:0
                      }}

                      animate={{
                        width:`${risk}%`
                      }}

                      transition={{
                        duration:1,
                        ease:'easeOut',
                        delay:0.3
                      }}
                    />

                  </div>

                </motion.div>

              )

            })
          }

        </motion.div>

      </div>

      {/* LIVE TICKER */}

      <motion.div

        initial={{
          opacity:0,
          y:10
        }}

        animate={{
          opacity:1,
          y:0
        }}

        transition={{
          delay:0.5
        }}

        className="
        glass
        rounded-xl
        overflow-hidden
        "

        style={{
          border:
            '1px solid rgba(239,68,68,0.12)'
        }}
      >

        <div
          className="
          flex
          items-center
          gap-3
          px-4
          py-2.5
          "

          style={{
            borderBottom:
              '1px solid rgba(28,42,64,0.5)'
          }}
        >

          <motion.span

            className="
            w-2
            h-2
            rounded-full
            "

            style={{
              background:'#EF4444',
              boxShadow:'0 0 6px #EF4444'
            }}

            animate={{
              opacity:[1,0.3,1]
            }}

            transition={{
              duration:1.4,
              repeat:Infinity
            }}
          />

          <span
            className="
            display
            text-xs
            font-semibold
            uppercase
            tracking-widest
            "

            style={{
              color:'#EF4444'
            }}
          >
            Live Threat Feed
          </span>

          <span
            className="
            mono
            text-[10px]
            ml-auto
            "

            style={{
              color:'#2A3A55'
            }}
          >
            {
              loading
                ? 'Fetching live data...'
                : `Last updated ${lastUpdated?.toLocaleTimeString() ?? ''}`
            }
          </span>

        </div>

        <div className="ticker-wrap py-2.5">

          <div className="ticker-inner">

            {
              [
                ...(
                  ticker.length > 0
                    ? ticker
                    : [
                        'Loading live threat data...'
                      ]
                ),

                ...(
                  ticker.length > 0
                    ? ticker
                    : []
                )

              ].map((t, i) => (

                <span
                  key={i}

                  className="
                  mono
                  text-[11px]
                  px-10
                  "

                  style={{
                    color:'#4A6080'
                  }}
                >
                  {t}
                </span>

              ))
            }

          </div>

        </div>

      </motion.div>

    </div>
  )
}