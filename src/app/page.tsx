"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Clock, Loader2, Sun, Sunrise, Sunset, Moon, CloudSun, Search } from "lucide-react";

interface PrayerTimes {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

interface LocationInfo {
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
}

const POPULAR_CITIES = [
  { name: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708 },
  { name: "Abu Dhabi", country: "UAE", lat: 24.4539, lon: 54.3773 },
  { name: "Al Ain", country: "UAE", lat: 24.1917, lon: 55.7606 },
  { name: "Sharjah", country: "UAE", lat: 25.3463, lon: 55.4209 },
  { name: "Mecca", country: "Saudi Arabia", lat: 21.4225, lon: 39.8262 },
  { name: "Medina", country: "Saudi Arabia", lat: 24.5247, lon: 39.5692 },
  { name: "Riyadh", country: "Saudi Arabia", lat: 24.7136, lon: 46.6753 },
  { name: "Cairo", country: "Egypt", lat: 30.0444, lon: 31.2357 },
  { name: "Istanbul", country: "Turkey", lat: 41.0082, lon: 28.9784 },
  { name: "Kuala Lumpur", country: "Malaysia", lat: 3.139, lon: 101.6869 },
  { name: "London", country: "UK", lat: 51.5074, lon: -0.1278 },
  { name: "New York", country: "USA", lat: 40.7128, lon: -74.006 },
];

const PRAYER_INFO = [
  { key: "Fajr", label: "Fajr", icon: Sunrise, gradient: "from-indigo-500 to-blue-600" },
  { key: "Sunrise", label: "Sunrise", icon: Sun, gradient: "from-amber-400 to-orange-500" },
  { key: "Dhuhr", label: "Dhuhr", icon: CloudSun, gradient: "from-yellow-400 to-amber-500" },
  { key: "Asr", label: "Asr", icon: Sun, gradient: "from-orange-400 to-red-500" },
  { key: "Maghrib", label: "Maghrib", icon: Sunset, gradient: "from-rose-500 to-purple-600" },
  { key: "Isha", label: "Isha", icon: Moon, gradient: "from-violet-600 to-indigo-800" },
];

function getNextPrayer(times: PrayerTimes): string | null {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (const p of PRAYER_INFO) {
    const time = times[p.key as keyof PrayerTimes];
    if (!time) continue;
    const [h, m] = time.split(":").map(Number);
    if (h * 60 + m > currentMinutes) return p.key;
  }
  return "Fajr";
}

function formatTime12(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

async function fetchPrayerTimes(lat: number, lon: number): Promise<PrayerTimes> {
  const today = new Date();
  const dd = today.getDate();
  const mm = today.getMonth() + 1;
  const yyyy = today.getFullYear();
  const res = await fetch(
    `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=2`
  );
  const data = await res.json();
  const t = data.data.timings;
  return {
    Fajr: t.Fajr,
    Sunrise: t.Sunrise,
    Dhuhr: t.Dhuhr,
    Asr: t.Asr,
    Maghrib: t.Maghrib,
    Isha: t.Isha,
  };
}

function CityPicker({ onSelect }: { onSelect: (city: typeof POPULAR_CITIES[0]) => void }) {
  const [search, setSearch] = useState("");
  const filtered = POPULAR_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.country.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 md:p-8">
      <div className="max-w-lg mx-auto space-y-6 pt-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-white tracking-tight">🕌 Prayer Times</h1>
          <p className="text-slate-400 text-sm">Choose your location</p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        {/* City Grid */}
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((city) => (
            <Card
              key={city.name}
              className="bg-white/5 border-white/10 hover:bg-white/10 cursor-pointer transition-all duration-200 hover:scale-[1.02]"
              onClick={() => onSelect(city)}
            >
              <CardContent className="p-4 text-center">
                <p className="text-white font-medium">{city.name}</p>
                <p className="text-slate-500 text-xs">{city.country}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PrayerTimesPage() {
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [geoFailed, setGeoFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoFailed(true);
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const prayerTimes = await fetchPrayerTimes(latitude, longitude);
          setTimes(prayerTimes);

          let city: string | undefined;
          let country: string | undefined;
          try {
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
            );
            const geoData = await geoRes.json();
            city = geoData.address?.city || geoData.address?.town || geoData.address?.state;
            country = geoData.address?.country;
          } catch {}

          setLocation({ latitude, longitude, city, country });
        } catch {
          setGeoFailed(true);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setGeoFailed(true);
        setLoading(false);
      },
      { timeout: 5000 }
    );
  }, []);

  const handleCitySelect = async (city: typeof POPULAR_CITIES[0]) => {
    setLoading(true);
    setGeoFailed(false);
    try {
      const prayerTimes = await fetchPrayerTimes(city.lat, city.lon);
      setTimes(prayerTimes);
      setLocation({ latitude: city.lat, longitude: city.lon, city: city.name, country: city.country });
    } catch {
      setGeoFailed(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
          <p className="text-slate-400">Getting your prayer times...</p>
        </div>
      </div>
    );
  }

  if (geoFailed && !times) {
    return <CityPicker onSelect={handleCitySelect} />;
  }

  const nextPrayer = times ? getNextPrayer(times) : null;
  const hijriDate = currentTime.toLocaleDateString("en-US-u-ca-islamic", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 md:p-8">
      <div className="max-w-lg mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 pt-4">
          <h1 className="text-3xl font-bold text-white tracking-tight">🕌 Prayer Times</h1>
          {location && (
            <button
              onClick={() => { setTimes(null); setGeoFailed(true); }}
              className="flex items-center justify-center gap-1.5 text-slate-400 text-sm mx-auto hover:text-indigo-400 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {location.city || `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`}
                {location.country ? `, ${location.country}` : ""}
              </span>
            </button>
          )}
          <p className="text-slate-500 text-xs">{hijriDate}</p>
        </div>

        {/* Current Time */}
        <Card className="bg-white/5 border-white/10 backdrop-blur">
          <CardContent className="p-4 flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span className="text-white font-mono text-lg">
              {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          </CardContent>
        </Card>

        {/* Prayer Times */}
        <div className="grid gap-3">
          {times &&
            PRAYER_INFO.map(({ key, label, icon: Icon, gradient }) => {
              const isNext = key === nextPrayer;
              const time = times[key as keyof PrayerTimes];
              return (
                <Card
                  key={key}
                  className={`transition-all duration-300 ${
                    isNext
                      ? `bg-gradient-to-r ${gradient} border-0 shadow-lg shadow-indigo-500/20 scale-[1.02]`
                      : "bg-white/5 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 ${isNext ? "text-white" : "text-slate-400"}`} />
                      <div>
                        <p className={`font-semibold ${isNext ? "text-white" : "text-slate-200"}`}>{label}</p>
                        {isNext && <p className="text-xs text-white/70">Next prayer</p>}
                      </div>
                    </div>
                    <span className={`font-mono text-lg ${isNext ? "text-white font-bold" : "text-slate-300"}`}>
                      {formatTime12(time)}
                    </span>
                  </CardContent>
                </Card>
              );
            })}
        </div>

        <p className="text-center text-slate-600 text-xs pb-4">
          Times via Aladhan API · ISNA method · Tap location to change
        </p>
      </div>
    </div>
  );
}
