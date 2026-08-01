"use client";

import { useEffect, useState } from "react";

const TARGET = new Date("2026-08-09T00:00:00-03:00").getTime();
const DAY = 24 * 60 * 60 * 1000;

export interface CountdownUnit {
  value: string;
  label: string;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function unitsFor(now: number): CountdownUnit[] {
  let diff = Math.max(0, TARGET - now);
  const days = Math.floor(diff / DAY);
  diff -= days * DAY;
  const hours = Math.floor(diff / (60 * 60 * 1000));
  diff -= hours * 60 * 60 * 1000;
  const mins = Math.floor(diff / (60 * 1000));
  diff -= mins * 60 * 1000;
  const secs = Math.floor(diff / 1000);

  return [
    { value: pad(days), label: "dias" },
    { value: pad(hours), label: "horas" },
    { value: pad(mins), label: "min" },
    { value: pad(secs), label: "seg" },
  ];
}

export function useCountdown(): CountdownUnit[] {
  const [units, setUnits] = useState<CountdownUnit[]>(() => unitsFor(Date.now()));

  useEffect(() => {
    const id = setInterval(() => setUnits(unitsFor(Date.now())), 1000);
    return () => clearInterval(id);
  }, []);

  return units;
}
