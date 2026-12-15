<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow,
  CloudSun, Droplets, LocateFixed, MapPin, Moon, RefreshCw, Search, Sun, Wind,
} from 'lucide-vue-next'
import AppHeader from '../components/AppHeader.vue'
import AnimatedSticker from '../components/AnimatedSticker.vue'
import { useI18n } from '../i18n'

// Ob-havo uchun to'g'ridan-to'g'ri open-meteo.com API — backend proxy kerak emas
async function geoSearch(query, countryCode = '', lang = 'uz') {
  const geoLang = lang === 'ru' ? 'ru' : 'en'
  const params = new URLSearchParams({ name: query.trim(), count: '8', language: geoLang, format: 'json' })
  if (countryCode && countryCode.trim().length === 2) {
    params.append('countryCode', countryCode.trim().toUpperCase())
  }
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`)
  if (!r.ok) throw new Error('geo')
  const data = await r.json()
  return (data.results || []).map(x => ({
    id: x.id, name: x.name, admin1: x.admin1 || '', country: x.country || '',
    country_code: x.country_code || '', lat: x.latitude, lon: x.longitude,
  }))
}

async function geoById(id, lang = 'uz') {
  const geoLang = lang === 'ru' ? 'ru' : 'en'
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/get?id=${id}&language=${geoLang}`)
  if (!r.ok) return null
  const x = await r.json()
  if (!x?.id) return null
  return { id: x.id, name: x.name, admin1: x.admin1 || '', country: x.country || '', country_code: x.country_code || '', lat: x.latitude, lon: x.longitude }
}

