"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Clock, Loader2, Sun, Sunrise, Sunset, Moon, CloudSun } from "lucide-react";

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
  return "Fajr"; // next day
}

function formatTime12(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export default function PrayerTimesPage() {
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ latitude, longitude });

        try {
          // Fetch prayer times from Aladhan API
          const today = new Date();
          const dd = today.getDate();
          const mm = today.getMonth() + 1;
          const yyyy = today.getFullYear();
          const res = await fetch(
            `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${latitude}&longitude=${longitude}&method=2`
          );
          const data = await res.json();
          const t = data.data.timings;
          setTimes({
            Fajr: t.Fajr,
            Sunrise: t.Sunrise,
            Dhuhr: t.Dhuhr,
            Asr: t.Asr,
            Maghrib: t.Maghrib,
            Isha: t.Isha,
          });

          // Reverse geocode for city name
          try {
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
            );
            const geoData = await geoRes.json();
            setLocation((prev) =>
              prev
                ? {
                    ...prev,
                    city: geoData.address?.city || geoData.address?.town || geoData.address?.state,
                    country: geoData.address?.country,
                  }
                : prev
            );
          } catch {
            // geocoding is optional
          }
        } catch {
          setError("Failed to fetch prayer times");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError("Location access denied. Please enable location permissions.");
        setLoading(false);
      }
    );
  }, []);

  const nextPrayer = times ? getNextPrayer(times) : null;
  const hijriDate = currentTime.toLocaleDateString("en-US-u-ca-islamic", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
          <p className="text-slate-400">Getting your location & prayer times...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
        <Card className="bg-red-950/50 border-red-800 max-w-md">
          <CardContent className="p-6 text-center text-red-300">{error}</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 md:p-8">
      <div className="max-w-lg mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 pt-4">
          <h1 className="text-3xl font-bold text-white tracking-tight">🕌 Prayer Times</h1>
          {location && (
            <div className="flex items-center justify-center gap-1.5 text-slate-400 text-sm">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {location.city || `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`}
                {location.country ? `, ${location.country}` : ""}
              </span>
            </div>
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

        {/* Prayer Times Grid */}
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

        {/* Footer */}
        <p className="text-center text-slate-600 text-xs pb-4">
          Times via Aladhan API · ISNA calculation method
        </p>
      </div>
    </div>
  );
}