async function reverseGeoName(lat, lon, lang = 'uz') {
  try {
    const acceptLang = lang === 'ru' ? 'ru' : lang === 'en' ? 'en' : 'uz,en'
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=${acceptLang}`)
    if (!r.ok) return null
    const data = await r.json()
    const addr = data?.address || {}
    return {
      name: addr.city || addr.town || addr.village || addr.county || data?.name || '',
      admin1: addr.state || addr.region || '',
      country: addr.country || '',
      country_code: (addr.country_code || '').toUpperCase(),
    }
  } catch {
    return null
  }
}

async function fetchForecast(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat, longitude: lon, timezone: 'auto', forecast_days: '14',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,surface_pressure,weather_code,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset',
  })
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!r.ok) throw new Error('forecast')
  return r.json()
}

const { t, language, locale: currentLocale } = useI18n()
const locationKey = 'qulay_weather_location'

const weatherApiLanguage = computed(() => ['uz', 'ru', 'en'].includes(language.value) ? language.value : 'uz')
const numberFormat = computed(() => new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 1 }))

const countryNames = {
  uz: {
    UZ: "O'zbekiston", KZ: "Qozog'iston", KG: "Qirg'iziston", TJ: "Tojikiston",
    RU: "Rossiya", TR: "Turkiya", US: "AQSh", GB: "Buyuk Britaniya",
    AF: "Afg'oniston", CN: "Xitoy", IN: "Hindiston", IR: "Eron",
    AE: "BAA", SA: "Saudiya Arabistoni", DE: "Germaniya", FR: "Fransiya",
  },
  ru: {
    UZ: "Узбекистан", KZ: "Казахстан", KG: "Кыргызстан", TJ: "Таджикистан",
    RU: "Россия", TR: "Турция", US: "США", GB: "Великобритания",
    AF: "Афганистан", CN: "Китай", IN: "Индия", IR: "Иран",
    AE: "ОАЭ", SA: "Саудовская Аравия", DE: "Германия", FR: "Франция",
  },
  en: {
    UZ: "Uzbekistan", KZ: "Kazakhstan", KG: "Kyrgyzstan", TJ: "Tajikistan",
    RU: "Russia", TR: "Turkey", US: "United States", GB: "United Kingdom",
    AF: "Afghanistan", CN: "China", IN: "India", IR: "Iran",
    AE: "UAE", SA: "Saudi Arabia", DE: "Germany", FR: "France",
  },
}
const DEFAULT_LOCATION = {
  id: 1512569,
  name: 'Toshkent', admin1: 'Toshkent shahri', country: "O'zbekiston",
  country_code: 'UZ', lat: 41.26465, lon: 69.21627,
}
const countryOptions = computed(() => {
  const map = countryNames[language.value] || countryNames.uz
  return Object.entries(map)
})
const location = ref(null)
const cityQuery = ref('')
const country = ref('')
const suggestions = ref([])
const searched = ref(false)
const searchLoading = ref(false)
const locating = ref(false)
const loading = ref(false)
const forecast = ref(null)
const error = ref('')
const lastUpdated = ref('')
let searchTimer
let refreshTimer
let searchRequestId = 0

const locationLabel = computed(() => {
  if (!location.value) return ''
  return [location.value.name, location.value.admin1, location.value.country].filter(Boolean).join(', ')
})

function weatherDescription(code) {
  const descriptions = {
    uz: { 0: 'Ochiq', 1: 'Asosan ochiq', 2: 'Qisman bulutli', 3: 'Bulutli', 45: 'Tuman', 48: 'Qirovli tuman', 51: 'Mayda shivalama', 53: 'Shivalama', 55: 'Kuchli shivalama', 56: 'Muzli shivalama', 57: 'Kuchli muzli shivalama', 61: "Yengil yomg'ir", 63: "Yomg'ir", 65: "Kuchli yomg'ir", 66: "Muzli yomg'ir", 67: "Kuchli muzli yomg'ir", 71: 'Yengil qor', 73: 'Qor', 75: 'Kuchli qor', 77: 'Qor donachalari', 80: 'Yengil jala', 81: 'Jala', 82: 'Kuchli jala', 85: 'Qor jala', 86: 'Kuchli qor jala', 95: 'Momaqaldiroq', 96: "Do'l bilan momaqaldiroq", 99: "Kuchli do'l bilan momaqaldiroq" },
    ru: { 0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Облачно', 45: 'Туман', 48: 'Изморозь и туман', 51: 'Слабая морось', 53: 'Морось', 55: 'Сильная морось', 56: 'Ледяная морось', 57: 'Сильная ледяная морось', 61: 'Небольшой дождь', 63: 'Дождь', 65: 'Сильный дождь', 66: 'Ледяной дождь', 67: 'Сильный ледяной дождь', 71: 'Небольшой снег', 73: 'Снег', 75: 'Сильный снег', 77: 'Снежные зёрна', 80: 'Небольшой ливень', 81: 'Ливень', 82: 'Сильный ливень', 85: 'Снегопад', 86: 'Сильный снегопад', 95: 'Гроза', 96: 'Гроза с градом', 99: 'Сильная гроза с градом' },
    en: { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Heavy freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Light showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Heavy thunderstorm with hail' },
  }
  const langKey = descriptions[language.value] ? language.value : 'uz'
  const words = descriptions[langKey]
  if (words[code] !== undefined) return words[code]
  if ([51, 53, 55, 56, 57].includes(code)) return words[53]
  if ([61, 63, 65, 66, 67].includes(code)) return words[63]
  if ([71, 73, 75, 77].includes(code)) return words[73]
  if ([80, 81, 82].includes(code)) return words[81]
  if ([85, 86].includes(code)) return words[85]
  if ([95, 96, 99].includes(code)) return words[95]
  return words[3]
}

function weatherIcon(code, isDay = true) {
  if (code === 0) return isDay ? Sun : Moon
  if (code === 1 || code === 2) return CloudSun
  if (code === 3) return Cloud
  if (code === 45 || code === 48) return CloudFog
  if ([51, 53, 55, 56, 57].includes(code)) return CloudDrizzle
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return CloudRain
  if ([71, 73, 75, 77, 85, 86].includes(code)) return CloudSnow
  if ([95, 96, 99].includes(code)) return CloudLightning
  return Cloud
}

function isHourDay(hourIso, dailyList) {
  if (!hourIso || !dailyList?.length) return true
  const dayDate = hourIso.slice(0, 10)
  const dayInfo = dailyList.find(d => d.date === dayDate) || dailyList[0]
  if (!dayInfo?.sunrise || !dayInfo?.sunset) return true
  return hourIso >= dayInfo.sunrise && hourIso <= dayInfo.sunset
}

const MONTH_NAMES = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

const WEEKDAY_NAMES = {
  uz: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
  ru: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
}

function formatDay(value) {
  const [year, month, day] = value.split('-').map(Number)
  const d = new Date(year, month - 1, day)
  const lang = ['uz', 'ru', 'en'].includes(language.value) ? language.value : 'uz'
  const dayNum = d.getDate()
  const mName = MONTH_NAMES[lang][d.getMonth()]
  const wName = WEEKDAY_NAMES[lang][d.getDay()]

  if (lang === 'uz') return `${dayNum}-${mName}, ${wName}`
  if (lang === 'ru') return `${dayNum} ${mName}, ${wName}`
  return `${wName}, ${mName} ${dayNum}`
}

const displayUnits = computed(() => {
  const lang = language.value
  if (lang === 'ru') return { wind_speed: 'км/ч', precipitation: 'мм', pressure: 'гПа' }
  if (lang === 'en') return { wind_speed: 'km/h', precipitation: 'mm', pressure: 'hPa' }
  return { wind_speed: 'km/soat', precipitation: 'mm', pressure: 'gPa' }
})

function getTodayRainProbability(forecastData) {
  if (!forecastData) return 0
  const todayDate = forecastData.daily?.[0]?.date || (forecastData.current?.time || '').slice(0, 10)
  const dailyProb = forecastData.daily?.[0]?.precipitation_probability
  if (!forecastData.hourly?.length || !todayDate) return dailyProb ?? 0
  const curHourStr = (forecastData.current?.time || '').slice(0, 13)
  const todayHours = forecastData.hourly.filter(h =>
    h.time?.startsWith(todayDate) && (!curHourStr || h.time.slice(0, 13) >= curHourStr)
  )
  if (todayHours.length > 0) {
    return Math.max(...todayHours.map(h => h.precipitation_probability ?? 0))
  }
  return dailyProb ?? 0
}

function formatNumber(value) {
  return numberFormat.value.format(Number(value))
}

function handleSearchFocus() {
  if (cityQuery.value.trim() && cityQuery.value.trim() !== locationLabel.value) {
    searchCity()
  }
}

function searchCity() {
  const requestId = ++searchRequestId
  clearTimeout(searchTimer)
  suggestions.value = []
  searched.value = false
  searchLoading.value = false
  const clean = cityQuery.value.trim()
  if (clean.length < 2 || clean === locationLabel.value) return
  searchTimer = setTimeout(async () => {
    searchLoading.value = true
    try {
      const results = await geoSearch(clean, country.value, weatherApiLanguage.value)
      if (requestId === searchRequestId) {
        suggestions.value = results
        searched.value = true
      }
    } catch {
      if (requestId === searchRequestId) {
        error.value = t('weather.error')
      }
    } finally {
      if (requestId === searchRequestId) searchLoading.value = false
    }
  }, 300)
}

async function selectFirstSuggestion() {
  if (suggestions.value.length) {
    selectLocation(suggestions.value[0])
    return
  }
  const clean = cityQuery.value.trim()
  if (clean.length < 2) return
  clearTimeout(searchTimer)
  searchLoading.value = true
  try {
    const results = await geoSearch(clean, country.value, weatherApiLanguage.value)
    suggestions.value = results
    searched.value = true
    if (results.length) {
      selectLocation(results[0])
    }
  } catch {
    error.value = t('weather.error')
  } finally {
    searchLoading.value = false
  }
}

function selectLocation(item) {
  searchRequestId += 1
  clearTimeout(searchTimer)
  searchLoading.value = false
  location.value = item
  cityQuery.value = [item.name, item.admin1, item.country].filter(Boolean).join(', ')
  suggestions.value = []
  searched.value = false
  localStorage.setItem(locationKey, JSON.stringify(item))
  loadForecast()
}

function useMyLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    error.value = t('weather.locationDenied')
    return
  }
  locating.value = true
  error.value = ''
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(4))
      const lon = Number(pos.coords.longitude.toFixed(4))
      const rev = await reverseGeoName(lat, lon, language.value)
      const item = {
        id: null,
        name: rev?.name || t('weather.myLocation'),
        admin1: rev?.admin1 || '',
        country: rev?.country || '',
        country_code: rev?.country_code || '',
        lat,
        lon,
      }
      locating.value = false
      selectLocation(item)
    },
    () => {
      locating.value = false
      error.value = t('weather.locationDenied')
    },
    { enableHighAccuracy: false, timeout: 10000 }
  )
}

async function loadForecast(retryOnce = true) {
  if (!location.value) return
  loading.value = true
  error.value = ''
  try {
    const raw = await fetchForecast(location.value.lat, location.value.lon)
    const cur = raw.current || {}
    const hourlyRaw = raw.hourly || {}
    const dailyRaw = raw.daily || {}
    const times = hourlyRaw.time || []
    const curHourPrefix = (cur.time || '').slice(0, 13)
    const idx = curHourPrefix ? times.findIndex(h => h.slice(0, 13) >= curHourPrefix) : 0
    const startAt = idx >= 0 ? idx : 0
    forecast.value = {
      current: {
        time: cur.time || '',
        temperature: cur.temperature_2m,
        apparent_temperature: cur.apparent_temperature,
        humidity: cur.relative_humidity_2m,
        wind_speed: cur.wind_speed_10m,
        precipitation: cur.precipitation,
        pressure: cur.surface_pressure,
        weather_code: cur.weather_code,
        is_day: cur.is_day === 1,
      },
      hourly: times.slice(startAt, startAt + 24).map((t2, i) => ({
        time: t2,
        temperature: (hourlyRaw.temperature_2m || [])[startAt + i],
        precipitation_probability: (hourlyRaw.precipitation_probability || [])[startAt + i],
        weather_code: (hourlyRaw.weather_code || [])[startAt + i],
      })),
      daily: (dailyRaw.time || []).map((d, i) => ({
        date: d,
        weather_code: (dailyRaw.weather_code || [])[i],
        temperature_max: (dailyRaw.temperature_2m_max || [])[i],
        temperature_min: (dailyRaw.temperature_2m_min || [])[i],
        precipitation_sum: (dailyRaw.precipitation_sum || [])[i],
        precipitation_probability: (dailyRaw.precipitation_probability_max || [])[i],
        wind_speed_max: (dailyRaw.wind_speed_10m_max || [])[i],
        sunrise: (dailyRaw.sunrise || [])[i],
        sunset: (dailyRaw.sunset || [])[i],
      })),
      timezone: raw.timezone,
    }
    lastUpdated.value = new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit' }).format(new Date())
  } catch {
    if (retryOnce) {
      loading.value = false
      error.value = t('weather.retrying')
      await new Promise(res => setTimeout(res, 2500))
      return loadForecast(false)
    }
    error.value = t('weather.errorUnavailable')
  } finally {
    loading.value = false
  }
}

async function updateLocationLanguage() {
  if (!location.value) return
  if (location.value.id === DEFAULT_LOCATION.id && language.value === 'uz') {
    location.value = { ...DEFAULT_LOCATION }
    cityQuery.value = [location.value.name, location.value.admin1, location.value.country].filter(Boolean).join(', ')
    localStorage.setItem(locationKey, JSON.stringify(location.value))
    return
  }
  try {
    const id = location.value.id
    const updated = id
      ? await geoById(id, weatherApiLanguage.value)
      : (location.value.name ? (await geoSearch(location.value.name, location.value.country_code || '', weatherApiLanguage.value))[0] : null)
    if (updated) {
      location.value = { ...location.value, ...updated }
      cityQuery.value = [location.value.name, location.value.admin1, location.value.country].filter(Boolean).join(', ')
      localStorage.setItem(locationKey, JSON.stringify(location.value))
    }
  } catch { /* tarmoq xatosi — davom etish */ }
}

function initLocation() {
  let saved
  try { saved = JSON.parse(localStorage.getItem(locationKey) || 'null') } catch { saved = null }
  const valid = saved && Number.isFinite(Number(saved.lat)) && Number.isFinite(Number(saved.lon))
  location.value = valid ? saved : DEFAULT_LOCATION
  country.value = ''
  cityQuery.value = [location.value.name, location.value.admin1, location.value.country].filter(Boolean).join(', ')
  if (!valid) localStorage.setItem(locationKey, JSON.stringify(DEFAULT_LOCATION))
  loadForecast()
  updateLocationLanguage()
}

watch(language, async () => {
  await updateLocationLanguage()
  loadForecast()
})

onMounted(() => {
  initLocation()
  refreshTimer = window.setInterval(loadForecast, 10 * 60 * 1000)
})

onUnmounted(() => {
  clearTimeout(searchTimer)
  clearInterval(refreshTimer)
})
</script>

<template>
  <div class="relative min-h-screen bg-slate-50 dark:bg-[#111318] overflow-x-hidden">
    <div class="glow-orb w-80 h-80 -top-16 -right-16 bg-sky-400/15 dark:bg-sky-500/10" aria-hidden="true"></div>
    <AppHeader />
    <main class="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 animate-fadeUp">
      <header class="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
        <div>
          <div class="flex items-center gap-3.5 mb-2">
            <AnimatedSticker name="weather" size="md" />
            <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{{ t('weather.title') }}</h1>
          </div>
          <p class="text-sm text-slate-600 dark:text-slate-300">{{ t('weather.subtitle') }}</p>
        </div>
        <div class="flex items-center gap-2 self-start sm:self-auto">
          <button v-ripple type="button" class="btn-secondary" :disabled="locating" @click="useMyLocation">
            <LocateFixed class="w-4 h-4" :class="locating ? 'animate-spin' : ''" aria-hidden="true" />
            {{ locating ? t('weather.locating') : t('weather.myLocation') }}
          </button>
          <button v-ripple type="button" class="btn-secondary" :disabled="loading" @click="loadForecast()">
            <RefreshCw class="w-4 h-4" :class="loading ? 'animate-spin' : ''" aria-hidden="true" />
            {{ t('weather.refresh') }}
          </button>
        </div>
      </header>

      <section class="card p-4 sm:p-5 mb-6" :aria-label="t('weather.city')">
        <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_220px] gap-4">
          <div class="relative">
            <label for="weather-city" class="label">{{ t('weather.city') }}</label>
            <div class="relative">
              <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
              <input
                id="weather-city"
                v-model="cityQuery"
                class="input !pl-10"
                type="search"
                autocomplete="off"
                :placeholder="t('weather.searchPlaceholder')"
                @input="searchCity"
                @focus="handleSearchFocus"
                @keydown.enter.prevent="selectFirstSuggestion"
              />
            </div>
            <ul v-if="suggestions.length || (searched && !searchLoading)" class="absolute z-30 top-full left-0 right-0 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-white/10 dark:bg-[#222b28]" role="listbox">
              <li v-for="item in suggestions" :key="`${item.country_code}:${item.lat}:${item.lon}`" role="option" aria-selected="false">
                <button type="button" class="w-full px-4 py-3 text-left text-sm text-slate-800 hover:bg-brand-50 dark:text-slate-100 dark:hover:bg-brand-900/30" @mousedown.prevent="selectLocation(item)">
                  {{ [item.name, item.admin1, item.country].filter(Boolean).join(', ') }}
                </button>
              </li>
              <li v-if="searched && !suggestions.length" class="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{{ t('weather.notFound') }}</li>
            </ul>
          </div>
          <div>
            <label for="weather-country" class="label">{{ t('weather.country') }}</label>
            <input id="weather-country" v-model="country" class="input" list="weather-country-options" maxlength="2" autocapitalize="characters" :placeholder="t('weather.allCountries')" @input="searchCity" />
            <datalist id="weather-country-options">
              <option v-for="option in countryOptions" :key="option[0]" :value="option[0]" :label="option[1]" />
            </datalist>
          </div>
        </div>
        <p v-if="searchLoading" class="mt-2 text-xs text-slate-500" role="status">{{ t('weather.loading') }}</p>
      </section>

      <div v-if="error" class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200 flex items-center justify-between gap-3" role="alert">
        <span>{{ error }}</span>
        <button v-if="!loading" type="button" class="shrink-0 text-xs font-semibold underline text-red-700 dark:text-red-300 hover:no-underline" @click="loadForecast()">{{ t('weather.retry') }}</button>
      </div>

      <section v-if="loading && !forecast" class="card p-6 sm:p-8 mb-6 animate-pulse" :aria-label="t('common.loading')">
        <div class="h-5 w-44 rounded bg-slate-200 dark:bg-slate-700 mb-5"></div>
        <div class="h-14 w-32 rounded bg-slate-200 dark:bg-slate-700 mb-4"></div>
        <div class="h-4 w-56 rounded bg-slate-200 dark:bg-slate-700"></div>
      </section>

      <template v-if="forecast">
        <section class="card card-hover-lift p-5 sm:p-8 mb-6 overflow-hidden relative animate-fadeUp">
          <div class="absolute -top-24 -right-20 w-64 h-64 rounded-full bg-gradient-to-br from-brand-100/70 to-amber-100/40 dark:from-brand-900/30 dark:to-amber-900/10 blur-3xl pointer-events-none"></div>
          <div class="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p class="text-sm font-semibold text-slate-600 dark:text-slate-300">{{ t('weather.current') }}</p>
              <h2 class="mt-1 text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2"><MapPin class="w-4 h-4 text-brand-600" aria-hidden="true" />{{ locationLabel }}</h2>
              <div class="mt-5 flex items-center gap-4">
                <component :is="weatherIcon(forecast.current.weather_code, forecast.current.is_day)" class="w-16 h-16 text-brand-600 dark:text-brand-300 animate-float" :stroke-width="1.5" aria-hidden="true" />
                <div>
                  <p class="text-5xl font-bold tracking-tight text-slate-900 dark:text-white">{{ formatNumber(Math.round(forecast.current.temperature)) }}°</p>
                  <p class="text-sm text-slate-600 dark:text-slate-300">{{ weatherDescription(forecast.current.weather_code) }}</p>
                </div>
              </div>
              <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">{{ t('weather.feels') }} {{ formatNumber(Math.round(forecast.current.apparent_temperature)) }}°</p>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ t('weather.updated') }}: {{ lastUpdated }}</p>
            </div>
            <div class="grid grid-cols-2 gap-x-7 gap-y-5 sm:min-w-64">
              <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-full flex items-center justify-center bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300"><Droplets class="w-5 h-5" aria-hidden="true" /></span><div><p class="text-xs text-slate-500 dark:text-slate-400">{{ t('weather.humidity') }}</p><p class="font-semibold text-slate-800 dark:text-slate-100">{{ forecast.current.humidity }}%</p></div></div>
              <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-full flex items-center justify-center bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"><Wind class="w-5 h-5" aria-hidden="true" /></span><div><p class="text-xs text-slate-500 dark:text-slate-400">{{ t('weather.wind') }}</p><p class="font-semibold text-slate-800 dark:text-slate-100">{{ formatNumber(forecast.current.wind_speed) }} {{ displayUnits.wind_speed }}</p></div></div>
              <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-full flex items-center justify-center bg-amber-50 dark:bg-amber-900/25 text-amber-700 dark:text-amber-300"><CloudRain class="w-5 h-5" aria-hidden="true" /></span><div><p class="text-xs text-slate-500 dark:text-slate-400">{{ t('weather.precipitation') }}</p><p class="font-semibold text-slate-800 dark:text-slate-100">{{ formatNumber(forecast.current.precipitation) }} {{ displayUnits.precipitation }}</p></div></div>
              <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-full flex items-center justify-center bg-violet-50 dark:bg-violet-900/25 text-violet-700 dark:text-violet-300"><span class="text-sm font-bold">{{ displayUnits.pressure }}</span></span><div><p class="text-xs text-slate-500 dark:text-slate-400">{{ t('weather.pressure') }}</p><p class="font-semibold text-slate-800 dark:text-slate-100">{{ formatNumber(Math.round(forecast.current.pressure)) }} {{ displayUnits.pressure }}</p></div></div>
            </div>
          </div>
        </section>

        <section class="card p-5 sm:p-6 mb-6 animate-fadeUp stagger-1">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-4">{{ t('weather.hourly') }}</h2>
          <div class="flex gap-3 overflow-x-auto pb-2">
            <div v-for="hour in forecast.hourly" :key="hour.time" class="min-w-[76px] rounded-xl bg-brand-50/60 dark:bg-brand-900/20 px-3 py-3 text-center transition-transform duration-200 hover:-translate-y-1">
              <p class="text-xs text-slate-600 dark:text-slate-300">{{ hour.time.slice(11, 16) }}</p>
              <component :is="weatherIcon(hour.weather_code, isHourDay(hour.time, forecast.daily))" class="w-5 h-5 mx-auto my-2 text-brand-700 dark:text-brand-300" aria-hidden="true" />
              <p class="font-semibold text-slate-800 dark:text-slate-100">{{ formatNumber(Math.round(hour.temperature)) }}°</p>
              <p class="mt-1 text-[11px] text-sky-700 dark:text-sky-300">{{ hour.precipitation_probability ?? 0 }}%</p>
            </div>
          </div>
        </section>

        <section class="card p-5 sm:p-6 animate-fadeUp stagger-2">
          <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-3">{{ t('weather.daily') }}</h2>
          <div class="divide-y divide-slate-100 dark:divide-white/10">
            <div v-for="(day, index) in forecast.daily" :key="day.date" class="grid grid-cols-[minmax(80px,1fr)_36px_minmax(90px,1fr)_48px] sm:grid-cols-[minmax(130px,1fr)_40px_minmax(120px,1fr)_90px_auto] items-center gap-3 py-3 transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.02] px-2 -mx-2 rounded-lg">
              <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ index === 0 ? t('weather.today') : formatDay(day.date) }}</p>
              <component :is="weatherIcon(day.weather_code)" class="w-5 h-5 text-brand-700 dark:text-brand-300" aria-hidden="true" />
              <div class="flex items-center gap-2 text-sm"><span class="font-semibold text-slate-900 dark:text-white">{{ formatNumber(Math.round(day.temperature_max)) }}°</span><span class="text-slate-500 dark:text-slate-400">{{ formatNumber(Math.round(day.temperature_min)) }}°</span></div>
              <p class="text-right text-xs text-sky-700 dark:text-sky-300">{{ (index === 0 ? getTodayRainProbability(forecast) : day.precipitation_probability) ?? 0 }}%</p>
              <div class="hidden sm:flex items-center justify-end gap-3 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                <span class="inline-flex items-center gap-1">☀️ {{ day.sunrise?.slice(11, 16) }}</span>
                <span class="text-slate-300 dark:text-slate-600">/</span>
                <span class="inline-flex items-center gap-1">🌙 {{ day.sunset?.slice(11, 16) }}</span>
              </div>
            </div>
          </div>
        </section>
      </template>

      <p v-else-if="!loading && !error" class="py-12 text-center text-slate-600 dark:text-slate-300">{{ t('weather.notFound') }}</p>
      <p class="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
        {{ t('weather.source') }} <a class="font-semibold text-brand-700 dark:text-brand-300 underline" href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>
      </p>
    </main>
  </div>
</template>
